const {BusinessService} = require("../services/businesses");
const {SystemService} = require("../services/system")
const { uploadBusinessAvatar } = require("../middleware/uploads")

const bcrypt = require('bcrypt')
const { v4: uuidv4 } = require('uuid')

const { notValidString, ValidBoolean, updateHelper, isValidPassword, isValidEmail, isValidDate} = require("../validators/validators")

async function createBusinessController(req, res) {
    const business = req.body;
    if (notValidString(business.business_name) ||
        notValidString(business.owner_name) ||
        notValidString(business.email) ||
        notValidString(business.password) ||
        notValidString(business.phone_number) ||
        notValidString(business.postal_address) ||
        business.location === undefined || typeof business.location !== "object" ||
        business.location.lat === undefined || typeof business.location.lat !== "number" ||
        business.location.lon === undefined || typeof business.location.lon !== "number") {
            return res.status(400).json({error:"Invalid payload"});
    } else {

        if (!isValidEmail(business.email)) return res.status(400).json({error:"Invalid email"}); 
        if (Math.abs(business.location.lat) > 90 || Math.abs(business.location.lon) > 180)  return res.status(400).json({error:"Invalid location"});
        const hashedPass = await bcrypt.hash(business.password, 10);
        const currTime = new Date();
        const token = uuidv4()
        const data = {
            email: business.email,
            password: hashedPass,
            role: "business",
            createdAt: currTime,
            business: {
                create: {
                    businessName: business.business_name,
                    ownerName: business.owner_name,
                    phoneNumber: business.phone_number,
                    postalAddress: business.postal_address,
                    lon: business.location.lon,
                    lat: business.location.lat
                }
            },
            resetToken: {
                create: {
                    token: token,
                    createdAt: currTime,
                    expiresAt: new Date(currTime.getTime() + 7 * 24 * 60 * 60 * 1000)
                }
            }
        }
        const newBusiness = await BusinessService.create(data);
        if (newBusiness === undefined) {
            return res.status(409).json({error:"Account with that email already exists"});
        }
        return res.status(201).json({
            id: newBusiness.id,
            business_name: newBusiness.business.businessName,
            owner_name: newBusiness.business.ownerName,
            email: newBusiness.email,
            activated: newBusiness.activated,
            verified: newBusiness.business.verified,
            role: newBusiness.role.toLowerCase(),
            phone_number: newBusiness.business.phoneNumber,
            postal_address: newBusiness.business.postalAddress,
            location: {lon: newBusiness.business.lon, lat: newBusiness.business.lat},
            createdAt: newBusiness.createdAt,
            resetToken: newBusiness.resetToken.at(-1).token,
            expiresAt: newBusiness.resetToken.at(-1).expiresAt
        });
    }
}

async function listBusinessController(req, res) {
    const {keyword, order, sort} = req.query;
    
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * take;
    const activated = ValidBoolean(req.query.activated);
    const verified = ValidBoolean(req.query.verified);
    let orderBy = undefined;
    const validOrders = ["asc", "desc"];
    let validSorts;

    if (activated === null || verified === null) {
        return res.status(400).json({ error: "Invalid params"});
    }
    
    if (req.auth && req.auth.role.toLowerCase() === "admin") {
        validSorts = ["business_name", "email", "owner_name"];
        const direction = validOrders.includes(order) ? order : "asc";
        const sort_field = validSorts.includes(sort) ? sort : undefined;
        if (sort_field !== undefined) {
            if (sort_field === "email") {
                orderBy = {account: {email: direction}};
            } else if (sort_field === "owner_name") {
                orderBy = {ownerName: direction};
            } else if (sort_field === "business_name") {
                orderBy = {businessName: direction};
            } else {
                orderBy = {[sort_field]: direction};
            }
        }
        const where = {
            ...(verified !== undefined && {verified}),
            ...(activated !== undefined && {account: {is: {activated}}}),
            ...(keyword !== undefined && {
                OR: [{businessName: {contains: keyword}},
                    {ownerName: {contains: keyword}},
                    {postalAddress: {contains: keyword}},
                    {phoneNumber: {contains: keyword}},
                    {account: {is: {email:{contains: keyword}}}}
                ]})
        };
        const {count, businesses} = await BusinessService.list(where, skip, take, orderBy);
        const results = businesses.map(business => ({
            id: business.id,
            business_name: business.businessName,
            owner_name: business.ownerName,
            email: business.account.email,
            verified: business.verified,
            activated: business.account.activated,
            role: business.account.role,
            phone_number: business.phoneNumber,
            postal_address: business.postalAddress
        }));
        return res.status(200).json({count, results})
    } else {
        if (req.query.activated !== undefined){
            return res.status(400).json({ error: "Invalid params"});
        }

        validSorts = ["business_name", "email"];
        const direction = validOrders.includes(order) ? order : "asc";
        const sort_field = validSorts.includes(sort) ? sort : undefined;
        if (sort_field !== undefined) {
            if (sort_field === "email") {
                orderBy = {account: {email: direction}};
            } else if (sort_field === "business_name") {
                orderBy = {businessName: direction};
            } else {
                orderBy = {[sort_field]: direction};
            }
        }
        const where = {
            account: { is: { activated: true}},
            ...(verified !== undefined && {verified}),
            ...(keyword !== undefined && {
                OR: [{businessName: {contains: keyword}},
                    {postalAddress: {contains: keyword}},
                    {phoneNumber: {contains: keyword}},
                    {account: {is: {email:{contains: keyword}}}}
                ]})
        };
        const {count, businesses} = await BusinessService.list(where, skip, take, orderBy);
        const results = businesses.map(business => ({
            id: business.id,
            business_name: business.businessName,
            email: business.account.email,
            verified: business.verified,
            role: business.account.role,
            phone_number: business.phoneNumber,
            postal_address: business.postalAddress
        }));
        return res.status(200).json({count, results})
    }
}

