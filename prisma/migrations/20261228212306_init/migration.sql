-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "content";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "internal";

-- CreateEnum
CREATE TYPE "content"."PublicationStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "content"."Classification" AS ENUM ('VERIFIED_CRUELTY_FREE', 'CLAIMS_CRUELTY_FREE', 'UNVERIFIED', 'REGULATORY_EXCEPTIONS', 'CONFIRMED_TESTING', 'UNDER_INVESTIGATION');

-- CreateEnum
CREATE TYPE "content"."ProductCategory" AS ENUM ('SKINCARE', 'COSMETICS', 'HAIRCARE', 'PERSONAL_HYGIENE', 'HOUSEHOLD_CLEANING', 'FASHION', 'OTHER');

-- CreateEnum
CREATE TYPE "content"."VeganStatus" AS ENUM ('FULLY_VEGAN', 'SOME_VEGAN', 'NOT_VEGAN', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "content"."TestingDimension" AS ENUM ('FINISHED_PRODUCT', 'INGREDIENT', 'SUPPLIER', 'THIRD_PARTY');

-- CreateEnum
CREATE TYPE "content"."FindingStatus" AS ENUM ('COMPANY_PROHIBITS', 'VERIFIED_NOT_TESTED', 'ALLOWED_WHERE_REQUIRED', 'TESTING_DOCUMENTED', 'UNDOCUMENTED');

-- CreateEnum
CREATE TYPE "content"."CertificationStatus" AS ENUM ('CERTIFIED', 'IN_PROGRESS', 'LAPSED', 'NOT_LISTED');

-- CreateEnum
CREATE TYPE "content"."EvidenceCategory" AS ENUM ('PEER_REVIEWED_STUDY', 'GOVERNMENT_PUBLICATION', 'CORPORATE_POLICY', 'CERTIFICATION_REQUIREMENT', 'REGULATORY_DOCUMENT', 'WELFARE_REPORT', 'TESTING_ALTERNATIVE', 'LEGISLATIVE_DOCUMENT', 'INVESTIGATION_FINDING');

-- CreateEnum
CREATE TYPE "content"."EvidenceNature" AS ENUM ('SCIENTIFIC', 'OFFICIAL_RECORD', 'CORPORATE_CLAIM', 'ADVOCACY_POSITION', 'EDITORIAL_OPINION');

-- CreateEnum
CREATE TYPE "content"."InvestigationStage" AS ENUM ('PLANNED', 'INQUIRY_SENT', 'AWAITING_RESPONSE', 'IN_DIALOGUE', 'UNDER_REVIEW', 'CLOSED');

-- CreateEnum
CREATE TYPE "content"."ResponseStatus" AS ENUM ('NOT_YET_CONTACTED', 'NO_RESPONSE_RECEIVED', 'AUTOMATIC_ONLY', 'PARTIAL_RESPONSE', 'SUBSTANTIVE_RESPONSE');

-- CreateEnum
CREATE TYPE "content"."QuestionStatus" AS ENUM ('ANSWERED', 'PARTIALLY_ANSWERED', 'UNANSWERED');

-- CreateEnum
CREATE TYPE "content"."MessageDirection" AS ENUM ('OUTBOUND', 'INBOUND');

-- CreateEnum
CREATE TYPE "content"."MessageKind" AS ENUM ('INQUIRY', 'FOLLOW_UP', 'AUTOMATIC_REPLY', 'SUBSTANTIVE_REPLY', 'OTHER');

-- CreateEnum
CREATE TYPE "content"."ContactCategory" AS ENUM ('CORPORATE_CUSTOMER_SERVICE', 'CORPORATE_SUSTAINABILITY', 'ANIMAL_WELFARE_ORGANIZATION', 'CERTIFICATION_ORGANIZATION', 'GOVERNMENT_AGENCY', 'ELECTED_REPRESENTATIVES', 'EDUCATIONAL_INSTITUTION', 'LEGISLATIVE_ADVOCACY');

-- CreateEnum
CREATE TYPE "content"."TemplateKind" AS ENUM ('EMAIL', 'PHONE_SCRIPT', 'LETTER', 'TEACHER_EMAIL', 'PARENT_MESSAGE', 'SCHOOL_PETITION');

-- CreateEnum
CREATE TYPE "content"."CampaignStatus" AS ENUM ('UPCOMING', 'ACTIVE', 'WON', 'CLOSED');

-- CreateEnum
CREATE TYPE "content"."CampaignType" AS ENUM ('ADVOCACY', 'LEGISLATIVE', 'CORPORATE');

-- CreateEnum
CREATE TYPE "content"."ResourceSection" AS ENUM ('VIRTUAL_DISSECTION', 'ANATOMY_TOOL', 'SYNTHETIC_MODEL', 'DISSECTION_ALTERNATIVE', 'SCHOOL_ADVOCACY', 'VOLUNTEER', 'YOUTH', 'CAMPAIGN_MATERIAL', 'SOCIAL_MEDIA');

-- CreateEnum
CREATE TYPE "content"."StatePolicyType" AS ENUM ('STATUTE', 'REGULATION', 'RESOLUTION', 'DEPARTMENT_POLICY', 'NONE_FOUND');

-- CreateEnum
CREATE TYPE "content"."ArticleType" AS ENUM ('INVESTIGATION', 'CORPORATE_POLICY', 'ANIMAL_WELFARE', 'LEGISLATION', 'SCIENCE', 'CAMPAIGN_UPDATE', 'OPINION');

-- CreateEnum
CREATE TYPE "content"."CorrectionKind" AS ENUM ('CORRECTION', 'CLARIFICATION', 'RETRACTION', 'UPDATE');

-- CreateEnum
CREATE TYPE "internal"."Role" AS ENUM ('ADMIN', 'EDITOR', 'RESEARCHER', 'VIEWER');

-- CreateEnum
CREATE TYPE "internal"."RedactionState" AS ENUM ('PRIVATE', 'REDACTION_DRAFTED', 'APPROVED');

-- CreateEnum
CREATE TYPE "internal"."Channel" AS ENUM ('EMAIL', 'WEB_FORM', 'PHONE', 'POST');

-- CreateEnum
CREATE TYPE "internal"."SubscriberState" AS ENUM ('PENDING', 'CONFIRMED');

-- CreateEnum
CREATE TYPE "internal"."OutboxState" AS ENUM ('AWAITING_APPROVAL', 'APPROVED', 'SENT', 'FAILED', 'REJECTED');

-- CreateEnum
CREATE TYPE "internal"."ReviewAction" AS ENUM ('SUBMITTED', 'APPROVED', 'RETURNED', 'UNPUBLISHED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "content"."Company" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT,
    "websiteUrl" TEXT,
    "description" TEXT,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Brand" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logoFileId" TEXT,
    "companyId" TEXT,
    "categories" "content"."ProductCategory"[],
    "countryOfOrigin" TEXT,
    "websiteUrl" TEXT,
    "overview" TEXT,
    "classification" "content"."Classification" NOT NULL DEFAULT 'UNVERIFIED',
    "classificationJustification" TEXT,
    "animalTestingPolicy" TEXT,
    "regulatoryExceptions" TEXT,
    "marketPolicies" TEXT,
    "veganStatus" "content"."VeganStatus" NOT NULL DEFAULT 'UNKNOWN',
    "veganNotes" TEXT,
    "lastVerifiedAt" DATE,
    "reviewDueAt" DATE,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."PolicyFinding" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "dimension" "content"."TestingDimension" NOT NULL,
    "finding" "content"."FindingStatus" NOT NULL DEFAULT 'UNDOCUMENTED',
    "summary" TEXT NOT NULL,
    "evidenceId" TEXT,

    CONSTRAINT "PolicyFinding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Certification" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "websiteUrl" TEXT,
    "criteria" TEXT NOT NULL,
    "auditRequirement" TEXT,
    "verifiedAt" DATE,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Certification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."BrandCertification" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "certificationId" TEXT NOT NULL,
    "state" "content"."CertificationStatus" NOT NULL,
    "listingUrl" TEXT,
    "verifiedAt" DATE,
    "notes" TEXT,

    CONSTRAINT "BrandCertification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."CorporateStatement" (
    "id" TEXT NOT NULL,
    "brandId" TEXT,
    "companyId" TEXT,
    "text" TEXT NOT NULL,
    "isVerbatim" BOOLEAN NOT NULL DEFAULT false,
    "sourceUrl" TEXT NOT NULL,
    "statedAt" DATE,
    "accessedAt" DATE,

    CONSTRAINT "CorporateStatement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."PolicyChange" (
    "id" TEXT NOT NULL,
    "brandId" TEXT,
    "companyId" TEXT,
    "occurredAt" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sourceUrl" TEXT,

    CONSTRAINT "PolicyChange_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."BrandAlternative" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "alternativeId" TEXT NOT NULL,
    "rationale" TEXT NOT NULL,

    CONSTRAINT "BrandAlternative_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Product" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "category" "content"."ProductCategory" NOT NULL,
    "productType" TEXT NOT NULL,
    "description" TEXT,
    "ingredients" TEXT,
    "veganStatus" "content"."VeganStatus" NOT NULL DEFAULT 'UNKNOWN',
    "size" TEXT,
    "priceCents" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "priceCheckedAt" DATE,
    "policyCheckedAt" DATE,
    "productUrl" TEXT,
    "qualification" TEXT,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Evidence" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "publishedOn" DATE,
    "summary" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "category" "content"."EvidenceCategory" NOT NULL,
    "nature" "content"."EvidenceNature" NOT NULL,
    "verifiedAt" DATE,
    "reviewDueAt" DATE,
    "fileId" TEXT,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."PublicFile" (
    "id" TEXT NOT NULL,
    "storageName" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PublicFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Investigation" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "background" TEXT,
    "findings" TEXT,
    "companyId" TEXT,
    "stage" "content"."InvestigationStage" NOT NULL DEFAULT 'PLANNED',
    "openedAt" DATE,
    "closedAt" DATE,
    "followUpPlan" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "responseStatus" "content"."ResponseStatus" NOT NULL DEFAULT 'NOT_YET_CONTACTED',
    "firstContactAt" TIMESTAMP(3),
    "lastContactAt" TIMESTAMP(3),
    "inquiryCount" INTEGER NOT NULL DEFAULT 0,
    "automaticReplies" INTEGER NOT NULL DEFAULT 0,
    "substantiveReplies" INTEGER NOT NULL DEFAULT 0,
    "responseDays" INTEGER,
    "nextFollowUpAt" DATE,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Investigation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."InvestigationQuestion" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "question" TEXT NOT NULL,
    "state" "content"."QuestionStatus" NOT NULL DEFAULT 'UNANSWERED',
    "answer" TEXT,

    CONSTRAINT "InvestigationQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."InvestigationEvent" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "occurredAt" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "InvestigationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."TransparencyCriterion" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "maxPoints" INTEGER NOT NULL DEFAULT 2,

    CONSTRAINT "TransparencyCriterion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."TransparencyScore" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "criterionId" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "rationale" TEXT NOT NULL,

    CONSTRAINT "TransparencyScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."PublicCorrespondence" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "direction" "content"."MessageDirection" NOT NULL,
    "kind" "content"."MessageKind" NOT NULL,
    "occurredAt" DATE NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,

    CONSTRAINT "PublicCorrespondence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Contact" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "department" TEXT,
    "category" "content"."ContactCategory" NOT NULL,
    "purpose" TEXT NOT NULL,
    "phone" TEXT,
    "phoneNote" TEXT,
    "email" TEXT,
    "formUrl" TEXT,
    "websiteUrl" TEXT,
    "hours" TEXT,
    "jurisdiction" TEXT,
    "sourceUrl" TEXT,
    "verifiedAt" DATE,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."MessageTemplate" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "content"."TemplateKind" NOT NULL,
    "audience" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MessageTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Petition" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "organizer" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "petitionUrl" TEXT NOT NULL,
    "signatureCount" INTEGER,
    "signatureCheckedAt" DATE,
    "signatureGoal" INTEGER,
    "deadline" DATE,
    "eligibility" TEXT NOT NULL,
    "campaignStatus" "content"."CampaignStatus" NOT NULL DEFAULT 'ACTIVE',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" DATE,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Petition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Campaign" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" "content"."CampaignType" NOT NULL,
    "organizer" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT,
    "goal" TEXT,
    "jurisdiction" TEXT,
    "actionLabel" TEXT,
    "actionUrl" TEXT,
    "campaignStatus" "content"."CampaignStatus" NOT NULL DEFAULT 'ACTIVE',
    "startedAt" DATE,
    "verifiedAt" DATE,
    "sourceUrl" TEXT,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Resource" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "section" "content"."ResourceSection" NOT NULL,
    "provider" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "cost" TEXT,
    "audience" TEXT,
    "url" TEXT NOT NULL,
    "isDownload" BOOLEAN NOT NULL DEFAULT false,
    "position" INTEGER NOT NULL DEFAULT 0,
    "verifiedAt" DATE,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."StatePolicy" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "jurisdiction" TEXT NOT NULL,
    "policyType" "content"."StatePolicyType" NOT NULL,
    "citation" TEXT,
    "summary" TEXT NOT NULL,
    "gradesCovered" TEXT,
    "parentalNote" TEXT,
    "alternativeRequired" TEXT,
    "sourceUrl" TEXT,
    "verifiedAt" DATE,
    "reviewDueAt" DATE,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StatePolicy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Article" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" "content"."ArticleType" NOT NULL,
    "summary" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "byline" TEXT NOT NULL DEFAULT 'Humane Future research desk',
    "imagePath" TEXT,
    "imageAlt" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "retracted" BOOLEAN NOT NULL DEFAULT false,
    "investigationId" TEXT,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Article_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content"."Correction" (
    "id" TEXT NOT NULL,
    "kind" "content"."CorrectionKind" NOT NULL,
    "issuedAt" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "articleId" TEXT,
    "brandId" TEXT,
    "investigationId" TEXT,
    "status" "content"."PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Correction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "internal"."Role" NOT NULL DEFAULT 'VIEWER',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "totpSecret" TEXT,
    "totpEnabled" BOOLEAN NOT NULL DEFAULT false,
    "totpLastStep" INTEGER NOT NULL DEFAULT 0,
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "userAgent" TEXT,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."AuditLog" (
    "id" BIGSERIAL NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorId" TEXT,
    "actorName" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT,
    "entityId" TEXT,
    "summary" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."ReviewDecision" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" "internal"."ReviewAction" NOT NULL,
    "comment" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "internal"."Correspondence" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "direction" "content"."MessageDirection" NOT NULL,
    "kind" "content"."MessageKind" NOT NULL,
    "channel" "internal"."Channel" NOT NULL DEFAULT 'EMAIL',
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "counterpart" TEXT,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "redactionState" "internal"."RedactionState" NOT NULL DEFAULT 'PRIVATE',
    "redactedSubject" TEXT,
    "redactedBody" TEXT,
    "publicMessageId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Correspondence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."FollowUp" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT,
    "title" TEXT NOT NULL,
    "dueAt" DATE NOT NULL,
    "completedAt" TIMESTAMP(3),
    "assigneeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FollowUp_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."InternalNote" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "authorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InternalNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."StoredFile" (
    "id" TEXT NOT NULL,
    "storageName" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "description" TEXT,
    "pageCount" INTEGER NOT NULL DEFAULT 1,
    "redactions" JSONB NOT NULL DEFAULT '[]',
    "redactionState" "internal"."RedactionState" NOT NULL DEFAULT 'PRIVATE',
    "publicFileId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StoredFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."Subscriber" (
    "id" TEXT NOT NULL,
    "emailHash" TEXT NOT NULL,
    "emailEncrypted" TEXT NOT NULL,
    "state" "internal"."SubscriberState" NOT NULL DEFAULT 'PENDING',
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),

    CONSTRAINT "Subscriber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."InboundMessage" (
    "id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "contentEncrypted" TEXT NOT NULL,
    "handledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InboundMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."OutboundMessage" (
    "id" TEXT NOT NULL,
    "recipientEncrypted" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "bodyEncrypted" TEXT NOT NULL,
    "state" "internal"."OutboxState" NOT NULL DEFAULT 'AWAITING_APPROVAL',
    "approvedBy" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "OutboundMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal"."PageView" (
    "day" DATE NOT NULL,
    "path" TEXT NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PageView_pkey" PRIMARY KEY ("day","path")
);

-- CreateTable
CREATE TABLE "content"."_BrandEvidence" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_BrandEvidence_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "content"."_BrandInvestigations" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_BrandInvestigations_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "content"."_InvestigationEvidence" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_InvestigationEvidence_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "content"."_ArticleEvidence" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ArticleEvidence_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "Company_slug_key" ON "content"."Company"("slug");

-- CreateIndex
CREATE INDEX "Company_status_isDemo_idx" ON "content"."Company"("status", "isDemo");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_slug_key" ON "content"."Brand"("slug");

-- CreateIndex
CREATE INDEX "Brand_status_isDemo_classification_idx" ON "content"."Brand"("status", "isDemo", "classification");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyFinding_brandId_dimension_key" ON "content"."PolicyFinding"("brandId", "dimension");

-- CreateIndex
CREATE UNIQUE INDEX "Certification_slug_key" ON "content"."Certification"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "BrandCertification_brandId_certificationId_key" ON "content"."BrandCertification"("brandId", "certificationId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandAlternative_brandId_alternativeId_key" ON "content"."BrandAlternative"("brandId", "alternativeId");

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "content"."Product"("slug");

-- CreateIndex
CREATE INDEX "Product_status_isDemo_category_idx" ON "content"."Product"("status", "isDemo", "category");

-- CreateIndex
CREATE UNIQUE INDEX "Evidence_slug_key" ON "content"."Evidence"("slug");

-- CreateIndex
CREATE INDEX "Evidence_status_isDemo_category_idx" ON "content"."Evidence"("status", "isDemo", "category");

-- CreateIndex
CREATE UNIQUE INDEX "PublicFile_storageName_key" ON "content"."PublicFile"("storageName");

-- CreateIndex
CREATE UNIQUE INDEX "Investigation_slug_key" ON "content"."Investigation"("slug");

-- CreateIndex
CREATE INDEX "Investigation_status_isDemo_stage_idx" ON "content"."Investigation"("status", "isDemo", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "TransparencyCriterion_key_key" ON "content"."TransparencyCriterion"("key");

-- CreateIndex
CREATE UNIQUE INDEX "TransparencyScore_investigationId_criterionId_key" ON "content"."TransparencyScore"("investigationId", "criterionId");

-- CreateIndex
CREATE UNIQUE INDEX "Contact_slug_key" ON "content"."Contact"("slug");

-- CreateIndex
CREATE INDEX "Contact_status_isDemo_category_idx" ON "content"."Contact"("status", "isDemo", "category");

-- CreateIndex
CREATE UNIQUE INDEX "MessageTemplate_slug_key" ON "content"."MessageTemplate"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Petition_slug_key" ON "content"."Petition"("slug");

-- CreateIndex
CREATE INDEX "Petition_status_isDemo_campaignStatus_idx" ON "content"."Petition"("status", "isDemo", "campaignStatus");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_slug_key" ON "content"."Campaign"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Resource_slug_key" ON "content"."Resource"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "StatePolicy_code_key" ON "content"."StatePolicy"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Article_slug_key" ON "content"."Article"("slug");

-- CreateIndex
CREATE INDEX "Article_status_isDemo_publishedAt_idx" ON "content"."Article"("status", "isDemo", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "internal"."User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "internal"."Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "internal"."Session"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_at_idx" ON "internal"."AuditLog"("at");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "internal"."AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "ReviewDecision_entityType_entityId_idx" ON "internal"."ReviewDecision"("entityType", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "Correspondence_publicMessageId_key" ON "internal"."Correspondence"("publicMessageId");

-- CreateIndex
CREATE INDEX "Correspondence_investigationId_occurredAt_idx" ON "internal"."Correspondence"("investigationId", "occurredAt");

-- CreateIndex
CREATE INDEX "FollowUp_dueAt_idx" ON "internal"."FollowUp"("dueAt");

-- CreateIndex
CREATE INDEX "InternalNote_entityType_entityId_idx" ON "internal"."InternalNote"("entityType", "entityId");

-- CreateIndex
CREATE UNIQUE INDEX "StoredFile_storageName_key" ON "internal"."StoredFile"("storageName");

-- CreateIndex
CREATE UNIQUE INDEX "StoredFile_publicFileId_key" ON "internal"."StoredFile"("publicFileId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscriber_emailHash_key" ON "internal"."Subscriber"("emailHash");

-- CreateIndex
CREATE UNIQUE INDEX "Subscriber_tokenHash_key" ON "internal"."Subscriber"("tokenHash");

-- CreateIndex
CREATE INDEX "_BrandEvidence_B_index" ON "content"."_BrandEvidence"("B");

-- CreateIndex
CREATE INDEX "_BrandInvestigations_B_index" ON "content"."_BrandInvestigations"("B");

-- CreateIndex
CREATE INDEX "_InvestigationEvidence_B_index" ON "content"."_InvestigationEvidence"("B");

-- CreateIndex
CREATE INDEX "_ArticleEvidence_B_index" ON "content"."_ArticleEvidence"("B");

-- AddForeignKey
ALTER TABLE "content"."Brand" ADD CONSTRAINT "Brand_logoFileId_fkey" FOREIGN KEY ("logoFileId") REFERENCES "content"."PublicFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."Brand" ADD CONSTRAINT "Brand_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "content"."Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."PolicyFinding" ADD CONSTRAINT "PolicyFinding_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "content"."Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."PolicyFinding" ADD CONSTRAINT "PolicyFinding_evidenceId_fkey" FOREIGN KEY ("evidenceId") REFERENCES "content"."Evidence"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."BrandCertification" ADD CONSTRAINT "BrandCertification_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "content"."Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."BrandCertification" ADD CONSTRAINT "BrandCertification_certificationId_fkey" FOREIGN KEY ("certificationId") REFERENCES "content"."Certification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."CorporateStatement" ADD CONSTRAINT "CorporateStatement_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "content"."Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."CorporateStatement" ADD CONSTRAINT "CorporateStatement_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "content"."Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."PolicyChange" ADD CONSTRAINT "PolicyChange_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "content"."Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."PolicyChange" ADD CONSTRAINT "PolicyChange_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "content"."Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."BrandAlternative" ADD CONSTRAINT "BrandAlternative_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "content"."Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."BrandAlternative" ADD CONSTRAINT "BrandAlternative_alternativeId_fkey" FOREIGN KEY ("alternativeId") REFERENCES "content"."Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."Product" ADD CONSTRAINT "Product_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "content"."Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."Evidence" ADD CONSTRAINT "Evidence_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "content"."PublicFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."Investigation" ADD CONSTRAINT "Investigation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "content"."Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."InvestigationQuestion" ADD CONSTRAINT "InvestigationQuestion_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "content"."Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."InvestigationEvent" ADD CONSTRAINT "InvestigationEvent_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "content"."Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."TransparencyScore" ADD CONSTRAINT "TransparencyScore_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "content"."Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."TransparencyScore" ADD CONSTRAINT "TransparencyScore_criterionId_fkey" FOREIGN KEY ("criterionId") REFERENCES "content"."TransparencyCriterion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."PublicCorrespondence" ADD CONSTRAINT "PublicCorrespondence_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "content"."Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."Article" ADD CONSTRAINT "Article_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "content"."Investigation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."Correction" ADD CONSTRAINT "Correction_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "content"."Article"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."Correction" ADD CONSTRAINT "Correction_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "content"."Brand"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."Correction" ADD CONSTRAINT "Correction_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "content"."Investigation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal"."Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "internal"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal"."ReviewDecision" ADD CONSTRAINT "ReviewDecision_userId_fkey" FOREIGN KEY ("userId") REFERENCES "internal"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal"."Correspondence" ADD CONSTRAINT "Correspondence_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "content"."Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal"."FollowUp" ADD CONSTRAINT "FollowUp_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "content"."Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal"."FollowUp" ADD CONSTRAINT "FollowUp_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "internal"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internal"."InternalNote" ADD CONSTRAINT "InternalNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "internal"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."_BrandEvidence" ADD CONSTRAINT "_BrandEvidence_A_fkey" FOREIGN KEY ("A") REFERENCES "content"."Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."_BrandEvidence" ADD CONSTRAINT "_BrandEvidence_B_fkey" FOREIGN KEY ("B") REFERENCES "content"."Evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."_BrandInvestigations" ADD CONSTRAINT "_BrandInvestigations_A_fkey" FOREIGN KEY ("A") REFERENCES "content"."Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."_BrandInvestigations" ADD CONSTRAINT "_BrandInvestigations_B_fkey" FOREIGN KEY ("B") REFERENCES "content"."Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."_InvestigationEvidence" ADD CONSTRAINT "_InvestigationEvidence_A_fkey" FOREIGN KEY ("A") REFERENCES "content"."Evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."_InvestigationEvidence" ADD CONSTRAINT "_InvestigationEvidence_B_fkey" FOREIGN KEY ("B") REFERENCES "content"."Investigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."_ArticleEvidence" ADD CONSTRAINT "_ArticleEvidence_A_fkey" FOREIGN KEY ("A") REFERENCES "content"."Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content"."_ArticleEvidence" ADD CONSTRAINT "_ArticleEvidence_B_fkey" FOREIGN KEY ("B") REFERENCES "content"."Evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;
