import { JobService } from "../services/jobs.js";

async function listJobController (req, res) {
    const {sort, order} = req.query;
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    let lat = parseFloat(req.query.lat);
    let lon = parseFloat(req.query.lon);
    let position = parseInt(req.query.position_type_id);
    let business = parseInt(req.query.business_id);

    const skip = (page - 1) * take;
    let orderBy;
    const validOrders = ["asc", "desc"];
    const validSorts = ["updatedAt", "start_time", "salary_min", "salary_max", "distance", "eta"]
    const direction = validOrders.includes(order) ? order : "asc";
    const sort_field = validSorts.includes(sort) ? sort : "start_time";

    if (!["distance", "eta"].includes(sort_field)) {
        orderBy = [{[sort_field]: direction}];
    }
    if ((sort_field === "eta" && Number.isNaN(lat)) ||
        (sort_field === "eta" && Number.isNaN(lon)) ||
        (sort_field === "distance" && Number.isNaN(lat)) ||
        (sort_field === "distance" && Number.isNaN(lon))) {
            return res.status(400).json({error: "Bad request: invalid sort without lat and lon"})
    }
    const where = {
        ...(!Number.isNaN(position) && {positionTypeId: position}),
        ...(!Number.isNaN(business) && {businessId: business}),
        status: "open"
    };
    const options = {sort_field, direction, lat, lon}
    const {count, results} = await JobService.list(where, skip, take, orderBy, options);

    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
        const mapped = results.map(job => ({
            id: job.id,
            status: job.status,
            position_type: {
                id: job.positionType.id,
                name: job.positionType.name
            },
            business: {
                id: job.business.id,
                business_name: job.business.businessName
            },
            salary_min: job.salary_min,
            salary_max: job.salary_max,
            start_time: job.start_time,
            end_time: job.end_time,
            updatedAt: job.updatedAt,
            distance: job.distance,
            eta: job.eta
        }));
        return res.status(200).json({count, results: mapped});
    } else {
        const mapped = results.map(job => ({
            id: job.id,
            status: job.status,
            position_type: {
                id: job.positionType.id,
                name: job.positionType.name
            },
            business: {
                id: job.business.id,
                business_name: job.business.businessName
            },
            salary_min: job.salary_min,
            salary_max: job.salary_max,
            start_time: job.start_time,
            end_time: job.end_time,
            updatedAt: job.updatedAt
        }));
        return res.status(200).json({count, results: mapped});
    }
}


