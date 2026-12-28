-- Links between records are visible only when both records are. Without this, the public
-- login could learn that an unpublished record exists.
ALTER TABLE content."_ArticleEvidence" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."_ArticleEvidence" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Article" p WHERE p.id = "_ArticleEvidence"."A") AND EXISTS (SELECT 1 FROM content."Evidence" p WHERE p.id = "_ArticleEvidence"."B"));
ALTER TABLE content."_BrandEvidence" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."_BrandEvidence" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Brand" p WHERE p.id = "_BrandEvidence"."A") AND EXISTS (SELECT 1 FROM content."Evidence" p WHERE p.id = "_BrandEvidence"."B"));
ALTER TABLE content."_BrandInvestigations" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."_BrandInvestigations" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Brand" p WHERE p.id = "_BrandInvestigations"."A") AND EXISTS (SELECT 1 FROM content."Investigation" p WHERE p.id = "_BrandInvestigations"."B"));
ALTER TABLE content."_InvestigationEvidence" ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_read ON content."_InvestigationEvidence" FOR SELECT TO hf_public USING (EXISTS (SELECT 1 FROM content."Evidence" p WHERE p.id = "_InvestigationEvidence"."A") AND EXISTS (SELECT 1 FROM content."Investigation" p WHERE p.id = "_InvestigationEvidence"."B"));
