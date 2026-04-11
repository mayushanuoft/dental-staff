const {UserService} = require("../services/users");
const { notValidString, ValidBoolean, isValidPassword, isValidEmail, isValidDate} = require("../validators/validators")
const { uploadUserAvatar, uploadUserResume } = require("../middleware/uploads")

const bcrypt = require('bcrypt')
const { v4: uuidv4 } = require('uuid')

async function createUserController(req, res) {
    const user = req.body;
    if (notValidString(user.first_name) ||
        notValidString(user.last_name) ||
        notValidString(user.email) ||
        notValidString(user.password)) {
            return res.status(400).json({error:"Invalid payload"});
    } 

    if (!isValidEmail(user.email)) return res.status(400).json({error:"Invalid email"}); 

    if (user.phone_number !== undefined &&
        typeof user.phone_number !== "string") {
            return res.status(400).json({error:"Invalid payload"});
    }
    if (user.postal_address !== undefined &&
        typeof user.postal_address !== "string") {
            return res.status(400).json({error:"Invalid payload"});
    }
    if (user.birthday !== undefined && !isValidDate(user.birthday)) {
            return res.status(400).json({error:"Invalid payload"});
    }
    const hashedPass = await bcrypt.hash(user.password, 10);
    const currTime = new Date(Date.now());
    const data = {
        email: user.email,
        password: hashedPass,
        role: "regular",
        createdAt: currTime,
        regularUser: {
        create: {
            firstName: user.first_name,
            lastName: user.last_name,

            ...(user.phone_number !== undefined && { phoneNumber: user.phone_number }),
            ...(user.postal_address !== undefined && { postalAddress: user.postal_address }),
            ...(user.birthday !== undefined && { birthday: user.birthday })
        }},
        resetToken: {
            create: {
                token: uuidv4(),
                createdAt: currTime,
                expiresAt: new Date(currTime.getTime() + 7 * 24 * 60 * 60 * 1000)
            }
        }
    }
    const newUser = await UserService.create({data, include: {regularUser: true, resetToken: true}});
    if (newUser === undefined) {
        return res.status(409).json({error:"Account with that email already exists"});
    }
    return res.status(201).json({
        id: newUser.id,
        first_name: newUser.regularUser.firstName,
        last_name: newUser.regularUser.lastName,
        email: newUser.email,
        activated: newUser.activated,
        role: newUser.role,
        phone_number: newUser.regularUser.phoneNumber,
        postal_address: newUser.regularUser.postalAddress,
        birthday: newUser.regularUser.birthday,
        createdAt: newUser.createdAt,
        resetToken: newUser.resetToken.at(-1).token,
        expiresAt: newUser.resetToken.at(-1).expiresAt
    });
}

async function listUserController(req, res) {
    const {keyword} = req.query;
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * take;
    const activated = ValidBoolean(req.query.activated);
    const suspended = ValidBoolean(req.query.suspended);
    if (activated === null || suspended === null) {
        return res.status(400).json({error:"Invalid payload"});
    }
    const where = {
        ...(suspended !== undefined && {suspended}),
        ...(activated !== undefined && {account: {activated}}),
        ...(keyword !== undefined && {
            OR: [{firstName: {contains: keyword}},
                {lastName: {contains: keyword}},
                {postalAddress: {contains: keyword}},
                {phoneNumber: {contains: keyword}},
                {account: {email:{contains: keyword}}}
            ]})
    };
    const {count, users} = await UserService.list(where, skip, take);
    const results = users.map(user => ({
        id: user.id,
        first_name: user.firstName,
        last_name: user.lastName,
        email: user.account.email,
        activated: user.account.activated,
        suspended: user.suspended,
        role: user.account.role.toLowerCase(),
        phone_number: user.phoneNumber,
        postal_address: user.postalAddress
    }));
    return res.status(200).json({count, results})
}


