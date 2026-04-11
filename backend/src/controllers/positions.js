const {PositionService} = require("../services/positions");
const { notValidString, ValidBoolean, isValidPassword, updateHelper} = require("../validators/validators")

async function listPositionController (req, res) {
    const {keyword, name, num_qualified} = req.query;
    
    let page = parseInt(req.query.page) || 1;
    let take = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * take;
    const isAdmin = (req.auth.role === "admin")
    const hidden = isAdmin ? ValidBoolean(req.query.hidden) : undefined;
     const where = {
        ...(!isAdmin && { hidden: false }),
        ...(isAdmin && hidden !== undefined && { hidden }),
        ...(keyword !== undefined && {
            OR: [
                { name: { contains: keyword } },
                { description: { contains: keyword } },
            ],
        }),
    };
    const validOrders = ["asc", "desc"];
    const nameDirection = validOrders.includes(name) ? name : "asc";
    
    let orderBy;
    const options = [];

    if (isAdmin) {
        if (num_qualified !== undefined) {
            const qualifiedDirection = validOrders.includes(num_qualified) ? num_qualified : "asc";
            orderBy = [{num_qualified: qualifiedDirection}, {name: nameDirection}];
        } else {
            orderBy = [{name: nameDirection}]
        }
        options.push("num_qualified")
    } else {
        orderBy = [{name: nameDirection}]
    }


        const {count, positions} = await PositionService.list(where, skip, take, orderBy, options);
        const results = positions.map(position => ({
            id: position.id,
            name: position.name,
            description: position.description,
            ...(isAdmin && {hidden: position.hidden,
                num_qualified: position.num_qualified
        })}));
        return res.status(200).json({count, results});
} 



async function createPositionController(req, res) {
    const position = req.body;
    if (notValidString(position.name) ||
        notValidString(position.description)) {
            return res.status(400).json({error:"Invalid payload"});
    } else {
        const data = {
            name: position.name,
            description: position.description,
            ...(position.hidden !== undefined && { hidden: position.hidden })
        }
        const newPosition = await PositionService.create(data);
        if (newPosition === undefined) {
            return res.status(409).json({error:"Position with that name already exists"});
        }
        return res.status(201).json({
            id: newPosition.id,
            name: newPosition.name,
            description: newPosition.description,
            hidden: newPosition.hidden,
            num_qualified: 0
        });
    }
}


async function updatePositionController(req, res) {
    const id = Number(req.params["positionTypeId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({ error: "Invalid id" });
    }
    const position = req.body;
    let data = {}
    if (!updateHelper(data, "name", position.name, "string") ||
        !updateHelper(data, "description", position.description, "string") ||
        !updateHelper(data, "hidden", position.hidden, "boolean")) {
        return res.status(400).json({error:"Invalid payload"});
    } 
    if (Object.keys(data).length === 0) {
        return res.status(400).json({error: "Invalid payload"})
    }

    const updated = await PositionService.update(id, data);
    if (updated === null) {
        return res.status(404).json({error:"Position not found"});
    } else {
        data.id = id;
        return res.status(200).json(data);
    }
}

async function deletePositionController(req, res) {
    const id = Number(req.params["positionTypeId"]);
    if (Number.isNaN(id)) {
        return res.status(400).json({ error: "Invalid id" });
    }
    const deleted = await PositionService.delete(id);
    if (deleted === null) {
        return res.status(404).json({error:"Position not found"});
    } else if (deleted === undefined) {
        return res.status(409).json({error: "Conflict: This position has some qualified users"});
    } else {
        return res.status(204).send();
    }
}


module.exports = {listPositionController, createPositionController, updatePositionController, deletePositionController}