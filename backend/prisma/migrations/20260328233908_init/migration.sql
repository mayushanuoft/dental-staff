/*
  Warnings:

  - You are about to drop the column `first_name` on the `RegularUser` table. All the data in the column will be lost.
  - You are about to drop the column `last_name` on the `RegularUser` table. All the data in the column will be lost.
  - You are about to drop the column `phone_number` on the `RegularUser` table. All the data in the column will be lost.
  - You are about to drop the column `postal_address` on the `RegularUser` table. All the data in the column will be lost.
  - Added the required column `firstName` to the `RegularUser` table without a default value. This is not possible if the table is not empty.
  - Added the required column `lastName` to the `RegularUser` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Negotiation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "interestId" INTEGER NOT NULL,
    "jobId" INTEGER NOT NULL,
    "candidateId" INTEGER NOT NULL,
    "businessId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "candidateDecision" TEXT,
    "businessDecision" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    CONSTRAINT "Negotiation_interestId_fkey" FOREIGN KEY ("interestId") REFERENCES "Interest" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Negotiation_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Negotiation_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "RegularUser" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Negotiation_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Negotiation" ("businessDecision", "businessId", "candidateDecision", "candidateId", "createdAt", "expiresAt", "id", "interestId", "jobId", "status", "updatedAt") SELECT "businessDecision", "businessId", "candidateDecision", "candidateId", "createdAt", "expiresAt", "id", "interestId", "jobId", "status", "updatedAt" FROM "Negotiation";
DROP TABLE "Negotiation";
ALTER TABLE "new_Negotiation" RENAME TO "Negotiation";
CREATE TABLE "new_RegularUser" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL DEFAULT '',
    "postalAddress" TEXT NOT NULL DEFAULT '',
    "birthday" TEXT NOT NULL DEFAULT '1970-01-01',
    "avatar" TEXT,
    "resume" TEXT,
    "biography" TEXT DEFAULT '',
    "suspended" BOOLEAN NOT NULL DEFAULT false,
    "available" BOOLEAN NOT NULL DEFAULT false,
    "lastActive" DATETIME,
    CONSTRAINT "RegularUser_id_fkey" FOREIGN KEY ("id") REFERENCES "Account" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_RegularUser" ("available", "avatar", "biography", "birthday", "id", "lastActive", "resume", "suspended") SELECT "available", "avatar", "biography", "birthday", "id", "lastActive", "resume", "suspended" FROM "RegularUser";
DROP TABLE "RegularUser";
ALTER TABLE "new_RegularUser" RENAME TO "RegularUser";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
