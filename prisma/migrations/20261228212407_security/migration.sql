-- Least-privilege roles and row-level security.
--
-- hf_public : used by every public page. Can only SELECT published rows in "content".
-- hf_intake : used by public forms. Can only add subscribers, messages and aggregate page views.
--
-- Roles are created without a password or login; scripts/db-roles.ts sets those from the environment.

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hf_public') THEN CREATE ROLE hf_public NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hf_intake') THEN CREATE ROLE hf_intake NOLOGIN; END IF;
END $$;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA content TO hf_public;
GRANT SELECT ON ALL TABLES IN SCHEMA content TO hf_public;

-- Demonstration rows are visible only when a connection opts in with hf.show_demo=on.
CREATE FUNCTION content.is_visible(s content."PublicationStatus", demo boolean) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT s = 'PUBLISHED' AND (NOT demo OR coalesce(current_setting('hf.show_demo', true), 'off') = 'on')
$$;
GRANT EXECUTE ON FUNCTION content.is_visible TO hf_public;

ALTER TABLE content."Company" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Company" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Brand" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Brand" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Certification" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Certification" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Product" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Product" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo") AND EXISTS (SELECT 1 FROM content."Brand" p WHERE p.id = "Product"."brandId"));
ALTER TABLE content."Evidence" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Evidence" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Investigation" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Investigation" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Contact" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Contact" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."MessageTemplate" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."MessageTemplate" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Petition" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Petition" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Campaign" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Campaign" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Resource" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Resource" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."StatePolicy" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."StatePolicy" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Article" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Article" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));
ALTER TABLE content."Correction" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."Correction" FOR SELECT TO hf_public USING (content.is_visible(status, "isDemo"));

-- Child rows are visible only when every parent they belong to is visible.
ALTER TABLE content."PolicyFinding" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."PolicyFinding" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Brand" p WHERE p.id = "PolicyFinding"."brandId"));
ALTER TABLE content."BrandCertification" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."BrandCertification" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Brand" p WHERE p.id = "BrandCertification"."brandId") AND EXISTS (SELECT 1 FROM content."Certification" p WHERE p.id = "BrandCertification"."certificationId"));
ALTER TABLE content."BrandAlternative" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."BrandAlternative" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Brand" p WHERE p.id = "BrandAlternative"."brandId") AND EXISTS (SELECT 1 FROM content."Brand" p WHERE p.id = "BrandAlternative"."alternativeId"));
ALTER TABLE content."InvestigationQuestion" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."InvestigationQuestion" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Investigation" p WHERE p.id = "InvestigationQuestion"."investigationId"));
ALTER TABLE content."InvestigationEvent" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."InvestigationEvent" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Investigation" p WHERE p.id = "InvestigationEvent"."investigationId"));
ALTER TABLE content."TransparencyScore" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."TransparencyScore" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Investigation" p WHERE p.id = "TransparencyScore"."investigationId"));
ALTER TABLE content."PublicCorrespondence" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."PublicCorrespondence" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Investigation" p WHERE p.id = "PublicCorrespondence"."investigationId"));
ALTER TABLE content."CorporateStatement" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."CorporateStatement" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Brand" p WHERE p.id = "CorporateStatement"."brandId") OR EXISTS (SELECT 1 FROM content."Company" p WHERE p.id = "CorporateStatement"."companyId"));
ALTER TABLE content."PolicyChange" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."PolicyChange" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Brand" p WHERE p.id = "PolicyChange"."brandId") OR EXISTS (SELECT 1 FROM content."Company" p WHERE p.id = "PolicyChange"."companyId"));
ALTER TABLE content."PublicFile" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."PublicFile" FOR SELECT TO hf_public USING (
  EXISTS (SELECT 1 FROM content."Evidence" e WHERE e."fileId" = "PublicFile".id)
  OR EXISTS (SELECT 1 FROM content."Brand" b WHERE b."logoFileId" = "PublicFile".id)
);

-- Public forms.
GRANT USAGE ON SCHEMA internal TO hf_intake;
GRANT SELECT, INSERT, UPDATE, DELETE ON internal."RateLimit" TO hf_intake;
GRANT SELECT, INSERT, UPDATE ON internal."PageView" TO hf_intake;
GRANT INSERT ON internal."InboundMessage" TO hf_intake;
GRANT INSERT ON internal."OutboundMessage" TO hf_intake;
GRANT INSERT, DELETE ON internal."Subscriber" TO hf_intake;
GRANT SELECT (id, "emailHash", state, "tokenHash"), UPDATE (state, "confirmedAt", "tokenHash") ON internal."Subscriber" TO hf_intake;

-- The audit log is append-only, even for the owning role.
CREATE FUNCTION internal.reject_audit_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'The audit log is append-only'; END $$;
CREATE TRIGGER audit_append_only BEFORE UPDATE OR DELETE ON internal."AuditLog"
  FOR EACH ROW EXECUTE FUNCTION internal.reject_audit_change();
CREATE TRIGGER audit_no_truncate BEFORE TRUNCATE ON internal."AuditLog"
  FOR EACH STATEMENT EXECUTE FUNCTION internal.reject_audit_change();
