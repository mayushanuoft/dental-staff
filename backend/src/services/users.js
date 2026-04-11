'use strict';
const prisma = require('../prisma');

class UserService {
    static async list (where, skip, take) {

        const users = await prisma.regularUser.findMany({where, skip, take, include: {account: true}});
        const count = await prisma.regularUser.count({where});
        return {count, users};
    }

    static async create(newUser) {
        if ((await prisma.account.findUnique({where: {email: newUser.data.email}})) === null) {
            return await prisma.account.create(newUser);
        } else {
            return;
        }
    }

    static profile(currUser) {
        
    }

    static async update(id, updates) {
        try {
            return await prisma.regularUser.update({
                where: {id},
                data: updates
            });
        } catch (err) {
            return null;
        }

    }

    static async suspend(userId, suspended) {
        try {
            return await prisma.regularUser.update({where: {id: userId}, data: {suspended}, include: {account: true}});
        }
        catch (err){
            return null;
        }
    }

    static async setAvailability(id, available) {
        const user = await prisma.regularUser.findUnique({
            where: {id},
            include: { qualifications: {where: {status: 'approved' } }}
        });

        if (user.suspended) return { error: 'suspended' };
        if (available && user.qualifications.length === 0) return { error: 'no_qualifications'};

        return await prisma.regularUser.update({
            where: {id},
            data: {available, 
                lastActive: new Date()
            }
        });
    }

    static async invites(where, skip, take) {
        const jobs = await prisma.interest.findMany({where, skip, take, include: {job: {include: {positionType: true, business: true}}}});
        const count = await prisma.interest.count({ where });
        return { count, jobs };
    }

    static async interests(where, skip, take) {
        const jobs = await prisma.interest.findMany({where, skip, take, include: {job: {include: {positionType: true, business: true}}}});
        const count = await prisma.interest.count({where});
        return { count, jobs };
    }

    static async myJobs(userId) {
        return await prisma.job.findMany({
            where: {
                workerId: userId,
                status: {
                    in: ['filled', 'completed', 'cancelled']
                }
            },
            include: {
                positionType: true,
                business: true
            },
            orderBy: [
                { start_time: 'asc' },
                { updatedAt: 'desc' }
            ]
        });
    }

    static async getUser(id) {
        return await prisma.account.findUnique({
            where: { id },
            include: { regularUser: true }
        });
    }

}
module.exports = {UserService}
