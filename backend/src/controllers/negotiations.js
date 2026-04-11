'use strict';
const { NegotiationService } = require('../services/negotiations');
const { getIo } = require('../socket');

function toApiNegotiation(negotiation) {
    return {
        id: negotiation.id,
        status: negotiation.status,
        createdAt: negotiation.createdAt,
        updatedAt: negotiation.updatedAt,
        expiresAt: negotiation.expiresAt,
        job: negotiation.job ? {
            id: negotiation.job.id,
            status: negotiation.job.status,
            positionType: {
                id: negotiation.job.positionType.id,
                name: negotiation.job.positionType.name
            },
            business: {
                id: negotiation.job.business.id,
                name: negotiation.job.business.businessName
            },
            salary_min: negotiation.job.salary_min,
            salary_max: negotiation.job.salary_max,
            start_time: negotiation.job.start_time,
            end_time: negotiation.job.end_time,
            updatedAt: negotiation.job.updatedAt,
        } : undefined,
        user: negotiation.candidate ? {
            id: negotiation.candidate.id,
            first_name: negotiation.candidate.firstName,
            last_name: negotiation.candidate.lastName
        } : undefined,
        businessDecision: negotiation.businessDecision,
        userDecision: negotiation.candidateDecision,
        messages: (negotiation.messages || []).map((m) => ({
            id: m.id,
            negotiation_id: m.negotiationId,
            senderId: m.senderId,
            sender: {
                id: m.senderId,
                role: m.senderRole
            },
            text: m.text,
            content: m.text,
            createdAt: m.createdAt
        }))
    };
}

async function startNegotiationController(req, res) {
    const now = new Date();
    const { interest_id } = req.body;
    if (!interest_id) return res.status(400).json( { error: 'Missing required fields' });

    const role = req.auth.role.toLowerCase();
    const result = await NegotiationService.startNegotiation(req.auth.id, role, Number(interest_id), now);

    if (result.error === 'not_found') return res.status(404).json({ error: 'Interest not found' });
    if (result.error === 'non_mutual') return res.status(403).json({ error: 'Interest not mutual' });
    if (result.error === 'not_discoverable') return res.status(403).json({ error: 'Candidate is not discoverable' });
    if (result.error === 'job_unavailable') return res.status(409).json({ error: 'Job is no longer available' });
    if (result.error === 'conflict') {
        return res.status(409).json({ 
            error: 'Candidate or business is already in an active negotiation',
            wait_time: result.waitTime
        });
    }

    const status = result.alreadyExists ? 200 : 201;

    return res.status(status).json(toApiNegotiation(result.negotiation));
}

async function getNegotiationController(req, res) {
    const now = new Date();
    const role = req.auth.role.toLowerCase();

    const result = await NegotiationService.getNegotiation(req.auth.id, role, now);

    if (result.error === 'not_found') return res.status(200).json({ negotiation: null });
    return res.status(200).json({ negotiation: toApiNegotiation(result.negotiation) });
}

async function makeDecisionController(req, res) {
    const now = new Date();
    const { decision, negotiation_id } = req.body;

    if (!decision || !negotiation_id) return res.status(400).json({ error: 'Missing fields'});
    if (!['accept', 'decline'].includes(decision)) return res.status(400).json({ error: 'Invalid decision' });

    const role = req.auth.role.toLowerCase();
    const result = await NegotiationService.makeDecision(req.auth.id, role, Number(negotiation_id), decision, now);

    if (result.error === 'not_found') return res.status(404).json({ error: 'No active negotiation was found'});
    if (result.error === 'mismatch') return res.status(409).json({ error: 'Negotiation id does not match the active negotiation'});
    if (result.error === 'expired') return res.status(409).json({ error: 'Negotitation expired'});

    const io = getIo();
    if (io) {
        io.to(`negotiation:${result.negotiation.id}`).emit('negotiation:decision-updated', {
            negotiation_id: result.negotiation.id,
            status: result.negotiation.status,
            candidateDecision: result.negotiation.candidateDecision,
            businessDecision: result.negotiation.businessDecision,
            updatedAt: result.negotiation.updatedAt
        });
    }

    return res.status(200).json({
        id: result.negotiation.id,
        status: result.negotiation.status,
        createdAt: result.negotiation.createdAt,
        updatedAt: result.negotiation.updatedAt,
        expiresAt: result.negotiation.expiresAt,
        decisions: {
            candidate: result.negotiation.candidateDecision,
            business: result.negotiation.businessDecision
        }
    });
}

async function finalizeEarlyController(req, res) {
    const now = new Date();
    const { negotiation_id } = req.body;
    if (!negotiation_id) return res.status(400).json({ error: 'Missing negotiation_id' });

    const result = await NegotiationService.finalizeEarly(req.auth.id, Number(negotiation_id), now);

    if (result.error === 'not_found') return res.status(404).json({ error: 'No active negotiation found' });

    const io = getIo();
    if (io) {
        io.to(`negotiation:${result.negotiation.id}`).emit('negotiation:decision-updated', {
            negotiation_id: result.negotiation.id,
            status: result.negotiation.status,
            candidateDecision: result.negotiation.candidateDecision,
            businessDecision: result.negotiation.businessDecision,
            updatedAt: result.negotiation.updatedAt
        });
    }

    return res.status(200).json({
        id: result.negotiation.id,
        status: result.negotiation.status,
        finalStatus: result.finalStatus
    });
}

module.exports = {
    startNegotiationController,
    getNegotiationController,
    makeDecisionController,
    finalizeEarlyController
};