async function getBusinessController(req, res) {
    const id = Number(req.params["businessId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({error: "Invalid id"});
    }
    const business = await BusinessService.get(id);
    if (business === null) {
        return res.status(404).json({error:"Business not found"});
    }
    let result = {
        id: business.id,
        business_name: business.businessName,
        email: business.account.email,
        role: business.account.role,
        phone_number: business.phoneNumber,
        postal_address: business.postalAddress,
        location: {
            lat: business.lat,
            lon:business.lon
        },
        avatar: business.avatar,
        biography: business.biography,
    }
    if (req.auth && req.auth.role.toLowerCase() === "admin") {
        result.owner_name = business.ownerName;
        result.activated = business.account.activated;
        result.verified = business.verified;
        result.createdAt = business.account.createdAt;
    }
    return res.status(200).json(result);
}

async function verifyBusinessController(req, res) {
    const id = Number(req.params["businessId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({error: "Invalid id"});
    } else if (req.body.verified === undefined || typeof req.body.verified !== "boolean") {
        return res.status(400).json({error:"Invalid payload"});
    }
    const business = await BusinessService.verify(id, req.body.verified);
    if (business === null) {
        return res.status(404).json({error:"Business not found"});
    } else {
        const result = {
        id: business.id,
        business_name: business.businessName,
        owner_name: business.ownerName,
        email: business.account.email,
        activated: business.account.activated,
        verified: business.verified,
        role: business.account.role.toLowerCase(),
        phone_number: business.phoneNumber,
        postal_address: business.postalAddress
    };
    return res.status(200).json(result);
    }
}


async function profileBusinessController(req, res) {
    const business = await BusinessService.profile(req.auth.id);
    return res.status(200).json({
        id: business.id,
        business_name: business.businessName,
        owner_name:business.ownerName,
        email: business.account.email,
        role: "business",
        phone_number: business.phoneNumber,
        postal_address: business.postalAddress,
        location: {
            lon: business.lon,
            lat: business.lat
        },
        avatar: business.avatar,
        biography: business.biography,
        activated: business.account.activated,
        verified: business.verified,
        createdAt: business.account.createdAt
    })
}

async function updateBusinessController(req, res) {
    const business = req.body;
    let data = {}
    if (!updateHelper(data, "business_name", business.business_name, "string") ||
        !updateHelper(data, "owner_name", business.owner_name, "string") ||
        !updateHelper(data, "phone_number", business.phone_number, "string") ||
        !updateHelper(data, "postal_address", business.postal_address, "string") ||
        !updateHelper(data, "avatar", business.avatar, "string", true) ||
        !updateHelper(data, "biography", business.biography, "string")) {
            return res.status(400).json({error:"Invalid payload"});
    }

    if (business.location !== undefined) {
        if (!updateHelper(data, "lat", business.location.lat, "number") ||
            !updateHelper(data, "lon", business.location.lon, "number")) {
                return res.status(400).json({error:"Invalid payload"});
        }
        if ((data.lat !== undefined && Math.abs(data.lat) > 90) ||
            (data.lon !== undefined && Math.abs(data.lon) > 180)) {
                return res.status(400).json({error:"Invalid payload"});
        }
    }
    if (Object.keys(data).length === 0) {
        return res.status(400).json({error: "Invalid payload"})
    }
    const updated = await BusinessService.update(req.auth.id, data);
    data.id = updated.id
    return res.status(200).json(data);
}


async function postJobBusinessController(req, res) {
    const {position_type_id, salary_min, salary_max, start_time, end_time, note} = req.body;
    if (position_type_id === undefined || typeof position_type_id !== "number" ||
        salary_min === undefined || typeof salary_min !== "number" ||
        salary_max === undefined || typeof salary_max !== "number" ||
        start_time === undefined || typeof start_time !== "string" ||
        end_time === undefined || typeof end_time !== "string") {
            return res.status(400).json({error:"Invalid payload"});
    }
    if (note !== undefined && typeof note !== "string") {
        return res.status(400).json({error:"Invalid payload"});
    }
    const now = new Date();
    const start = new Date(start_time);
    const end = new Date(end_time);
    const maxStart = new Date(now.getTime() + SystemService.get("job_start_window") * 1000 * 60 * 60)
    if (salary_min < 0 || salary_min > salary_max) {
        return res.status(400).json({error:"Invalid payload"});
    } else if (start <= now || end <= start || start > maxStart || (start - now) < (SystemService.get("negotiation_window") * 1000)) {
        return res.status(400).json({error:"Invalid payload"});
    }

    const data = {
        positionTypeId: position_type_id,
        businessId: req.auth.id,
        ...(note !== undefined && {note}),
        salary_min,
        salary_max,
        start_time,
        end_time,
    }
    const job = await BusinessService.postJob(data);
    if (job.error === 403) {
        return res.status(403).json({error: "Forbidden until verified"});
    }
    return res.status(201).json({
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
        worker: job.worker,
        note: job.note,
        salary_min: job.salary_min,
        salary_max: job.salary_max,
        start_time: job.start_time,
        end_time: job.end_time,
        updatedAt: job.updatedAt
    });
}


async function listJobBusinessController(req, res) {
    const {start_time, end_time} = req.query;
    
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * take;

    const position_type_id = parseInt(req.query.position_type_id);
    const salary_min = parseInt(req.query.salary_min) || 0;
    const salary_max = parseInt(req.query.salary_max) || 0;

    let status = req.query.status;
    if (status === undefined) {
        status = ["open", "filled"];
    } else if (typeof status === "string") {
        status = [status.toLowerCase()];
    } else if (Array.isArray(status)) {
        status = status.map(s => s.toLowerCase());
    }

    const validStatus = ["open","expired","filled","cancelled","completed"];
    const invalidStatus = status.filter(
        s => !validStatus.includes(s)
    );
    if (invalidStatus.length > 0) {
        return res.status(400).json({error: "Bad request"});
    }
    const statusQuery = [...new Set(status.flatMap(s => [s, s.toUpperCase()]))];

    let startFilter = undefined;
    let endFilter = undefined;
    
    if (start_time !== undefined) {
        const start = new Date(start_time);
        if(Number.isNaN(start.getTime())) {
            return res.status(400).json({error: "Bad request"});
        }
        startFilter = {gte: start};
    }
    if (end_time !== undefined) {
        const end = new Date(end_time);
        if(Number.isNaN(end.getTime())) {
            return res.status(400).json({error: "Bad request"});
        }
        endFilter = {gte: end};
    }

    
    const where = {
        businessId: req.auth.id,
        salary_min: {gte: salary_min},
        salary_max: {gte: salary_max},
        status: {in: statusQuery},
        ...(!Number.isNaN(position_type_id) && {positionTypeId: position_type_id}),
        ...(startFilter !== undefined && {start_time: startFilter}),
        ...(endFilter !== undefined && {end_time: endFilter})
    };
    
    const {count, jobs} = await BusinessService.listJob(where, skip, take);
    const results = jobs.map(job => ({
        id: job.id,
        status: job.status,
        position_type: {
            id: job.positionType.id,
            name: job.positionType.name
        },
        business_id: job.businessId,
        worker: job.worker ? {
            id: job.worker.id,
            first_name: job.worker.firstName,
            last_name: job.worker.lastName
        }: null,
        salary_min: job.salary_min,
        salary_max: job.salary_max,
        start_time: job.start_time,
        end_time: job.end_time,
        updatedAt: job.updatedAt
    }))

    return res.status(200).json({count, results});
    
}

async function updateJobBusinessController(req, res) {
    const id = Number(req.params["jobId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({error: "Invalid id"});
    }

    const job = req.body;
    let data = {};
    if (!updateHelper(data, "salary_min", job.salary_min, "number") ||
        !updateHelper(data, "salary_max", job.salary_max, "number") ||
        !updateHelper(data, "start_time", job.start_time, "string") ||
        !updateHelper(data, "end_time", job.end_time, "string") ||
        !updateHelper(data, "note", job.note, "string")) {
            return res.status(400).json({error:"Invalid payload"});
    }
    if (Object.keys(data).length === 0) {
        return res.status(400).json({error: "Invalid payload"})
    }

    const result = await BusinessService.updateJob(id, req.auth.id, data)
    if (result.error === 404) {
        return res.status(404).json({error: "Job not found"});
    } else if (result.error === 409) {
        return res.status(409).json({error: "Conflict"});
    } else if (result.error === 400) {
        return res.status(400).json({error: "Bad request"})
    }
    data.id = id;
    return res.status(200).json(data)
}


async function deleteJobBusinessController(req, res) {
    const id = Number(req.params["jobId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({error: "Invalid id"});
    }

    const job = await BusinessService.deleteJob(id, req.auth.id);

    if (job.error === 404) {
        return res.status(404).json({error: "Job not found"});
    } else if (job.error === 409) {
        return res.status(409).json({error: "Conflict"});
    }
    return res.status(204).send();
}

async function uploadBusinessAvatarController(req, res) {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const avatarPath = `/uploads/businesses/${req.auth.id}/${req.file.filename}`;
    const result = await BusinessService.update(req.auth.id, {avatar: avatarPath});
    if (result.error) return res.status(500).json({ error: 'Failed to update avatar'})

    return res.status(200).json( { avatar: avatarPath });
}

module.exports = {
    createBusinessController, 
    listBusinessController, 
    getBusinessController, 
    verifyBusinessController,
    profileBusinessController, 
    updateBusinessController, 
    postJobBusinessController, 
    listJobBusinessController, 
    updateJobBusinessController, 
    deleteJobBusinessController,
    uploadBusinessAvatarController
}
