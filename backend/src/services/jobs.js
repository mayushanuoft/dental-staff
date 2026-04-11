'use strict'
const prisma = require('../prisma');

class JobService {
    static haversine(lat1, lon1, lat2, lon2) {
        const R = 6371.2;
        const toRad = (deg) => deg * Math.PI / 180;

        const dLat = toRad(lat2-lat1);
        const dLon = toRad(lon2-lon1);

        const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) *
            Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) ** 2;

        const c = 2 * Math.asin(Math.sqrt(a));
        return R * c;
    }

    static async list(where, skip, take, orderBy, options) {
        const {sort_field, direction, lat, lon} =  options
        const hasLocation = !Number.isNaN(lat) && !Number.isNaN(lon);
        const isGeoSort = ["distance", "eta"].includes(sort_field);

        if (!hasLocation) {
            const jobs = await prisma.job.findMany({where, skip, take, orderBy, include: {business: true, positionType: true}})
            const count = await prisma.job.count({where});
            return {count, results: jobs}
        }
        const jobs = await prisma.job.findMany({where, include: {business: true, positionType: true}});
        const enriched = jobs.map(job => {
            const distance = this.haversine(lat, lon, job.business.lat, job.business.lon);
            const eta = (distance / 30) * 60;
            return {...job, distance: Math.round(distance), eta: Math.round(eta)};
        });
        if (isGeoSort) {
            enriched.sort((a, b) => 
                direction === "asc"
                ? a[sort_field] - b[sort_field]
                : b[sort_field] - a[sort_field]
            );
        } else {
            enriched.sort((a, b) => {
                if (a[sort_field] < b[sort_field]) return direction === "asc" ? -1 : 1;
                if (a[sort_field] > b[sort_field]) return direction === "asc" ? 1 : -1;
                return 0;
            });
        }
        const paginated = enriched.slice(skip, skip + take);

        return {count: enriched.length, results: paginated}
    }

    static async get(id, lat, lon) {
        const job = await prisma.job.findUnique({where: {id}, include: {business: true, positionType: true, worker: true}});
        if (job === null) {
            return null;
        }
        if (lat !== undefined && lon !== undefined) {
            const distance = this.haversine(lat, lon, job.business.lat, job.business.lon);
            const eta = (distance / 30) * 60;
            return {...job, distance: Math.round(distance), eta: Math.round(eta)};
        } else {
            return job;
        }
    }

    static async noShow(id) {
        const job = await prisma.job.findUnique({where: {id}, include: {business: true, positionType: true, worker: true}});
        const now = new Date();

        if (job === null) {
            return null;
        } else if (job.status !== "filled" || 
            now < job.start_time ||
            now >= job.end_time) {
                return undefined;
        }
        await prisma.regularUser.update({where: {id: job.worker.id}, data: {suspended: true}});
        return await prisma.job.update({where: {id}, data: {status: "cancelled"}});
    }

    static async interested(jobId, userId, interested) {
        const job = await prisma.job.findUnique({where: {id: jobId}});
        if (job === null) {
            return {error: 404};
        } else if (job.status !== "open") {
            return {error: 409};
        }
        const inNegotiation = await prisma.negotiation.findFirst({where: {jobId, candidateId: userId, status: "active"}});
        if (inNegotiation !== null) {
            return {error: 409};
        }
        const qualification = await prisma.qualification.findFirst({where: {userId, positionTypeId: job.positionTypeId, status: "approved"}});
        if (qualification === null) {
            return {error: 403};
        }

        const existing = await prisma.interest.findFirst({where: {jobId, candidateId: userId}});
        if (interested) {
            if (existing) {
                if (existing.candidateInterested !== interested) {
                    return await prisma.interest.update({where: {id: existing.id}, data: {candidateInterested: interested}});
                }
                return existing;
            } else if (!existing) {
                return await prisma.interest.create({data: {jobId, candidateId: userId, businessId: job.businessId, candidateInterested: interested}});
            }
        } else if (!interested) {
            if (!existing) {
                return {error: 400};
            } else if (existing.candidateInterested === interested) {
                return {error: 400};
            } else if (existing.candidateInterested !== interested) {
                return await prisma.interest.update({where: {id: existing.id}, data: {candidateInterested: interested}});
            }
        }
    }

    static async candidateList(jobId, businessId, skip, take) {
        const job = await prisma.job.findUnique({where: {id: jobId}});
        if (job === null || job.businessId !== businessId) {
            return;
        }
        const candidates = await prisma.regularUser.findMany({
            where: {
                qualifications: {
                    some: {
                        positionTypeId: job.positionTypeId,
                        status: "approved"
                    }
                },
                filledJobs: {
                    none: {
                        status: "filled",
                        AND: [
                            { start_time: { lt: job.end_time } },
                            { end_time: { gt: job.start_time } }
                        ]
                    }
                }
            },
            skip,
            take
        });

        const invites = await prisma.interest.findMany({where: {jobId, businessInterested: true}});

        const inviteSet = new Set(invites.map(i => i.candidateId));
        const results = candidates.map(c => ({
            ...c,
            invited: inviteSet.has(c.id)
        }));

        const count = await prisma.regularUser.count({where: {qualifications: {
            some: {
                positionTypeId: job.positionTypeId,
                 status: "approved"
            }},
            filledJobs: {
                none: {
                    status: "filled",
                    AND: [
                        { start_time: {lt: job.end_time}},
                        { end_time: {gt: job.start_time}}
                    ]
                }
            }
        }});

    return {count, results};
    }

    static async candidateGet(jobId, userId, businessId) {
        const job = await prisma.job.findUnique({where: {id: jobId}, include: {positionType: true}});
        const user = await prisma.regularUser.findUnique({where: {id: userId}, include: {account: true}});
        if (job === null || job.businessId !== businessId || user === null) {
            return {error: 404};
        }
        const qualification = await prisma.qualification.findFirst({where: {userId, positionTypeId: job.positionTypeId, status: "approved"}});
        if (qualification === null) {
            return {error: 403};
        }

        const now = new Date();
        const conflict = await prisma.job.findFirst({
            where: {workerId: userId, status: "filled",
                AND: [
                    { start_time: { lt: job.end_time } },
                    { end_time: { gt: job.start_time } }
                ]
            }
        });

        if (!(job.workerId === userId && now < job.end_time)) {
            if (conflict !== null) {
                return {error: 403};
            }
        }

        const interest = await prisma.interest.findFirst({ where: { jobId, candidateId: userId } });

        return {user, qualification, job, interestId: interest?.id ?? null};
    }


    static async invite(jobId, userId, businessId, interested) {
        const job = await prisma.job.findUnique({where: {id: jobId}, include: {positionType: true}});
        const user = await prisma.regularUser.findUnique({where: {id: userId}, include: {account: true}});
        const inNegotiation = await prisma.negotiation.findFirst({where: {jobId, candidateId: userId, status: "active"}});
        if (job === null || job.businessId !== businessId || user === null) {
            return {error: 404};
        } else if (job.status !== "open" || inNegotiation !== null) {
            return {error: 409};
        } 
        const qualification = await prisma.qualification.findFirst({where: {userId, positionTypeId: job.positionTypeId, status: "approved"}});
        if (qualification === null) {
            return {error: 403};
        }

        const existing = await prisma.interest.findFirst({where: {jobId, candidateId: userId}});
        if (interested) {
            if (existing) {
                if (existing.businessInterested !== interested) {
                    return await prisma.interest.update({where: {id: existing.id}, data: {businessInterested: interested}});
                }
                return existing;
            } else if (!existing) {
                return await prisma.interest.create({data: {jobId, candidateId: userId, businessId: job.businessId, businessInterested: interested}});
            }
        } else if (!interested) {
            if (!existing) {
                return {error: 400};
            } else if (existing.businessInterested === interested) {
                return {error: 400};
            } else if (existing.businessInterested !== interested) {
                return await prisma.interest.update({where: {id: existing.id}, data: {businessInterested: interested}});
            }
        }
    }

    static async interestList (jobId, businessId, skip, take){
        const job = await prisma.job.findUnique({where: {id: jobId}});
        if (job === null || job.businessId !== businessId) {
            return {error: 404};
        }
        const interested = await prisma.interest.findMany({where: {jobId, candidateInterested: true}, include: {candidate: true}, skip, take});
        const count = await prisma.interest.count({where: {jobId, candidateInterested: true}})

        return {count, interested}
    }
}




module.exports = {JobService}