-- CreateTable
CREATE TABLE "content"."Legislator" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "party" TEXT NOT NULL,
    "chamber" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "district" INTEGER,
    "phone" TEXT,
    "contactFormUrl" TEXT,
    "websiteUrl" TEXT,
    "office" TEXT,
    "termEndsAt" DATE NOT NULL,

    CONSTRAINT "Legislator_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."CountyDistrict" (
    "countyFips" TEXT NOT NULL,
    "district" INTEGER NOT NULL,
    "state" TEXT NOT NULL,
    "countyName" TEXT NOT NULL,

    CONSTRAINT "CountyDistrict_pkey" PRIMARY KEY ("countyFips","district")
);

-- CreateTable
CREATE TABLE "content"."DataSource" (
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "detail" TEXT,
    "retrievedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataSource_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "Legislator_state_chamber_idx" ON "content"."Legislator"("state", "chamber");

-- CreateIndex
CREATE INDEX "CountyDistrict_state_idx" ON "content"."CountyDistrict"("state");

-- Public reference data about public offices: readable by the website, writable only by the owner.
GRANT SELECT ON content."Legislator", content."CountyDistrict", content."DataSource" TO hf_public;
