/*
 * If you need to initialize your database with some data, you may write a script
 * to do so here.
 */
'use strict';

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  // Clear existing data in dependency order (children before parents)
  await prisma.negotiation.deleteMany();
  await prisma.interest.deleteMany();
  await prisma.job.deleteMany();
  await prisma.qualification.deleteMany();
  await prisma.resetToken.deleteMany();
  await prisma.admin.deleteMany();
  await prisma.regularUser.deleteMany();
  await prisma.business.deleteMany();
  await prisma.account.deleteMany();
  await prisma.positionType.deleteMany();
  console.log("Cleared existing data.");

  const hashedPassword = await bcrypt.hash("password123", 10);

  // Create position types
  const positionTypes = [
    { name: "Dentist", description: "Provides dental care and treatments", hidden: false },
    { name: "Dental Hygienist", description: "Cleans teeth and educates patients on oral health", hidden: false },
    { name: "Dental Assistant", description: "Assists dentists during procedures", hidden: false },
    { name: "Orthodontist", description: "Specializes in teeth alignment and braces", hidden: false },
    { name: "Oral Surgeon", description: "Performs surgical procedures on the mouth", hidden: true },
    { name: "Pediatric Dentist", description: "Provides dental care for children", hidden: false },
    { name: "Endodontist", description: "Specializes in root canal treatments", hidden: true },
    { name: "Periodontist", description: "Treats gum diseases and implants", hidden: false },
    { name: "Prosthodontist", description: "Creates dental prosthetics like dentures", hidden: true },
    { name: "Dental Receptionist", description: "Manages appointments and front desk", hidden: false },
  ];

  for (const pt of positionTypes) {
    await prisma.positionType.create({
      data: {
        name: pt.name,
        description: pt.description,
        hidden: pt.hidden,
      }
    });
    console.log(`Created position type: ${pt.name}`);
  }

  // Create regular users
  for (let i = 1; i <= 20; i++) {
    const email = `regular${i}@csc309.utoronto.ca`;
    const account = await prisma.account.create({
      data: {
        email,
        password: hashedPassword,
        role: "regular",
        activated: true,
        regularUser: {
          create: {
            firstName: `Regular${i}`,
            lastName: `User${i}`,
            phoneNumber: `123-456-789${i}`,
            postalAddress: `Address ${i}`,
            birthday: "1990-01-01",
            biography: `Biography for regular user ${i}`,
          }
        }
      }
    });
    console.log(`Created regular user: ${email}`);
  }

  // Create businesses
  for (let i = 1; i <= 10; i++) {
    const email = `business${i}@csc309.utoronto.ca`;
    const account = await prisma.account.create({
      data: {
        email,
        password: hashedPassword,
        role: "business",
        activated: true,
        business: {
          create: {
            businessName: `Business ${i}`,
            ownerName: `Owner ${i}`,
            phoneNumber: `987-654-321${i}`,
            postalAddress: `Business Address ${i}`,
            lon: -79.3832 + i * 0.01, // Toronto area
            lat: 43.6532 + i * 0.01,
            biography: `Biography for business ${i}`,
            verified: true,
          }
        }
      }
    });
    console.log(`Created business: ${email}`);
  }

  // Create sample jobs
  const businesses = await prisma.business.findMany();
  const fetchedPositionTypes = await prisma.positionType.findMany();

  for (let i = 0; i < 30; i++) {
    const business = businesses[i % businesses.length];
    const positionType = fetchedPositionTypes[i % fetchedPositionTypes.length];
    const startDate = new Date(Date.now() + (i + 1) * 24 * 60 * 60 * 1000); // Future dates
    const endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000); // 1 week later

    await prisma.job.create({
      data: {
        businessId: business.id,
        positionTypeId: positionType.id,
        status: "open",
        salary_min: 20 + (i % 5) * 5, // Varying salaries
        salary_max: 30 + (i % 5) * 5,
        start_time: startDate,
        end_time: endDate,
        note: `Sample job ${i + 1} for ${positionType.name} at ${business.businessName}`,
      }
    });
    console.log(`Created job ${i + 1}: ${positionType.name} at ${business.businessName}`);
  }

  // Create sample qualifications with mixed statuses
  const users = await prisma.regularUser.findMany();
  const allPositionTypes = await prisma.positionType.findMany();
  const statuses = ["created", "submitted", "approved", "rejected", "revised"];

  for (let i = 0; i < 20; i++) {
    const user = users[i % users.length];
    const positionType = allPositionTypes[i % allPositionTypes.length];
    const status = statuses[i % statuses.length];

    try {
      await prisma.qualification.create({
        data: {
          userId: user.id,
          positionTypeId: positionType.id,
          status: status,
          note: `Qualification request ${i + 1} for ${positionType.name}`,
          document: null,
        }
      });
      console.log(`Created qualification ${i + 1}: ${user.firstName} ${user.lastName} for ${positionType.name} - ${status}`);
    } catch (e) {
      // Skip if unique constraint fails (same user-positionType combo)
      console.log(`Skipped qualification ${i + 1} due to constraint`);
    }
  }

  // Create one user qualified for every position type
  const specialUser = users[0]; // Use the first user
  for (const positionType of allPositionTypes) {
    try {
      await prisma.qualification.create({
        data: {
          userId: specialUser.id,
          positionTypeId: positionType.id,
          status: "approved",
          note: `Approved qualification for ${positionType.name}`,
          document: null,
        }
      });
      console.log(`Created approved qualification for ${specialUser.firstName} ${specialUser.lastName} - ${positionType.name}`);
    } catch (e) {
      // Skip if unique constraint fails
      console.log(`Skipped qualification for ${positionType.name} due to constraint`);
    }
  }

  // Create interests and invitations to demonstrate workflows
  const jobs = await prisma.job.findMany();
  const businessAccounts = await prisma.business.findMany();

  let interestCount = 0;

  for (let i = 0; i < jobs.length && interestCount < 25; i++) {
    const job = jobs[i];
    const business = businessAccounts[i % businessAccounts.length];

    // Find users with approved qualifications for this job's position type
    const qualifiedUsers = await prisma.qualification.findMany({
      where: {
        positionTypeId: job.positionTypeId,
        status: "approved",
      },
      include: {
        user: true,
      }
    });

    if (qualifiedUsers.length === 0) {
      console.log(`No qualified users for job ${job.id} (position type ${job.positionTypeId})`);
      continue;
    }

    // Create interests for qualified users
    const candidate = qualifiedUsers[i % qualifiedUsers.length].user;

    try {
      // Create interest
      const interest = await prisma.interest.create({
        data: {
          jobId: job.id,
          candidateId: candidate.id,
          businessId: business.id,
          candidateInterested: i % 3 !== 0, // Most candidates interested
          businessInterested: i % 2 === 0, // Half of businesses interested
        }
      });
      interestCount++;
      console.log(`Created interest ${interestCount}: ${candidate.firstName} (qualified) for job ${job.id}`);
    } catch (e) {
      // Skip if unique constraint fails
      console.log(`Skipped interest for job ${job.id} due to constraint`);
    }
  }

  // Create filled jobs starting now with qualified workers
  // Query approved qualifications so each worker is guaranteed to match the position type
  const approvedQuals = await prisma.qualification.findMany({
    where: { status: "approved" },
    include: { user: true, positionType: true },
    orderBy: { userId: "asc" },
  });

  // Pick one approved qual per unique user (avoid assigning the same worker twice)
  const workerQuals = [];
  const seenWorkers = new Set();
  for (const qual of approvedQuals) {
    if (!seenWorkers.has(qual.userId)) {
      seenWorkers.add(qual.userId);
      workerQuals.push(qual);
      if (workerQuals.length >= 5) break;
    }
  }

  for (let i = 0; i < workerQuals.length; i++) {
    const qual = workerQuals[i];
    const now = new Date();
    const endDate = new Date(now.getTime() + 8 * 60 * 60 * 1000); // 8-hour shift
    const business = businesses[i % businesses.length];

    await prisma.job.create({
      data: {
        businessId: business.id,
        positionTypeId: qual.positionTypeId,
        status: "filled",
        workerId: qual.userId,
        salary_min: 25 + i * 5,
        salary_max: 40 + i * 5,
        start_time: now,
        end_time: endDate,
        note: `Currently in progress: ${qual.positionType.name} at ${business.businessName}`,
      },
    });

    // Mark worker as unavailable since they are currently on a job
    await prisma.regularUser.update({
      where: { id: qual.userId },
      data: { available: false },
    });

    console.log(`Created filled job: ${qual.positionType.name} — worker: ${qual.user.firstName} ${qual.user.lastName} at ${business.businessName}`);
  }

  // Create past completed jobs for every user that has at least one approved qualification
  // Group approved quals by user so each user gets one past job per unique approved position type they hold
  const qualsByUser = new Map();
  for (const qual of approvedQuals) {
    if (!qualsByUser.has(qual.userId)) qualsByUser.set(qual.userId, []);
    qualsByUser.get(qual.userId).push(qual);
  }

  let pastJobIndex = 0;
  for (const [userId, quals] of qualsByUser) {
    for (const qual of quals) {
      // Stagger end times: most recent job ended 1 day ago, older ones further back
      const daysAgo = 1 + pastJobIndex * 2;
      const endDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
      const startDate = new Date(endDate.getTime() - 8 * 60 * 60 * 1000); // 8-hour shift
      const business = businesses[pastJobIndex % businesses.length];

      await prisma.job.create({
        data: {
          businessId: business.id,
          positionTypeId: qual.positionTypeId,
          status: "completed",
          workerId: userId,
          salary_min: 20 + (pastJobIndex % 6) * 5,
          salary_max: 35 + (pastJobIndex % 6) * 5,
          start_time: startDate,
          end_time: endDate,
          note: `Past completed job: ${qual.positionType.name} at ${business.businessName}`,
        },
      });

      console.log(`Created past job: ${qual.positionType.name} — worker: ${qual.user.firstName} ${qual.user.lastName}, ended ${daysAgo}d ago`);
      pastJobIndex++;
    }
  }

  // Create past cancelled jobs (no worker assigned)
  for (let i = 0; i < 8; i++) {
    const daysAgo = 2 + i * 3;
    const endDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    const startDate = new Date(endDate.getTime() - 8 * 60 * 60 * 1000);
    const business = businesses[i % businesses.length];
    const positionType = fetchedPositionTypes[i % fetchedPositionTypes.length];

    await prisma.job.create({
      data: {
        businessId: business.id,
        positionTypeId: positionType.id,
        status: "expired",
        salary_min: 20 + (i % 4) * 5,
        salary_max: 35 + (i % 4) * 5,
        start_time: startDate,
        end_time: endDate,
        note: `Past expired job: ${positionType.name} at ${business.businessName}`,
      },
    });

    console.log(`Created past expired job: ${positionType.name} at ${business.businessName}, ended ${daysAgo}d ago`);
  }

  // Create administrators
  for (let i = 1; i <= 1; i++) {
    const email = `admin${i}@csc309.utoronto.ca`;
    const account = await prisma.account.create({
      data: {
        email,
        password: hashedPassword,
        role: "admin",
        activated: true,
        admin: {
          create: {}
        }
      }
    });
    console.log(`Created admin: ${email}`);
  }

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