async function getJobController(req, res) {
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
    const lon = req.query.lon !== undefined ? Number(req.query.lon) : undefined;
    const id = Number(req.params["jobId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({ error: "Invalid id" });
    }
    let job;
    if (req.auth.role === "regular") {
        if (lat !== undefined && typeof lat !== "number") {
            return res.status(400).json({error:"Invalid payload"});
        } else if (lon !== undefined && typeof lon !== "number") {
            return res.status(400).json({error:"Invalid payload"});
        } else if ((lat !== undefined) !== (lon !== undefined)) {
            return res.status(400).json({error:"Invalid payload: lat and lon must be specified"});
        }
        job = await JobService.get(id, lat, lon);
        if (job === null) {
        return res.status(404).json({ error: "Job not found" });
        } else if (!(job.status === "open" || job.worker?.id === req.auth.id)) {
            return res.status(403).json({error:"Forbidden from viewing that job"});
        }
    } else {
        if (lat !== undefined || lon !== undefined) {
            return res.status(400).json({error:"Invalid payload"});
        }
        job = await JobService.get(id, lat, lon);
        if (job === null || job.business.id !== req.auth.id) {
            return res.status(404).json({ error: "Job not found" });
        }
    }
    const data = {
        id: job.id,
        status: job.status,
        position_type: {
            id: job.positionType.id,
            name: job.positionType.name
        },
        business: {
            id: job.business.id,
            business_name: job.business.businessName
        },
        worker: job.worker ? {
            id: job.worker.id,
            first_name: job.worker.firstName,
            last_name: job.worker.lastName
        } : null,
        note: job.note,
        salary_min: job.salary_min,
        salary_max: job.salary_max,
        start_time: job.start_time,
        end_time: job.end_time,
        updatedAt: job.updatedAt
    }
    if (lat !== undefined) {
        data.distance = job.distance
        data.eta = job.eta
    };
    return res.status(200).json(data);
}

async function noShowJobController(req, res) {
    const id = Number(req.params["jobId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({ error: "Invalid id" });
    }
    const job = await JobService.noShow(id);

    if (job === null) {
        return res.status(404).json({ error: "Job not found" });
    } else if (job === undefined) {
        return res.status(409).json({ error: "Conflict: Time conflict" });
    }
    return res.status(200).json({
        id: job.id,
        status: job.status,
        updatedAt: job.updatedAt
    })
}

async function interestedJobController(req, res) { // doesnt do anything for inactivity timer
    const id = Number(req.params["jobId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({ error: "Invalid id" });
    }
    const {interested} = req.body;
    if (interested === undefined || typeof interested !== "boolean") {
        return res.status(400).json({error:"Invalid payload"});
    }
    const job = await JobService.interested(id, req.auth.id, interested);
    if (job.error === 404) {
        return res.status(404).json({ error: "Job not found"});
    } else if (job.error === 409) {
        return res.status(409).json({ error: "Conflict"});
    } else if (job.error === 403) {
        return res.status(403).json({ error: "Forbidden: not qualified" });
    } else if (job.error === 400) {
        return res.status(400).json({ error: "Bad request"});
    } else {
        return res.status(200).json({
            id: job.id,
            job_id: job.jobId,
            candidate: {
                id: job.candidateId,
                interested: job.candidateInterested
            },
            business: {
                id: job.businessId,
                interested: job.businessInterested
            }
        });
    }
}

async function listCandidatesJobController(req, res) {
    const id = Number(req.params["jobId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({error: "Invalid id" });
    }
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * take;

    const result = await JobService.candidateList(id, req.auth.id, skip, take);
    if (result === undefined) {
        return res.status(404).json({error: "Job not found"});
    }
    const {count, results: candidates} = result;
    const results = candidates.map(candidate => ({
        id: candidate.id,
        first_name: candidate.firstName,
        last_name: candidate.lastName,
        invited: candidate.invited
    }));

    return res.status(200).json({count, results});
}


async function getCandidateJobController(req, res) {
    const jobId = Number(req.params["jobId"]);
    const userId = Number(req.params["userId"])
    if (Number.isNaN(jobId) || Number.isNaN(userId)) {
        return res.status(400).json({error: "Invalid id"});
    }
    const {user, qualification, job, interestId, error} = await JobService.candidateGet(jobId, userId, req.auth.id);
    if (error === 404) {
        return res.status(404).json({error: "Job/User not found"});
    } else if (error === 403) {
        return res.status(403).json({error: "Forbidden"});
    }
    const isCurrentWorker = job.workerId === user.id;
    const data = {
        interest_id: interestId,
        is_current_worker: isCurrentWorker,
        user: {
            id: user.id,
            first_name: user.firstName,
            last_name: user.lastName,
            avatar: user.avatar,
            resume: user.resume,
            biography: user.biography,
            qualification: {
                id: qualification.id,
                position_type_id: qualification.positionTypeId,
                document: qualification.document,
                note: qualification.note,
                updatedAt: qualification.updatedAt
            }
        },
        job: {
            id: job.id,
            status: job.status,
            position_type: {
                id: job.positionType.id,
                name: job.positionType.name,
                description: job.positionType.description
            },
            start_time: job.start_time,
            end_time: job.end_time
        }
    };

    if (isCurrentWorker) {
        data.user.email = user.account.email;
        data.user.phone_number = user.phoneNumber;
        data.job = {
            id: job.id,
            status: job.status,
            position_type: {
                id: job.positionType.id,
                name: job.positionType.name,
                description: job.positionType.description
            },
            start_time: job.start_time,
            end_time: job.end_time
        };
    }
    return res.status(200).json(data);
}


async function inviteJobController(req, res) { // doesnt do anything for inactivity timer
    const jobId = Number(req.params["jobId"]);
    const userId = Number(req.params["userId"]);
    if (Number.isNaN(jobId) || Number.isNaN(userId)) {
        return res.status(400).json({error: "Invalid id"});
    }
    const {interested} = req.body;
    if (interested === undefined || typeof interested !== "boolean") {
        return res.status(400).json({error:"Invalid payload"});
    }
    const job = await JobService.invite(jobId, userId, req.auth.id, interested);
    if (job.error === 404) {
        return res.status(404).json({ error: "Job not found"});
    } else if (job.error === 409) {
        return res.status(409).json({ error: "Conflict"});
    } else if (job.error === 403) {
        return res.status(403).json({ error: "Forbidden: not qualified" });
    } else if (job.error === 400) {
        return res.status(400).json({ error: "Bad request"});
    } else {
        return res.status(200).json({
            id: job.id,
            job_id: job.jobId,
            candidate: {
                id: job.candidateId,
                interested: job.candidateInterested
            },
            business: {
                id: job.businessId,
                interested: job.businessInterested
            }
        });
    }
}

async function interestListJobController(req, res) {
    const jobId = Number(req.params["jobId"]);
    if (Number.isNaN(jobId)) {
        return res.status(400).json({error: "Invalid id"});
    }
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * take;

    const {count, interested, error} = await JobService.interestList(jobId, req.auth.id, skip, take)
    if (error === 404) {
        return res.status(404).json({ error: "Job not found"});
    }
    const results = interested.map(interest => ({
        interest_id: interest.id,
        mutual: !!interest.businessInterested,
        user: {
            id: interest.candidate.id,
            first_name: interest.candidate.firstName,
            last_name: interest.candidate.lastName
        }
    }));

    return res.status(200).json({count, results});
}

export {
    listJobController,
    getJobController,
    noShowJobController,
    interestedJobController,
    listCandidatesJobController,
    getCandidateJobController,
    inviteJobController,
    interestListJobController
};
