'use strict';
const prisma = require('../prisma');

class BusinessService {
        static async list (where, skip, take, orderBy) {

        const businesses = await prisma.business.findMany({where, skip, take, ...(orderBy && {orderBy}), include: {account: true}});
        const count = await prisma.business.count({where});
        return {count, businesses};
    }


    static async create(newBusiness) {
        if ((await prisma.account.findUnique({where: {email: newBusiness.email}})) === null) {
            return await prisma.account.create({data: newBusiness, include: {business: true, resetToken: true}});
        } else {
            return;
        }
    }

    static async get(businessId) {
        try {
            return await prisma.business.findUnique({
                where: {id: businessId}, 
                include: {account: true}
            });
        } catch (err) {
            return null; 
        }
    }

    static async verify(businessId, verified) {
        try {
            return await prisma.business.update({
                where: {id: businessId}, 
                data: {verified}, 
                include: {account: true}});
        }
        catch (err){
            return null;
        }
    }

    static async profile(id) {
        return await prisma.business.findUnique({where: {id}, include: {account: true}});
    }

    static async update(id, business) {
        try {
            return await prisma.business.update({where: {id}, data: {
                ...(business.business_name !== undefined && {businessName: business.business_name}),
                ...(business.owner_name !== undefined && {ownerName: business.owner_name}),
                ...(business.phone_number !== undefined && {phoneNumber: business.phone_number}),
                ...(business.postal_address !== undefined && {postalAddress: business.postal_address}),
                ...(business.lon !== undefined && {lon: business.lon}),
                ...(business.lat !== undefined && {lat: business.lat}),
                ...(business.avatar !== undefined && {avatar: business.avatar}),
                ...(business.biography !== undefined && {biography:business.biography}),
            }});
        }
        catch (err){
            return null;
        }
    }

    static async postJob(job) {
        const business = await prisma.business.findUnique({where: {id: job.businessId}});
        if (!business.verified) {
            return {error: 403}
        }
        return await prisma.job.create({data: job, include: {business: true, positionType: true}});
    }

    static async listJob(where, skip, take) {
        const jobs = await prisma.job.findMany({where, skip, take, include: {positionType: true, worker: true}});
        const count = await prisma.job.count({where});
        return {count, jobs};
    }

    static async updateJob(jobId, businessId, data) {
        const job = await prisma.job.findUnique({where: {id: jobId}});
        if (job === null || job.businessId !== businessId) {
            return {error: 404};
        }

        const now = new Date();
        if (job.status !== "open" || now >= job.start_time) {
            return {error: 409};
        }

        const newSalaryMin = data.salary_min ?? job.salary_min;
        const newSalaryMax = data.salary_max ?? job.salary_max;
        if (newSalaryMin < 0 || newSalaryMax < newSalaryMin) {
            return {error: 400}
        }

        let newStart = job.start_time;
        let newEnd = job.end_time;
        if (data.start_time !== undefined) {
            const parsed = new Date(data.start_time);
            if (Number.isNaN(parsed.getTime()) || parsed <= now) {
                return {error: 400};
            }
            newStart = parsed;
            data.start_time = parsed;
        }   
        if (data.end_time !== undefined) {
            const parsed = new Date(data.end_time);
            if (Number.isNaN(parsed.getTime()) || parsed <= now) {
                return {error: 400};
            }
            newEnd = parsed;
            data.end_time = parsed;
        }   

        if (newEnd <= newStart) {
            return {error: 400}
        }

        return await prisma.job.update({where: {id: jobId}, data})
    }


    

    static async deleteJob(jobId, businessId) {
        const job = await prisma.job.findUnique({where: {id: jobId}, include: {negotiations: true}})
        if (job === null || job.businessId !== businessId) {
            return {error: 404};
        }
        if (!["open", "expired"].includes(job.status)) {
            return {error: 409};
        }
        const hasActiveNegotiation = job.negotiations.some(
            n => n.status === "active"
        );
        if (hasActiveNegotiation) {
            return {error: 409}
        }

        return await prisma.job.delete({where: {id: jobId}});
    }
    
}
module.exports = {BusinessService};