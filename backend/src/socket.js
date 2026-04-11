'use strict';

const {PrismaClient} = require("@prisma/client");
const prisma = new PrismaClient();

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { SystemService } = require('./services/system');

let _io = null;

function getIo() { return _io; }

function attach_sockets(server) {
  const io = new Server(server, { cors: { origin: '*' } });
  _io = io;
  
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));

    jwt.verify(token, SystemService.get('secret_key'), (err, userData) => {
      if (err) return next(new Error('Invalid token'));
      socket.userId = userData.id;
      socket.userRole = userData.role.toLowerCase();
      next();
    });
  });

  io.on('connection', (socket) => {
    // TODO: join rooms, handle events, etc.
    
    // Join -- create personal room
    socket.join(`account:${socket.userId}`);

    socket.on('join', async (data) => {
      const room = data?.room;
      if (typeof room !== 'string' || !room.startsWith('negotiation:')) return;

      const negotiationId = Number(room.split(':')[1]);
      if (!Number.isInteger(negotiationId)) return;

      const negotiation = await prisma.negotiation.findUnique({
        where: { id: negotiationId }
      });

      if (!negotiation || negotiation.status !== 'ACTIVE') return;

      const validCandidateParty = socket.userRole === 'regular' && negotiation.candidateId === socket.userId;
      const validBusinessParty = socket.userRole === 'business' && negotiation.businessId === socket.userId;
      if (!validCandidateParty && !validBusinessParty) return;

      socket.join(room);
    });

    // On -- listen for chat
    socket.on('negotiation:message', async(data) => {
      const negotiation_id = data?.negotiation_id ?? data?.negotiationId;
      const text = data?.text ?? data?.content;

      if (!negotiation_id || !text){
        return socket.emit('negotiation:error', {
          error: 'Missing fields',
          message: 'negotiation_id and text are both required'
        });
      } 

      try { // Try to -- handle valid chat/socket
        const now = new Date();
        const negotiation = await prisma.negotiation.findUnique({
          where: {id: Number(negotiation_id)}
        });

        if (!negotiation) {
          return socket.emit('negotiation:error', {
            error: 'Negotiation not found',
            message: 'Negotiation DNE or inactive'
          });
        }
        
        if (negotiation.status !== 'ACTIVE' || now >= new Date(negotiation.expiresAt)) {
          return socket.emit('negotiation:error', {
            error: 'Negotiation not active',
            message: 'This negotiation is not active'
          });
        }

        const validCandidateParty = socket.userRole === 'regular' && negotiation.candidateId === socket.userId;
        const validBusinessParty = socket.userRole === 'business' && negotiation.businessId === socket.userId;

        if (!validCandidateParty && !validBusinessParty) {
          return socket.emit('negotiation:error', {
            error: 'Not a valid party in this negotiation',
            message: 'You are not a valid party of this negotiation'
          });
        }

        const senderIdType = socket.userRole === 'regular' ? 'candidateId' : 'businessId';
        const activeNegotiation = await prisma.negotiation.findFirst({
          where: {
            [senderIdType]: socket.userId,
            status: 'ACTIVE',
            expiresAt: { gt: now }
          }
        });

        if (!activeNegotiation || activeNegotiation.id !== Number(negotiation_id)){
          return socket.emit('negotiation:error', {
            error: 'Negotiation mismatch',
            message: 'Not your active negotiation'
          });
        }

        const savedMessage = await prisma.negotiationMessage.create({
          data: {
            negotiationId: Number(negotiation_id),
            senderId: socket.userId,
            senderRole: socket.userRole,
            text
          }
        });

        io.to(`negotiation:${negotiation_id}`).emit('negotiation:message', {
          id: savedMessage.id,
          negotiation_id: Number(negotiation_id),
          negotiationId: Number(negotiation_id),
          sender: { role: socket.userRole, id: socket.userId},
          senderId: socket.userId,
          text,
          content: text,
          createdAt: savedMessage.createdAt
        });

      } catch(err) {
        console.error(err);
        socket.emit('negotiation:error', {
          error: 'Server error',
          message: 'Unexpected error'
        });
      }
    });
  });
  return io;
}

function notifyNegotiationStart(io, negotiation) {
  const { id, candidateId, businessId } = negotiation;

  //emit both parties to their personal rooms
  io.to(`account:${candidateId}`).emit('negotiation:started', { negotiation_id: id });
  io.to(`account:${businessId}`).emit('negotiation:started', { negotiation_id: id });

  // get all sockets in both rooms and join to negotiation room
  io.in(`account:${candidateId}`).socketsJoin(`negotiation:${id}`);
  io.in(`account:${businessId}`).socketsJoin(`negotiation:${id}`);
}
module.exports = { attach_sockets, notifyNegotiationStart, getIo };