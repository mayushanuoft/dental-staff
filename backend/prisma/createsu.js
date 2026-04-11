/*
 * Complete this script so that it is able to add a superuser to the database
 * Usage example: 
 *   node prisma/createsu.js clive123 clive.su@mail.utoronto.ca SuperUser123!
 */
'use strict';

const {PrismaClient} = require("@prisma/client");
const bcrypt = require("bcrypt")
const prisma = new PrismaClient();


async function main() {
    const args = process.argv.slice(2);

    if (args.length !== 3) {
        console.log("Usage: node prisma/createsu.js <utorid> <email> <password>");
        process.exit(1);
    }

    const [utorid, email, password] = args;

    const existing = await prisma.account.findUnique({where: {email}});
    if (existing) {
        console.error("Error: Email already exists");
        process.exit(1);
    }

    const hashedPass = await bcrypt.hash(password, 10);

    const account = await prisma.account.create({
        data: {
            email,
            password: hashedPass,
            role: "admin",
            activated: true,
            admin : {
                create: {}
            }    
        }
    });
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });