-- P&G Consumer Goods Sub-Tier Supplier Risk Mapper
-- Initial PostgreSQL schema, RLS policies, recursive graph RPCs, and P&G pilot seed data

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Physical Facilities (Primary Graph Nodes)
CREATE TABLE public.facilities (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  os_id             TEXT UNIQUE,
  name              TEXT NOT NULL,
  facility_type     TEXT NOT NULL CHECK (facility_type IN (
                      'PLANT_CMT', 'SURFACTANT_CHEM', 'POLYMER_SAP', 'FRAGRANCE_HOUSE',
                      'RESIN_PACKAGING', 'PULP_MILL', 'PRECISION_MOLDING', 'RAW_FEEDSTOCK'
                    )),
  tier              SMALLINT NOT NULL CHECK (tier BETWEEN 1 AND 3),
  country_iso2      CHAR(2) NOT NULL,
  admin_region      TEXT NOT NULL,
  export_port       TEXT,
  water_stress      NUMERIC(3,2) NOT NULL DEFAULT 2.50 CHECK (water_stress BETWEEN 0 AND 5),
  geo_risk          SMALLINT NOT NULL DEFAULT 30 CHECK (geo_risk BETWEEN 0 AND 100),
  ai_confidence     NUMERIC(4,3) NOT NULL DEFAULT 0.900 CHECK (ai_confidence BETWEEN 0 AND 1),
  backup_name       TEXT,
  backup_qualified  BOOLEAN NOT NULL DEFAULT false,
  created_by        TEXT NOT NULL DEFAULT COALESCE(auth.uid(), 'system_seed'),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_facilities_tier ON public.facilities (tier);
CREATE INDEX idx_facilities_region ON public.facilities (country_iso2, admin_region);

-- 2. P&G Pilot Product SKUs
CREATE TABLE public.product_skus (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_code          TEXT NOT NULL UNIQUE,
  brand             TEXT NOT NULL,
  name              TEXT NOT NULL,
  category          TEXT NOT NULL,
  annual_revenue_m  NUMERIC(10,2) NOT NULL DEFAULT 0,
  launch_quarter    TEXT NOT NULL,
  compliance_claims TEXT[] NOT NULL DEFAULT '{}'
);

-- 3. Directed Supply Edges (Upstream Facility -> Downstream Facility)
CREATE TABLE public.supply_edges (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  src_facility_id    UUID NOT NULL REFERENCES public.facilities(id) ON DELETE CASCADE,
  dst_facility_id    UUID NOT NULL REFERENCES public.facilities(id) ON DELETE CASCADE,
  material_name      TEXT NOT NULL,
  material_category  TEXT NOT NULL CHECK (material_category IN (
                       'SURFACTANT', 'POLYMER_SAP', 'FRAGRANCE', 'PACKAGING_RESIN',
                       'PULP_FIBER', 'PRECISION_PART', 'RAW_FEEDSTOCK'
                     )),
  volume_share       NUMERIC(5,4) NOT NULL CHECK (volume_share > 0 AND volume_share <= 1),
  is_sole_source     BOOLEAN NOT NULL DEFAULT false,
  substitution_weeks SMALLINT NOT NULL DEFAULT 8,
  evidence_type      TEXT NOT NULL CHECK (evidence_type IN ('RSPO_TC', 'FSC_COC', 'COA_PDF', 'BOM', 'AUDIT_PDF')),
  confidence_score   NUMERIC(4,3) NOT NULL DEFAULT 0.900 CHECK (confidence_score BETWEEN 0 AND 1),
  created_by         TEXT NOT NULL DEFAULT COALESCE(auth.uid(), 'system_seed'),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (src_facility_id <> dst_facility_id),
  UNIQUE (src_facility_id, dst_facility_id, material_name)
);

CREATE INDEX idx_supply_edges_fwd ON public.supply_edges (src_facility_id, dst_facility_id);
CREATE INDEX idx_supply_edges_rev ON public.supply_edges (dst_facility_id, src_facility_id);

-- 4. Tier-1 Plant -> P&G SKU Manufacturing Links
CREATE TABLE public.sku_manufacturing_links (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_id        UUID NOT NULL REFERENCES public.facilities(id) ON DELETE CASCADE,
  sku_id             UUID NOT NULL REFERENCES public.product_skus(id) ON DELETE CASCADE,
  volume_share       NUMERIC(5,4) NOT NULL CHECK (volume_share > 0 AND volume_share <= 1),
  revenue_at_risk_m  NUMERIC(10,2) NOT NULL,
  UNIQUE (facility_id, sku_id)
);

CREATE INDEX idx_sku_mfg_facility ON public.sku_manufacturing_links (facility_id);
CREATE INDEX idx_sku_mfg_sku ON public.sku_manufacturing_links (sku_id);

-- 5. Facility Certifications & Compliance Vault
CREATE TABLE public.certifications (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  facility_id         UUID NOT NULL REFERENCES public.facilities(id) ON DELETE CASCADE,
  standard            TEXT NOT NULL,
  cert_number         TEXT NOT NULL,
  issuing_body        TEXT NOT NULL,
  scope_summary       TEXT NOT NULL,
  expires_at          DATE NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'VERIFIED'
                      CHECK (verification_status IN ('VERIFIED', 'UNVERIFIED', 'REVOKED')),
  source_label        TEXT NOT NULL DEFAULT 'AI Extracted PDF',
  updated_by          TEXT NOT NULL DEFAULT COALESCE(auth.uid(), 'system_seed'),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (facility_id, standard)
);

CREATE INDEX idx_certs_facility ON public.certifications (facility_id);
CREATE INDEX idx_certs_expiry ON public.certifications (expires_at);

-- 6. AI Document Extraction & Human Review Queue
CREATE TABLE public.extraction_documents (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             TEXT NOT NULL DEFAULT COALESCE(auth.uid(), 'system_seed'),
  is_shared           BOOLEAN NOT NULL DEFAULT false,
  file_name           TEXT NOT NULL,
  doc_type            TEXT NOT NULL CHECK (doc_type IN (
                        'RSPO_CERT', 'ISCC_PLUS', 'ISO_22716', 'FSC_COC', 'COA_PDF', 'BOM_UPLOAD'
                      )),
  status              TEXT NOT NULL DEFAULT 'NEEDS_REVIEW'
                      CHECK (status IN ('NEEDS_REVIEW', 'APPROVED', 'REJECTED')),
  overall_confidence  NUMERIC(4,3) NOT NULL DEFAULT 0.900 CHECK (overall_confidence BETWEEN 0 AND 1),
  summary             TEXT NOT NULL,
  extracted_fields    JSONB NOT NULL DEFAULT '[]'::jsonb,
  entity_match        JSONB NOT NULL DEFAULT '{}'::jsonb,
  target_facility_id  UUID REFERENCES public.facilities(id) ON DELETE SET NULL,
  apply_action        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at         TIMESTAMPTZ
);

CREATE INDEX idx_extract_docs_status ON public.extraction_documents (status, created_at DESC);
CREATE INDEX idx_extract_docs_user ON public.extraction_documents (user_id);

-- ============================================================================
-- ROW LEVEL SECURITY & LEAST-PRIVILEGE GRANTS
-- ============================================================================
ALTER TABLE public.facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_skus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supply_edges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sku_manufacturing_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extraction_documents ENABLE ROW LEVEL SECURITY;

-- Public read of P&G pilot catalog & graph for initial dashboard view
GRANT SELECT ON public.facilities TO anon, authenticated;
GRANT SELECT ON public.product_skus TO anon, authenticated;
GRANT SELECT ON public.supply_edges TO anon, authenticated;
GRANT SELECT ON public.sku_manufacturing_links TO anon, authenticated;
GRANT SELECT ON public.certifications TO anon, authenticated;
GRANT SELECT ON public.extraction_documents TO anon, authenticated;

-- Column-scoped writes for authenticated analysts
GRANT INSERT (
  os_id, name, facility_type, tier, country_iso2, admin_region,
  export_port, water_stress, geo_risk, ai_confidence, backup_name, backup_qualified
) ON public.facilities TO authenticated;
GRANT UPDATE (ai_confidence, backup_name, backup_qualified) ON public.facilities TO authenticated;

GRANT INSERT (
  src_facility_id, dst_facility_id, material_name, material_category,
  volume_share, is_sole_source, substitution_weeks, evidence_type, confidence_score
) ON public.supply_edges TO authenticated;
GRANT UPDATE (confidence_score, evidence_type, is_sole_source) ON public.supply_edges TO authenticated;

GRANT INSERT (
  facility_id, standard, cert_number, issuing_body, scope_summary,
  expires_at, verification_status, source_label
) ON public.certifications TO authenticated;
GRANT UPDATE (
  cert_number, issuing_body, scope_summary, expires_at,
  verification_status, source_label, updated_at
) ON public.certifications TO authenticated;

GRANT INSERT (
  file_name, doc_type, status, overall_confidence, summary,
  extracted_fields, entity_match, target_facility_id, apply_action
) ON public.extraction_documents TO authenticated;
GRANT UPDATE (status, reviewed_at) ON public.extraction_documents TO authenticated;

-- Explicit single-command policies
CREATE POLICY facilities_select_anon ON public.facilities FOR SELECT TO anon USING (true);
CREATE POLICY facilities_select_auth ON public.facilities FOR SELECT TO authenticated USING (true);
CREATE POLICY facilities_insert_auth ON public.facilities FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) IS NOT NULL AND created_by = (select auth.uid()));
CREATE POLICY facilities_update_auth ON public.facilities FOR UPDATE TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

CREATE POLICY skus_select_anon ON public.product_skus FOR SELECT TO anon USING (true);
CREATE POLICY skus_select_auth ON public.product_skus FOR SELECT TO authenticated USING (true);

CREATE POLICY edges_select_anon ON public.supply_edges FOR SELECT TO anon USING (true);
CREATE POLICY edges_select_auth ON public.supply_edges FOR SELECT TO authenticated USING (true);
CREATE POLICY edges_insert_auth ON public.supply_edges FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) IS NOT NULL AND created_by = (select auth.uid()));
CREATE POLICY edges_update_auth ON public.supply_edges FOR UPDATE TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

CREATE POLICY sku_links_select_anon ON public.sku_manufacturing_links FOR SELECT TO anon USING (true);
CREATE POLICY sku_links_select_auth ON public.sku_manufacturing_links FOR SELECT TO authenticated USING (true);

CREATE POLICY certs_select_anon ON public.certifications FOR SELECT TO anon USING (true);
CREATE POLICY certs_select_auth ON public.certifications FOR SELECT TO authenticated USING (true);
CREATE POLICY certs_insert_auth ON public.certifications FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) IS NOT NULL AND updated_by = (select auth.uid()));
CREATE POLICY certs_update_auth ON public.certifications FOR UPDATE TO authenticated
  USING ((select auth.uid()) IS NOT NULL)
  WITH CHECK ((select auth.uid()) IS NOT NULL);

CREATE POLICY docs_select_anon ON public.extraction_documents FOR SELECT TO anon
  USING (is_shared = true);
CREATE POLICY docs_select_auth ON public.extraction_documents FOR SELECT TO authenticated
  USING (is_shared = true OR user_id = (select auth.uid()));
CREATE POLICY docs_insert_auth ON public.extraction_documents FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) IS NOT NULL
    AND user_id = (select auth.uid())
    AND is_shared = false
    AND status = 'NEEDS_REVIEW'
  );
CREATE POLICY docs_update_auth ON public.extraction_documents FOR UPDATE TO authenticated
  USING (is_shared = true OR user_id = (select auth.uid()))
  WITH CHECK (is_shared = true OR user_id = (select auth.uid()));

-- ============================================================================
-- RECURSIVE GRAPH RPC: SPOF & BLAST-RADIUS ANALYTICS (SECURITY INVOKER)
-- ============================================================================
CREATE FUNCTION public.get_spof_summary()
RETURNS TABLE (
  facility_id       UUID,
  facility_name     TEXT,
  tier              SMALLINT,
  facility_type     TEXT,
  country_iso2      CHAR(2),
  admin_region      TEXT,
  tier1_fanout      BIGINT,
  affected_skus     BIGINT,
  revenue_at_risk_m NUMERIC
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH RECURSIVE upstream_paths AS (
    SELECT
      m.sku_id,
      m.facility_id AS tier1_id,
      m.facility_id AS curr_id,
      1 AS depth,
      m.volume_share::numeric AS cum_share,
      m.revenue_at_risk_m::numeric AS base_rev_m,
      ARRAY[m.facility_id] AS path
    FROM public.sku_manufacturing_links m

    UNION ALL

    SELECT
      p.sku_id,
      p.tier1_id,
      e.src_facility_id AS curr_id,
      p.depth + 1,
      p.cum_share * e.volume_share,
      p.base_rev_m,
      p.path || e.src_facility_id
    FROM upstream_paths p
    JOIN public.supply_edges e ON e.dst_facility_id = p.curr_id
    WHERE p.depth < 4
      AND NOT (e.src_facility_id = ANY(p.path))
  ),
  per_sku AS (
    SELECT
      curr_id AS facility_id,
      sku_id,
      LEAST(1.0, SUM(cum_share)) * MAX(base_rev_m) AS sku_rev_m
    FROM upstream_paths
    WHERE depth >= 2
    GROUP BY curr_id, sku_id
  )
  SELECT
    f.id AS facility_id,
    f.name AS facility_name,
    f.tier,
    f.facility_type,
    f.country_iso2,
    f.admin_region,
    COUNT(DISTINCT up.tier1_id) AS tier1_fanout,
    COUNT(DISTINCT ps.sku_id) AS affected_skus,
    ROUND(SUM(ps.sku_rev_m), 2) AS revenue_at_risk_m
  FROM per_sku ps
  JOIN public.facilities f ON f.id = ps.facility_id
  JOIN upstream_paths up ON up.curr_id = ps.facility_id AND up.sku_id = ps.sku_id
  GROUP BY f.id, f.name, f.tier, f.facility_type, f.country_iso2, f.admin_region
  ORDER BY revenue_at_risk_m DESC;
$$;

REVOKE EXECUTE ON FUNCTION public.get_spof_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_spof_summary() TO anon, authenticated;

-- ============================================================================
-- P&G PILOT SEED DATA (Deterministic UUIDs for referential clarity)
-- ============================================================================
INSERT INTO public.facilities (
  id, os_id, name, facility_type, tier, country_iso2, admin_region,
  export_port, water_stress, geo_risk, ai_confidence, backup_name, backup_qualified
) VALUES
  -- Tier 3: Raw Feedstocks & Origins
  ('30000000-0000-0000-0000-000000000001', 'MY2021401SABA', 'Sabah Palm Kernel Refinery', 'RAW_FEEDSTOCK', 3, 'MY', 'Sabah', 'MYBKI', 2.80, 48, 0.930, 'Sumatra RSPO Mill (ID)', true),
  ('30000000-0000-0000-0000-000000000002', 'KR2020882ULSA', 'Ulsan Petrochemical Acrylics', 'RAW_FEEDSTOCK', 3, 'KR', 'Ulsan', 'KRUSN', 2.40, 34, 0.950, 'Houston Monomer Complex (US)', false),
  ('30000000-0000-0000-0000-000000000003', 'BR2022119BAHI', 'Bahia Eucalyptus Plantations', 'RAW_FEEDSTOCK', 3, 'BR', 'Bahia', 'BRSSA', 3.60, 42, 0.940, 'Uruguay FSC Forestry (UY)', true),
  ('30000000-0000-0000-0000-000000000004', 'BE2021774ANTW', 'Antwerp Specialty Citral & Menthol', 'RAW_FEEDSTOCK', 3, 'BE', 'Antwerp', 'BEANR', 3.10, 22, 0.960, 'Ludwigshafen Aroma Chem (DE)', true),

  -- Tier 2: Surfactants, SAP Polymers, Fragrances, PCR Resin & Film, Pulp, Precision Parts
  ('20000000-0000-0000-0000-000000000001', 'MY2020512PASI', 'Pasir Gudang Oleochemicals Bhd', 'SURFACTANT_CHEM', 2, 'MY', 'Johor', 'MYPGU', 3.90, 56, 0.870, 'Rotterdam BioSurfactants BV (NL)', false),
  ('20000000-0000-0000-0000-000000000002', 'JP2019334HIME', 'Himeji SuperAbsorbent Polymers KK', 'POLYMER_SAP', 2, 'JP', 'Hyogo', 'JPUKB', 2.90, 45, 0.910, NULL, false),
  ('20000000-0000-0000-0000-000000000003', 'FR2021602GRAS', 'Grasse Aroma & Fragrances SAS', 'FRAGRANCE_HOUSE', 2, 'FR', 'Provence', 'FRMRS', 3.70, 26, 0.920, 'Holzminden Scent Works (DE)', true),
  ('20000000-0000-0000-0000-000000000004', 'SG2022908JURO', 'Jurong Island PCR Resin & Film', 'RESIN_PACKAGING', 2, 'SG', 'Jurong Island', 'SGSIN', 4.50, 32, 0.880, 'Antwerp Circular Polymers (BE)', true),
  ('20000000-0000-0000-0000-000000000005', 'CL2021227ARAU', 'Arauco BioPulp Mill', 'PULP_MILL', 2, 'CL', 'Biobio', 'CLCOR', 4.40, 44, 0.950, 'Kemi Nordic Pulp Oy (FI)', true),
  ('20000000-0000-0000-0000-000000000006', 'CN2020449SUZH', 'Suzhou Precision Bristles & Moldings', 'PRECISION_MOLDING', 2, 'CN', 'Jiangsu', 'CNSHA', 4.30, 68, 0.790, NULL, false),

  -- Tier 1: P&G Manufacturing & Converting Plants
  ('10000000-0000-0000-0000-000000000001', 'US2019001LIMA', 'Lima Fabric Care Plant', 'PLANT_CMT', 1, 'US', 'Ohio', 'USCLE', 1.80, 18, 0.990, NULL, false),
  ('10000000-0000-0000-0000-000000000002', 'US2019002CAPE', 'Cape Girardeau Converting Plant', 'PLANT_CMT', 1, 'US', 'Missouri', 'USMSY', 2.10, 20, 0.990, NULL, false),
  ('10000000-0000-0000-0000-000000000003', 'US2019003IOWA', 'Iowa City Beauty & Oral Plant', 'PLANT_CMT', 1, 'US', 'Iowa', 'USCHI', 2.00, 19, 0.990, NULL, false),
  ('10000000-0000-0000-0000-000000000004', 'PH2020004CABU', 'Cabuyao APAC Manufacturing Hub', 'PLANT_CMT', 1, 'PH', 'Laguna', 'PHMNL', 3.40, 46, 0.970, NULL, false);

INSERT INTO public.product_skus (
  id, sku_code, brand, name, category, annual_revenue_m, launch_quarter, compliance_claims
) VALUES
  ('90000000-0000-0000-0000-000000000001', 'PG-TIDE-PODS-81', 'Tide', 'Tide PODS Ultra OXI (81ct)', 'Fabric Care', 128.00, 'Q3 2027', ARRAY['RSPO MB', 'ISCC PLUS', 'EPA Safer Choice']),
  ('90000000-0000-0000-0000-000000000002', 'PG-PAMP-SWAD-N1', 'Pampers', 'Pampers Swaddlers Newborn', 'Baby Care', 112.00, 'Q2 2027', ARRAY['FSC', 'OEKO-TEX 100', 'ISO 22716']),
  ('90000000-0000-0000-0000-000000000003', 'PG-HNS-CLN-400', 'Head & Shoulders', 'Classic Clean Shampoo (400mL)', 'Hair Care', 74.00, 'Q3 2027', ARRAY['RSPO MB', 'ISO 22716', 'ISCC PLUS']),
  ('90000000-0000-0000-0000-000000000004', 'PG-BNTY-SAS-12', 'Bounty', 'Bounty Select-A-Size (12 Mega)', 'Family Care', 62.00, 'Q2 2027', ARRAY['FSC', 'SMETA']),
  ('90000000-0000-0000-0000-000000000005', 'PG-ORLB-PRO-RF', 'Oral-B', 'CrossAction Brush Refill Heads', 'Oral Care', 44.00, 'Q4 2027', ARRAY['ISO 13485', 'ISCC PLUS']);

INSERT INTO public.supply_edges (
  src_facility_id, dst_facility_id, material_name, material_category,
  volume_share, is_sole_source, substitution_weeks, evidence_type, confidence_score
) VALUES
  -- T3 -> T2
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'RSPO Palm Kernel Fatty Alcohols', 'RAW_FEEDSTOCK', 0.8500, true, 12, 'RSPO_TC', 0.930),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'Glacial Acrylic Acid Monomer', 'RAW_FEEDSTOCK', 0.9000, true, 14, 'COA_PDF', 0.950),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000004', 'PVA Film Base Polymer', 'RAW_FEEDSTOCK', 0.6500, false, 9, 'COA_PDF', 0.920),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000005', 'Certified Eucalyptus Hardwood Chips', 'RAW_FEEDSTOCK', 0.8000, false, 8, 'FSC_COC', 0.940),
  ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000003', 'Synthetic Citral & Menthol Base', 'RAW_FEEDSTOCK', 0.7500, false, 6, 'COA_PDF', 0.960),

  -- T2 -> T1 (Hidden CPG Diamonds!)
  -- Pasir Gudang Oleochemicals feeds 3 Tier-1 P&G Plants!
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Alcohol Ethoxylate Surfactant Blend', 'SURFACTANT', 0.8000, true, 14, 'RSPO_TC', 0.880),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'Sodium Laureth Sulfate (SLES)', 'SURFACTANT', 0.7500, true, 12, 'BOM', 0.830),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000004', 'APAC SLES & Cocamidopropyl Betaine', 'SURFACTANT', 0.9000, true, 12, 'RSPO_TC', 0.890),

  -- Himeji SAP feeds both Pampers plants (Sole Source!)
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'High-Retention SAP Absorbent Core', 'POLYMER_SAP', 0.9500, true, 16, 'COA_PDF', 0.910),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000004', 'APAC SAP Absorbent Granules', 'POLYMER_SAP', 1.0000, true, 16, 'COA_PDF', 0.900),

  -- Grasse Aroma feeds Lima & Iowa City
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'Micro-Encapsulated Fresh Scent Oil', 'FRAGRANCE', 0.7000, false, 10, 'COA_PDF', 0.920),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'Classic Clean Menthol Fragrance', 'FRAGRANCE', 0.6500, false, 8, 'COA_PDF', 0.930),

  -- Jurong Island PCR Resin & Film feeds 3 Tier-1 Plants!
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 'Water-Soluble PVA Pod Film', 'PACKAGING_RESIN', 0.8500, true, 10, 'BOM', 0.850),
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000003', 'PCR HDPE Bottles & Blister Resin', 'PACKAGING_RESIN', 0.7000, false, 7, 'COA_PDF', 0.900),
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004', 'APAC PCR HDPE Shampoo Bottles', 'PACKAGING_RESIN', 0.8000, false, 6, 'COA_PDF', 0.910),

  -- Arauco BioPulp feeds Cape Girardeau & Cabuyao
  ('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000002', 'FSC Bleached Fluff & Towel Pulp', 'PULP_FIBER', 0.7500, false, 8, 'FSC_COC', 0.950),
  ('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000004', 'FSC Baby Diaper Fluff Pulp', 'PULP_FIBER', 0.6500, false, 8, 'FSC_COC', 0.940),

  -- Suzhou Precision feeds Iowa City Oral-B
  ('20000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000003', 'Angled Nylon 6.12 Bristle Heads', 'PRECISION_PART', 0.9500, true, 15, 'BOM', 0.790);

INSERT INTO public.sku_manufacturing_links (facility_id, sku_id, volume_share, revenue_at_risk_m) VALUES
  ('10000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000001', 1.0000, 128.00),
  ('10000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000002', 0.7000, 78.40),
  ('10000000-0000-0000-0000-000000000004', '90000000-0000-0000-0000-000000000002', 0.3000, 33.60),
  ('10000000-0000-0000-0000-000000000003', '90000000-0000-0000-0000-000000000003', 0.6000, 44.40),
  ('10000000-0000-0000-0000-000000000004', '90000000-0000-0000-0000-000000000003', 0.4000, 29.60),
  ('10000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000004', 1.0000, 62.00),
  ('10000000-0000-0000-0000-000000000003', '90000000-0000-0000-0000-000000000005', 1.0000, 44.00);

INSERT INTO public.certifications (
  facility_id, standard, cert_number, issuing_body, scope_summary, expires_at, verification_status, source_label
) VALUES
  ('30000000-0000-0000-0000-000000000001', 'RSPO MB', 'CU-RSPO-SCC-814209', 'Control Union', 'Palm Kernel Oil Mass Balance Refining', '2027-08-18', 'VERIFIED', 'RSPO TC PDF'),
  ('30000000-0000-0000-0000-000000000002', 'ISO 9001', 'DNV-KR-9001-442', 'DNV', 'Petrochemical Acrylic Monomer Quality', '2027-10-12', 'VERIFIED', 'COA PDF'),
  ('30000000-0000-0000-0000-000000000003', 'FSC', 'FSC-C091422', 'SGS Brazil', 'FSC 100% Hardwood Pulpwood Forestry', '2027-09-01', 'VERIFIED', 'FSC CoC PDF'),
  ('30000000-0000-0000-0000-000000000004', 'ISO 22716', 'BV-BE-22716-771', 'Bureau Veritas', 'Cosmetic Fragrance Ingredient GMP', '2027-11-15', 'VERIFIED', 'Audit PDF'),

  -- Critical / Expiring Tier-2 Certs!
  ('20000000-0000-0000-0000-000000000001', 'RSPO MB', 'RSPO-MY-2025-4410', 'BSI Malaysia', 'Fatty Alcohol Ethoxylates & SLES Mass Balance', '2027-01-12', 'VERIFIED', 'RSPO TC PDF'),
  ('20000000-0000-0000-0000-000000000001', 'ISO 22716', 'ISO22716-MY-883', 'SIRIM QAS', 'Personal Care Surfactant GMP', '2026-12-01', 'VERIFIED', 'Audit PDF'),
  ('20000000-0000-0000-0000-000000000002', 'OEKO-TEX 100', 'OTX-JP-2026-991', 'Nissenken', 'Baby-Safe Super Absorbent Core Polymer (Class I)', '2027-09-20', 'VERIFIED', 'OEKO-TEX PDF'),
  ('20000000-0000-0000-0000-000000000003', 'ISO 22716', 'AFNOR-FR-22716-19', 'AFNOR', 'Cosmetic & Laundry Fragrance GMP', '2027-02-06', 'VERIFIED', 'Audit PDF'),
  ('20000000-0000-0000-0000-000000000004', 'ISCC PLUS', 'ISCC-PLUS-SG-7041', 'TUV SUD', 'Circular PCR HDPE Resin & PVA Film Mass Balance', '2027-01-07', 'VERIFIED', 'ISCC PDF'),
  ('20000000-0000-0000-0000-000000000005', 'FSC', 'FSC-C114908', 'Preferred by Nature', 'FSC Mix Credit Bleached Fluff & Tissue Pulp', '2027-08-30', 'VERIFIED', 'FSC CoC PDF'),
  ('20000000-0000-0000-0000-000000000006', 'ISO 13485', 'TUV-CN-13485-552', 'TUV Rheinland', 'Oral Care Medical-Grade Brush Head Molding', '2027-01-29', 'VERIFIED', 'Audit PDF'),

  -- Tier-1 P&G Plant Certs
  ('10000000-0000-0000-0000-000000000001', 'EPA Safer Choice', 'EPA-SC-US-1044', 'US EPA', 'Fabric Care Detergent Formulation Plant', '2028-03-01', 'VERIFIED', 'Registry Sync'),
  ('10000000-0000-0000-0000-000000000002', 'SMETA', 'SEDEX-US-88201', 'Intertek', '4-Pillar Ethical & Environmental Converting Audit', '2027-10-01', 'VERIFIED', 'Audit PDF'),
  ('10000000-0000-0000-0000-000000000003', 'ISO 13485', 'UL-US-13485-309', 'UL Solutions', 'Oral-B & Hair Care GMP Manufacturing', '2027-12-15', 'VERIFIED', 'Audit PDF'),
  ('10000000-0000-0000-0000-000000000004', 'ISO 22716', 'SGS-PH-22716-812', 'SGS Philippines', 'APAC Baby & Hair Care GMP Hub', '2027-07-30', 'VERIFIED', 'Audit PDF');

