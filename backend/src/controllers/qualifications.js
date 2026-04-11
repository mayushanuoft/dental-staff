const { interest } = require("../prisma");
const {QualificationService} = require("../services/qualifications");

async function listQualificationController(req, res) {
    const {keyword, status} = req.query;
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * take;
    const allowedStatuses = ["created", "submitted", "revised", "approved", "rejected"];
    const normalizedStatus = typeof status === "string" ? status.toLowerCase() : undefined;

    if (normalizedStatus !== undefined && !allowedStatuses.includes(normalizedStatus)) {
        return res.status(400).json({error: "Invalid status filter"});
    }

    const where = {
        ...(keyword !== undefined && {
            user: {
                OR: [{firstName: {contains: keyword}},
                    {lastName: {contains: keyword}},
                    {phoneNumber: {contains: keyword}},
                    {account: {email: {contains: keyword}}}]    
            }
        }),
        ...(normalizedStatus !== undefined
            ? {status: normalizedStatus}
            : {
                OR: [
                    {status: "submitted"},
                    {status: "revised"}
                ]
            })
    };
    const {count, qualifications} = await QualificationService.list(where, skip, take);
    const results = qualifications.map(qualification => ({
        id: qualification.id,
        status: qualification.status,
        user: {id: qualification.user.id,
            first_name: qualification.user.firstName,
            last_name: qualification.user.lastName},
        position_type: {id: qualification.positionType.id,
            name: qualification.positionType.name},
        updatedAt: qualification.updatedAt
    }));
    return res.status(200).json({count, results});
}

async function listMyQualificationsController(req, res) {
    const { count, qualifications } = await QualificationService.list({ userId: req.auth.id }, 0, 1000);

    const results = qualifications.map(qualification => ({
        id: qualification.id,
        status: qualification.status,
        document: qualification.document,
        note: qualification.note,
        user: {
            id: qualification.user.id,
            first_name: qualification.user.firstName,
            last_name: qualification.user.lastName
        },
        position_type: {
            id: qualification.positionType.id,
            name: qualification.positionType.name,
            description: qualification.positionType.description
        },
        updatedAt: qualification.updatedAt
    }));

    return res.status(200).json(results);
}

async function updateQualificationController(req, res) {
    const id = Number(req.params["qualificationId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({ error: "Invalid id" });
    }
    const {status, note} = req.body;
    if (status !== undefined && typeof status !== "string") {
        return res.status(400).json({error:"Invalid payload"});
    }
    if (note !== undefined && typeof note !== "string") {
        return res.status(400).json({error:"Invalid payload"});
    }

    //ownership check
    const existing = await QualificationService.get(id, req.auth.id, req.auth.role);
    if (existing === null) return res.status(404).json({ error: "Qualification not found" });
    if (req.auth.role.toLowerCase() === "regular" && existing.userId !== req.auth.id) {
        return res.status(403).json({error: "Forbidden"})
    }

    const qualification = await QualificationService.update(id, status, req.auth.role.toLowerCase(), note);
    if (qualification === null) {
        return res.status(404).json({error: "Qualification not found"});
    } else if (qualification === undefined) {
        return res.status(403).json({error: "Forbidden state change by current user role"});
    }
    return res.status(200).json({
        id: qualification.id,
        status: qualification.status,
        document: qualification.document,
        note: qualification.note,
        user: {
            id: qualification.user.id,
            first_name: qualification.user.firstName,
            last_name: qualification.user.lastName
        },
        position_type: {
            id: qualification.positionType.id,
            name: qualification.positionType.name
        },
        updatedAt: qualification.updatedAt
    });
}

async function createQualificationController(req, res) {
    const {position_type_id, note} = req.body;
    if (position_type_id === undefined || typeof position_type_id !== "number") {
        return res.status(400).json({error:"Invalid payload"});
    } else if (note !== undefined && typeof note !== "string") {
        return res.status(400).json({error:"Invalid payload"});
    }
    const qualification = await QualificationService.create(req.auth.id, position_type_id, note);
    if (qualification === null) {
        return res.status(404).json({error: "Position not found"});
    } else if (qualification === undefined) {
        return res.status(409).json({error: "Qualification exists already"})
    }
    return res.status(201).json({
        id: qualification.id,
        status: qualification.status,
        note: qualification.note,
        user: {
            id: qualification.user.id,
            first_name: qualification.user.firstName,
            last_name: qualification.user.lastName
        },
        position_type: {
            id: qualification.positionType.id,
            name: qualification.positionType.name
        },
        updatedAt: qualification.updatedAt
    })
}

async function getQualificationController(req, res) {
    const id = Number(req.params["qualificationId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({error: "Invalid id"});
    }
    const qualification = await QualificationService.get(id, req.auth.id, req.auth.role);
    if (qualification === null) {
        return res.status(404).json({error: "Qualification not found"});
    } else if (req.auth.role === "regular" && req.auth.id !== qualification.userId) {
        return res.status(404).json({error: "Qualification not found"});
    } else if (qualification === undefined) {
        return res.status(403).json({error: "Forbidden"})
    } else if (req.auth.role === "business" && qualification.status !== "approved") {
        return res.status(403).json({error: "Forbidden: Businesses can't view unapproved qualifications"});
    }

    //Business authorization checks
    if (req.auth.role.toLowerCase() === "business"){
        const interest = await QualificationService.getInterest(
            req.auth.id,
            qualification.userId,
            qualification.positionTypeId
        );

        if (!interest) return res.status(403).json({ error: "No active interest"});
        if (!interest.candidateInterested || !interest.businessInterested) {
            return res.status(403).json({ error: "Interest not mutual"});
        }
        if (interest.job.positionTypeId !== qualification.positionTypeId) {
            return res.status(403).json({ error: "Different position type"});
        }
    }

    let user =  {
            id: qualification.user.id,
            first_name: qualification.user.firstName,
            last_name: qualification.user.lastName,
            role: qualification.user.role,
            avatar: qualification.user.avatar,
            resume: qualification.user.resume,
            biography: qualification.user.biography
        };
    const data = {
        id: qualification.id,
        document: qualification.document,
        note: qualification.note,
        position_type: {
            id: qualification.positionType.id,
            name: qualification.positionType.name,
            description: qualification.positionType.description
        },
        updatedAt: qualification.updatedAt,
    }
    if (req.auth.role !== "business") {
        user.email = qualification.user.email;
        user.phone_number = qualification.user.phoneNumber;
        user.postal_address = qualification.user.postalAddress;
        user.birthday = qualification.user.birthday;
        user.activated = qualification.user.activated;
        user.suspended = qualification.user.suspended;
        user.createdAt = qualification.user.createdAt;
        data.status = qualification.status
    }
    data.user = user;

    return res.status(200).json(data)
}

async function uploadQualificationDocController(req, res){
    if (!req.file) return res.status(400).json({ error: 'No file uploaded'});

    const qualId = Number(req.params.qualificationId);
    const docPath = `/${req.file.path.replace(/\\/g, '/')}`;
    const result = await QualificationService.updateDocument(qualId, req.auth.id, docPath);

    if (result.error === 'not_found') return res.status(404).json({ error: 'Qualification not found' });
    if (result.error === 'cannot_access') return res.status(403).json({ error: 'Not your qualification' });

    return res.status(200).json({ document: result.docPath });
}

module.exports = {
    listQualificationController, 
    updateQualificationController, 
    createQualificationController,
    getQualificationController,
    uploadQualificationDocController,
    listMyQualificationsController
}
