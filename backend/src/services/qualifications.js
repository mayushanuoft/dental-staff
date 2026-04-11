'use strict';
const prisma = require('../prisma');

const transitions = {
  admin: {
    submitted: ["approved", "rejected"],
    revised: ["approved", "rejected"],
  },
  regular: {
    created: ["submitted"],
    approved: ["revised"],
    rejected: ["revised"],
  },
};


class QualificationService {
    static async list(where, skip, take) {
        const qualifications = await prisma.qualification.findMany({where, skip, take, include: {user: true, positionType: true}});
        const count = await prisma.qualification.count({where});
        return {count, qualifications};
    }

    static async create(userId, positionId, note) {
        const positionType = await prisma.positionType.findUnique({where: {id: positionId}});
        if (positionType === null) {
            return null;
        }
        const data = {
            status: "created",
            ...(note !== undefined && {note}),
            user: {connect: {id: userId}},
            positionType: {connect: {id: positionId}}
        }
        try {
            return await prisma.qualification.create({data, include: {user: true, positionType: true}});
        } catch (err){
            if (err.code === "P2002") return undefined;
            throw err;
        }
    }

    static async update(id, status, role, note) {
        const qualification = await prisma.qualification.findUnique({where: {id}});
        if (qualification === null) {
            return null;
        } else if (status !== undefined) {
            const allowed = transitions[role]?.[qualification.status] || [];
            if (!allowed.includes(status)) {
                return undefined;
            }
        }
        return await prisma.qualification.update({where: {id}, 
            data: {
                ...(status !== undefined && {status}),
                ...(note !== undefined && {note})
            },
            include: {user: true, positionType: true}});
    }

    static async get(id, userId, role) {
        const qualification = await prisma.qualification.findUnique({where: {id}, include: {positionType: true, user: true}});
        if (qualification === null) {
            return null;
        }
        if (role.toLowerCase() === "business") {
            const valid = await prisma.interest.findFirst({
                where: {
                    candidateId: qualification.user.id,
                    businessId: userId,
                    job: {
                        status: "open",
                        positionTypeId: qualification.positionTypeId 
                        },
                    candidateInterested: true,
                    businessInterested: true
                }
            });
            if (!valid) {
                return undefined;
            }
        }
        return qualification;
    }

    static async updateDocument(qualificationId, userId, docPath){
        const qualification = await prisma.qualification.findUnique({
            where: { id: qualificationId }
        });

        if (!qualification) return { error: 'not_found' };
        if (qualification.userId !== userId) return { error: 'cannot_access' };

        await prisma.qualification.update({
            where: { id: qualificationId },
            data: { document: docPath }
        });

        return { docPath };
    }

    //might not be needed anymore
    static async getInterest(business, candidate, positionTypeId){
        return await prisma.interest.findFirst({
            where: {
                businessId: business,
                candidateId: candidate,
                job: { positionTypeId }
            },
            include: { job: true}
        });
    }
}

module.exports = {QualificationService}