async function getAdminUserController(req, res) {
    const id = Number(req.params["userId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({ error: "Invalid id" });
    }
    const account = await UserService.getUser(id);
    if (!account || !account.regularUser) {
        return res.status(404).json({ error: "User not found" });
    }
    return res.status(200).json({
        id: account.id,
        first_name: account.regularUser.firstName,
        last_name: account.regularUser.lastName,
        email: account.email,
        activated: account.activated,
        suspended: account.regularUser.suspended,
        available: account.regularUser.available,
        role: account.role,
        phone_number: account.regularUser.phoneNumber,
        postal_address: account.regularUser.postalAddress,
        birthday: account.regularUser.birthday,
        createdAt: account.createdAt,
        avatar: account.regularUser.avatar,
        resume: account.regularUser.resume,
        biography: account.regularUser.biography
    });
}

async function suspendUserController(req, res) {
    const id = Number(req.params["userId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({ error: "Invalid id" });
    }
    if (req.body.suspended === undefined || typeof req.body.suspended !== "boolean") {
        return res.status(400).json({error:"Invalid payload"});
    }
    const user = await UserService.suspend(id, req.body.suspended);
    if (user === null) {
        return res.status(404).json({error:"User not found"});
    } else {
        const result = {
            id: user.id,
            first_name: user.firstName,
            last_name: user.lastName,
            email: user.account.email,
            activated: user.account.activated,
            suspended: user.suspended,
            role: user.account.role,
            phone_number: user.phoneNumber,
            postal_address: user.postalAddress
        };
        return res.status(200).json(result);
    }
}

async function updateController(req, res) {
    const id = req.auth.id;
    const { first_name, last_name, phone_number, postal_address, birthday, avatar, biography } = req.body;
    
    const data = {};
    if (!notValidString(first_name)) data.firstName = first_name;
    if (!notValidString(last_name)) data.lastName = last_name;
    if (phone_number !== undefined) data.phoneNumber = phone_number;
    if (postal_address !== undefined) data.postalAddress = postal_address;
    if (birthday !== undefined) data.birthday = birthday;
    if (avatar !== undefined) data.avatar = avatar;
    if (!notValidString(biography)) data.biography = biography;

    
    const account = await UserService.update(id, data)
    
    const response  = {}
    response.id = account.id;

    const fields = {
        first_name: 'firstName', last_name: 'lastName', phone_number: 'phoneNumber',
        postal_address: 'postalAddress', birthday: 'birthday', avatar: 'avatar', biography: 'biography'
    };

    for (const [api, db] of Object.entries(fields)){
        if (req.body[api] !== undefined) response[api] = account[db];
    }
    return res.status(200).json(response);
}

async function setAvailabilityController(req, res) {
    const { available } = req.body;
    if (available === undefined || typeof available !== "boolean") return res.status(400).json({ error: 'Missing availability'});

    const result = await UserService.setAvailability(req.auth.id, available);
    if (result.error === 'suspended') return res.status(400).json({ error: 'Account is suspended' });
    if (result.error === 'no_qualifications') return res.status(400).json({ error: 'No approved qualifications' });

    return res.status(200).json({ available: result.available });    
}

async function getUserController(req, res){
    const account = await UserService.getUser(req.auth.id);
    return res.status(200).json({
        id: account.id,
        first_name: account.regularUser.firstName,
        last_name: account.regularUser.lastName,
        email: account.email,
        activated: account.activated,
        suspended: account.regularUser.suspended,
        available: account.regularUser.available,
        role: account.role,
        phone_number: account.regularUser.phoneNumber,
        postal_address: account.regularUser.postalAddress,
        birthday: account.regularUser.birthday,
        createdAt: account.createdAt,
        avatar: account.regularUser.avatar,
        resume: account.regularUser.resume,
        biography: account.regularUser.biography
    });
}


async function invitationsUserController(req, res) {
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * take;

    const where = {
        candidateId: req.auth.id,
        businessInterested: true,
        OR: [
            {candidateInterested: false},
            {candidateInterested: null}
        ]
    }

    const {count, jobs} = await UserService.invites(where, skip, take);
    const results = jobs.map(job => ({
        id: job.job.id,
        status: job.job.status,
        position_type: {
            id: job.job.positionType.id,
            name: job.job.positionType.name
        },
        business: {
            id: job.job.business.id,
            business_name: job.job.business.businessName
        },
        salary_min: job.job.salary_min,
        salary_max: job.job.salary_max,
        start_time: job.job.start_time,
        end_time: job.job.end_time,
        updatedAt: job.job.updatedAt
    }));

    return res.status(200).json({count, results});
}


async function interestsUserController(req, res) {
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * take;

    const where = {
        candidateId: req.auth.id,
        candidateInterested: true
    }

    const {count, jobs} = await UserService.interests(where, skip, take);
    const results = jobs.map(job => ({
        interest_id: job.id,
        mutual: !!job.businessInterested,
        job: {
            id: job.job.id,
            status: job.job.status,
            position_type: {
                id: job.job.positionType.id,
                name: job.job.positionType.name
            },
            business: {
                id: job.job.business.id,
                business_name: job.job.business.businessName
            },
            salary_min: job.job.salary_min,
            salary_max: job.job.salary_max,
            start_time: job.job.start_time,
            end_time: job.job.end_time,
            updatedAt: job.job.updatedAt
        }
    }));

    return res.status(200).json({count, results});
}

async function myJobsUserController(req, res) {
    const now = new Date();
    const jobs = await UserService.myJobs(req.auth.id);

    const mapJob = (job) => ({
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
    });

    const current = [];
    const past = [];

    for (const job of jobs) {
        if (job.status === 'filled' && job.end_time > now) {
            current.push(mapJob(job));
        } else {
            past.push(mapJob(job));
        }
    }

    past.sort((a, b) => new Date(b.end_time) - new Date(a.end_time));

    return res.status(200).json({
        current_count: current.length,
        past_count: past.length,
        current,
        past
    });
}

// --- CONSIDER UNIQUE FILE IDENTIFICATION METHOD TO PREVENT DUPLICATE NAMES --
async function uploadUserAvatarController(req, res) {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const avatarPath = `/uploads/users/${req.auth.id}/${req.file.filename}`;
    const result = await UserService.update(req.auth.id, {avatar: avatarPath});
    if (result.error) return res.status(500).json({ error: 'Failed to update avatar'})

    return res.status(200).json( { avatar: avatarPath });
}

async function uploadUserResumeController(req, res) {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const resumePath = `/uploads/users/${req.auth.id}/${req.file.filename}`;
    const result = await UserService.update(req.auth.id, {resume: resumePath});
    if (result.error) return res.status(500).json({ error: 'Failed to update resume'})
    return res.status(200).json( { resume: resumePath });
}

module.exports = {
    createUserController,
    listUserController,
    suspendUserController,
    updateController,
    setAvailabilityController,
    getUserController,
    getAdminUserController,
    invitationsUserController,
    interestsUserController,
    myJobsUserController,
    uploadUserAvatarController,
    uploadUserResumeController
};
