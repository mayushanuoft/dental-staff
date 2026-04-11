'use strict'
const prisma = require('../prisma');
const { SystemService } = require('./system');
const { getIo, notifyNegotiationStart } = require('../socket')

function isNegotiationExpired(negotiation, now){
    return now >= new Date(negotiation.expiresAt);
}

class NegotiationService {
    static async expireOverdueNegotiations(now = new Date()) {
        const overdue = await prisma.negotiation.findMany({
            where: {
                status: 'ACTIVE',
                expiresAt: { lte: now }
            },
            select: {
                id: true,
                jobId: true,
                candidateId: true,
                interestId: true,
                candidateDecision: true,
                businessDecision: true
            }
        });

        for (const negotiation of overdue) {
            const candidateDecision = negotiation.candidateDecision?.toLowerCase();
            const businessDecision = negotiation.businessDecision?.toLowerCase();

            let finalStatus = 'EXPIRED';
            if (candidateDecision === 'decline' || businessDecision === 'decline') {
                finalStatus = 'FAILED';
            } else if (candidateDecision === 'accept' && businessDecision === 'accept') {
                finalStatus = 'SUCCESS';
            }

            const ops = [
                prisma.negotiation.update({
                    where: { id: negotiation.id },
                    data: { status: finalStatus }
                })
            ];

            if (finalStatus === 'SUCCESS') {
                ops.push(
                    prisma.job.update({
                        where: { id: negotiation.jobId },
                        data: { status: 'filled', workerId: negotiation.candidateId }
                    }),
                    prisma.regularUser.update({
                        where: { id: negotiation.candidateId },
                        data: { lastActive: now, available: false }
                    })
                );
            }

            if (finalStatus === 'FAILED') {
                ops.push(
                    prisma.regularUser.update({
                        where: { id: negotiation.candidateId },
                        data: { lastActive: now, available: true }
                    }),
                    prisma.interest.update({
                        where: { id: negotiation.interestId },
                        data: { candidateInterested: null, businessInterested: null }
                    })
                );
            }

            await prisma.$transaction(ops);
        }

        return { count: overdue.length };
    }

    static async startNegotiation(requesterID, role, interestId, now) {
        const interest = await prisma.interest.findUnique({
            where: {id: interestId},
            include: {
                job: true,
                candidate: { include: { account: true }},
                business: true
            }
        });

        if (!interest) return { error: 'not_found'};
        
        // Request has to be made by only an interested party
        const isCandidate = role === 'regular' && interest.candidateId === requesterID;
        const isBusiness = role === 'business' && interest.businessId === requesterID;
        if (!isCandidate && !isBusiness) return {error: 'not_found'};
        
        // Check for mutual interest
        if (!interest.candidateInterested || !interest.businessInterested) {
            return { error: 'non_mutual'};
        }

        // Check if the job is open and not expired
        const negotiationWindow = SystemService.getNegotiationWindow()*1000;
        const jobExpired = now.getTime() >= new Date(interest.job.start_time).getTime() - negotiationWindow;
        if (interest.job.status !== 'open' || jobExpired){
            return { error: 'job_unavailable'};
        }

        // See if interest has an active negotiation
        const existing = await prisma.negotiation.findFirst({
            where: { interestId, status: 'ACTIVE'},
            include: {
                job: { include: { positionType: true, business: true } },
                candidate: true,
                messages: { orderBy: { createdAt: 'asc' } }
            }
        });
        if (existing && !isNegotiationExpired(existing, now)){
            return { negotiation: existing, alreadyExists: true };
        }
        
        // check if either party is already in another negotiation 
        const candidateInNegotiation = await prisma.negotiation.findFirst({
            where: {
                candidateId: interest.candidateId,
                status: 'ACTIVE',
                expiresAt: { gt: now }
            }
        });
        const businessInNegotiation = await prisma.negotiation.findFirst({
            where: {
                businessId: interest.businessId,
                status: 'ACTIVE',
                expiresAt: { gt: now }
            }
        });

        if (candidateInNegotiation || businessInNegotiation) {
            const waiting = candidateInNegotiation || businessInNegotiation;
            const waitTime = Math.ceil((new Date(waiting.expiresAt) - now) / 1000);
            return { error: 'conflict', waitTime};
        }

        // Candidate already expressed interest, so only block clearly invalid accounts.
        const user = interest.candidate;
        if (!user.account.activated || user.suspended){
            return { error: 'not_discoverable'}
        }

        // negotiation expiry
        const expiresAt = new Date(now.getTime() + negotiationWindow);

        const negotiation = await prisma.negotiation.create({
            data: {
                interestId,
                jobId: interest.jobId,
                candidateId: interest.candidateId,
                businessId: interest.businessId,
                status: 'ACTIVE',
                expiresAt,
                candidateDecision: null,
                businessDecision: null
            },
            include: {
                job: { include: {positionType: true, business: true }},
                candidate: true,
                messages: { orderBy: { createdAt: 'asc' } }
            }
        });

        //notify both parties
        const io = getIo();
        if (io) notifyNegotiationStart(io, negotiation);

        return { negotiation, alreadyExists: false };
    }