INSERT INTO public.extraction_documents (
  id, user_id, is_shared, file_name, doc_type, status, overall_confidence, summary,
  extracted_fields, entity_match, target_facility_id, apply_action
) VALUES
  (
    '70000000-0000-0000-0000-000000000001',
    'system_seed',
    true,
    'BSI-RSPO-2027_Pasir_Gudang_Oleochemicals_Renewal.pdf',
    'RSPO_CERT',
    'NEEDS_REVIEW',
    0.910,
    'Renews RSPO Mass Balance & ISO 22716 GMP for Pasir Gudang Oleochemicals through Jan 2028 and verifies surfactant lot shipments to Lima & Iowa City.',
    '[
      {"label": "Certificate #", "value": "RSPO-MY-2027-4410-R2 (BSI Malaysia)", "confidence": 0.97},
      {"label": "Facility", "value": "Pasir Gudang Oleochemicals Bhd — Johor, Malaysia", "confidence": 0.93},
      {"label": "Renewed RSPO MB", "value": "Valid thru 2028-01-12 (Fatty Alcohols & SLES)", "confidence": 0.92},
      {"label": "Renewed ISO 22716", "value": "Valid thru 2027-12-01 (Personal Care GMP)", "confidence": 0.87},
      {"label": "Linked P&G Buyers", "value": "Lima Fabric Care Plant (US), Iowa City Beauty Plant (US)", "confidence": 0.89}
    ]'::jsonb,
    '{"extractedName": "Pasir Gudang Oleochemicals Bhd", "matchedLabel": "Pasir Gudang Oleochemicals Bhd", "osId": "MY2020512PASI", "trgmScore": 0.94, "geoDistKm": 0.3}'::jsonb,
    '20000000-0000-0000-0000-000000000001',
    '{"renewCerts": [{"standard": "RSPO MB", "cert_number": "RSPO-MY-2027-4410-R2", "expires_at": "2028-01-12"}, {"standard": "ISO 22716", "cert_number": "ISO22716-MY-883-R2", "expires_at": "2027-12-01"}], "newConfidence": 0.96}'::jsonb
  ),
  (
    '70000000-0000-0000-0000-000000000002',
    'system_seed',
    true,
    'TUV_ISCC_PLUS_2027_Jurong_Island_PCR_Resin.pdf',
    'ISCC_PLUS',
    'NEEDS_REVIEW',
    0.890,
    'Extends ISCC PLUS circular PCR HDPE resin & water-soluble PVA pod film certification for Jurong Island through Jan 2028.',
    '[
      {"label": "Certificate #", "value": "ISCC-PLUS-SG-7041-2027 (TUV SUD)", "confidence": 0.96},
      {"label": "Certified Site", "value": "Jurong Island PCR Resin & Film Pte Ltd — Singapore", "confidence": 0.90},
      {"label": "Covered Materials", "value": "Circular PCR HDPE Bottles, Water-Soluble PVA Film", "confidence": 0.91},
      {"label": "Valid Until", "value": "2028-01-07", "confidence": 0.95}
    ]'::jsonb,
    '{"extractedName": "Jurong Island PCR Resin & Film Pte Ltd", "matchedLabel": "Jurong Island PCR Resin & Film", "osId": "SG2022908JURO", "trgmScore": 0.91, "geoDistKm": 0.2}'::jsonb,
    '20000000-0000-0000-0000-000000000004',
    '{"renewCerts": [{"standard": "ISCC PLUS", "cert_number": "ISCC-PLUS-SG-7041-2027", "expires_at": "2028-01-07"}], "newConfidence": 0.96}'::jsonb
  ),
  (
    '70000000-0000-0000-0000-000000000003',
    'system_seed',
    true,
    'FSC-C114908_Arauco_BioPulp_CoC_2027.pdf',
    'FSC_COC',
    'APPROVED',
    0.970,
    'Auto-committed (confidence >= 0.92 + exact OS ID match). Verified FSC Mix Credit fluff & towel pulp chain of custody.',
    '[
      {"label": "Certificate #", "value": "FSC-C114908 (Preferred by Nature)", "confidence": 0.98},
      {"label": "Facility", "value": "Arauco BioPulp Mill — Biobio, Chile", "confidence": 0.97},
      {"label": "Valid Until", "value": "2027-08-30", "confidence": 0.98}
    ]'::jsonb,
    '{"extractedName": "Arauco BioPulp Mill", "matchedLabel": "Arauco BioPulp Mill", "osId": "CL2021227ARAU", "trgmScore": 0.99, "geoDistKm": 0.0}'::jsonb,
    '20000000-0000-0000-0000-000000000005',
    '{}'::jsonb
  );
