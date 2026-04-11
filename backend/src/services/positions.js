'use strict';
const prisma = require('../prisma');

class PositionService {
    static async list(where, skip, take, orderBy, options) {
        const includeNumQualified = options.includes("num_qualified");
        if (includeNumQualified) {
            return await PositionService.listWithNumQualified(where, skip, take, orderBy);
        }
        const positions = await prisma.positionType.findMany({where, skip, take, orderBy});
        const count = await prisma.positionType.count({where});
        return {count, positions};
    }

    static async create(newPosition) {
        if ((await prisma.positionType.findUnique({where: {name: newPosition.name}})) === null) {
            return await prisma.positionType.create({data: newPosition});
        } else {
            return;
        }
    }

    static async update(id, updatedPosition) {
        try {
            return await prisma.positionType.update({where: {id}, data: updatedPosition});
        }
        catch (err){
            return null;
        }
    }

    static async delete(id) {
        try {
            return await prisma.positionType.delete({where: {id}});
        }
        catch (err){
            if (err.code === "P2025") {
                return null;
            } else if (err.code === "P2003") {
                return undefined;
            }
            throw err;
        }
    }

    static async listWithNumQualified(where, skip, take, orderBy) {
        const numQualifiedDir = orderBy.find(o => o.num_qualified)?.num_qualified ?? "asc";
        const nameDir = orderBy.find(o => o.name)?.name ?? "asc";

        const grouped = await prisma.qualification.groupBy({
            by: ["positionTypeId"],
            where: { status: "approved" },
            _count: { id: true },
            orderBy: { _count: { id: numQualifiedDir } },
        });

        const countMap = new Map(
            grouped.map(({ positionTypeId, _count }) => [positionTypeId, _count.id])
        );

        const allPositions = await prisma.positionType.findMany({
            where,
            select: {
                id: true,
                name: true,
                description: true,
                hidden: true,
            },
        });

        const withCounts = allPositions.map((position) => ({
            ...position,
            num_qualified: countMap.get(position.id) ?? 0,
        }));

        withCounts.sort((a, b) => {
            const qualifiedDiff = a.num_qualified - b.num_qualified;
            const nameDiff = a.name.localeCompare(b.name);

            const qualifiedSorted = numQualifiedDir === "desc" ? -qualifiedDiff : qualifiedDiff;
            const nameSorted = nameDir === "desc" ? -nameDiff : nameDiff;

            return qualifiedSorted || nameSorted;
        });

        const count = withCounts.length;
        const positions = withCounts.slice(skip, skip + take);

        return { count, positions };
    }
}

module.exports = {PositionService};