    static async getNegotiation(requesterId, role, now){
        const where = {
            status: 'ACTIVE',
            expiresAt: {gt: now}
        };

        if (role === 'regular') where.candidateId = requesterId;
        else where.businessId = requesterId;

        const negotiation = await prisma.negotiation.findFirst({
            where,
            include: {
                job: { include: {positionType: true, business: true}},
                candidate: true,
                messages: { orderBy: { createdAt: 'asc' } }
            }
        });

        if (!negotiation) return { error: 'not_found'};
        return {negotiation};
    }

    static async makeDecision(requeterId, role, negotiationId, decision, now) {
        const negotiation = await prisma.negotiation.findFirst({
            where: {
                status: 'ACTIVE',
                expiresAt: {gt: now},
                ... (role === 'regular' ? { candidateId : requeterId} : { businessId: requeterId })
            }
        });

        if (!negotiation) return { error: 'not_found'};
        if (negotiation.id !== negotiationId) return { error: 'mismatch'};
        if (isNegotiationExpired(negotiation, now)) return { error: 'expired' };

        const decisionField = role === 'regular' ? 'candidateDecision' : 'businessDecision';

        const updated = await prisma.negotiation.update({
            where: { id: negotiation.id },
            data: { [decisionField]: decision }
        });

        return {negotiation: updated}
    }

    static async finalizeEarly(businessId, negotiationId, now) {
        const negotiation = await prisma.negotiation.findFirst({
            where: {
                id: negotiationId,
                businessId,
                status: 'ACTIVE',
                expiresAt: { gt: now }
            }
        });

        if (!negotiation) return { error: 'not_found' };

        const cd = negotiation.candidateDecision?.toLowerCase();
        const bd = negotiation.businessDecision?.toLowerCase();

        let finalStatus = 'EXPIRED';
        if (cd === 'decline' || bd === 'decline') {
            finalStatus = 'FAILED';
        } else if (cd === 'accept' && bd === 'accept') {
            finalStatus = 'SUCCESS';
        }

        const ops = [
            prisma.negotiation.update({
                where: { id: negotiation.id },
                data: { status: finalStatus }
            })
        ];

        if (finalStatus === 'SUCCESS') {
            ops.push(
                prisma.job.update({
                    where: { id: negotiation.jobId },
                    data: { status: 'filled', workerId: negotiation.candidateId }
                }),
                prisma.regularUser.update({
                    where: { id: negotiation.candidateId },
                    data: { available: false }
                })
            );
        } else if (finalStatus === 'FAILED') {
            ops.push(
                prisma.regularUser.update({
                    where: { id: negotiation.candidateId },
                    data: { available: true }
                }),
                prisma.interest.update({
                    where: { id: negotiation.interestId },
                    data: { candidateInterested: null, businessInterested: null }
                })
            );
        }

        const [resolved] = await prisma.$transaction(ops);
        return { negotiation: resolved, finalStatus };
    }
}

module.exports = { NegotiationService };