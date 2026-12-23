-- Expand P&G Pilot Portfolio: Add Gillette, Olay, and Dawn across 5 additional facilities

INSERT INTO public.facilities (
  id, os_id, name, facility_type, tier, country_iso2, admin_region,
  export_port, water_stress, geo_risk, ai_confidence, backup_name, backup_qualified
) VALUES
  ('30000000-0000-0000-0000-000000000005', 'SE2021509SAND', 'Sandviken Strip Steel', 'RAW_FEEDSTOCK', 3, 'SE', 'Gavleborg', 'SEGOT', 1.40, 16, 0.960, 'Hitachi Specialty Steel (JP)', false),
  ('30000000-0000-0000-0000-000000000006', 'JP2022318KYOT', 'Kyoto Bio-Fermentation Lab', 'RAW_FEEDSTOCK', 3, 'JP', 'Kyoto', 'JPOSA', 2.50, 38, 0.910, 'Zurich Amino Substrates (CH)', true),
  ('20000000-0000-0000-0000-000000000007', 'DE2019705SOLI', 'Solingen Precision Blades', 'PRECISION_MOLDING', 2, 'DE', 'North Rhine-Westphalia', 'DEHAM', 2.20, 21, 0.940, NULL, false),
  ('20000000-0000-0000-0000-000000000008', 'JP2021883OSAK', 'Osaka Peptide BioLab', 'SURFACTANT_CHEM', 2, 'JP', 'Osaka', 'JPOSA', 2.70, 41, 0.860, 'Basel DermaActives AG (CH)', false),
  ('10000000-0000-0000-0000-000000000005', 'US2018005BOST', 'South Boston Grooming Plant', 'PLANT_CMT', 1, 'US', 'Massachusetts', 'USBOS', 1.90, 17, 0.990, NULL, false)
ON CONFLICT (os_id) DO NOTHING;

INSERT INTO public.product_skus (
  id, sku_code, brand, name, category, annual_revenue_m, launch_quarter, compliance_claims
) VALUES
  ('90000000-0000-0000-0000-000000000006', 'PG-GILL-FUS5-8', 'Gillette', 'Fusion5 ProGlide Cartridges (8ct)', 'Grooming', 118.00, 'Q3 2027', ARRAY['ISO 9001', 'ISO 14001', 'ISCC PLUS']),
  ('90000000-0000-0000-0000-000000000007', 'PG-OLAY-REGN-50', 'Olay', 'Regenerist Micro-Sculpting Cream', 'Skin Care', 86.00, 'Q2 2027', ARRAY['ISO 22716', 'RSPO MB', 'ISCC PLUS']),
  ('90000000-0000-0000-0000-000000000008', 'PG-DAWN-PLAT-16', 'Dawn', 'Platinum Powerwash Dish Spray', 'Home Care', 64.00, 'Q3 2027', ARRAY['RSPO MB', 'EPA Safer Choice', 'ISCC PLUS'])
ON CONFLICT (sku_code) DO NOTHING;

INSERT INTO public.supply_edges (
  src_facility_id, dst_facility_id, material_name, material_category,
  volume_share, is_sole_source, substitution_weeks, evidence_type, confidence_score
) VALUES
  ('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000007', 'Martensitic Razor Strip Steel', 'RAW_FEEDSTOCK', 0.9500, true, 18, 'COA_PDF', 0.960),
  ('30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000008', 'Bio-Fermented Niacinamide Base', 'RAW_FEEDSTOCK', 0.8500, false, 10, 'COA_PDF', 0.910),
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000005', 'ISCC Recycled Blister & Tray Resin', 'PACKAGING_RESIN', 0.6000, false, 6, 'COA_PDF', 0.890),
  ('20000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000005', 'Micro-Molded Razor Pivot Housings', 'PRECISION_PART', 0.7000, true, 14, 'BOM', 0.770),
  ('20000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000005', 'DLC-Coated 5-Blade Steel Edges', 'PRECISION_PART', 1.0000, true, 20, 'COA_PDF', 0.940),
  ('20000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000003', 'Amino-Peptide II & B3 Complex', 'SURFACTANT', 0.9000, true, 14, 'COA_PDF', 0.860),
  ('20000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000004', 'APAC Olay Regenerist Active Premix', 'SURFACTANT', 0.8500, true, 14, 'COA_PDF', 0.850)
ON CONFLICT DO NOTHING;

INSERT INTO public.sku_manufacturing_links (facility_id, sku_id, volume_share, revenue_at_risk_m) VALUES
  ('10000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000008', 1.0000, 64.00),
  ('10000000-0000-0000-0000-000000000003', '90000000-0000-0000-0000-000000000007', 0.6500, 55.90),
  ('10000000-0000-0000-0000-000000000004', '90000000-0000-0000-0000-000000000007', 0.3500, 30.10),
  ('10000000-0000-0000-0000-000000000005', '90000000-0000-0000-0000-000000000006', 1.0000, 118.00)
ON CONFLICT DO NOTHING;

INSERT INTO public.certifications (
  facility_id, standard, cert_number, issuing_body, scope_summary, expires_at, verification_status, source_label
) VALUES
  ('30000000-0000-0000-0000-000000000005', 'ISO 14001', 'DNV-SE-14001-618', 'DNV Sweden', 'Precision Specialty Strip Steel Environmental Mgmt', '2027-11-30', 'VERIFIED', 'Audit PDF'),
  ('30000000-0000-0000-0000-000000000006', 'ISO 22716', 'JQA-JP-22716-210', 'JQA Japan', 'Bio-Fermented Cosmetic Substrate GMP', '2027-09-10', 'VERIFIED', 'COA PDF'),
  ('20000000-0000-0000-0000-000000000007', 'ISO 9001', 'TUV-DE-9001-8890', 'TUV NORD', 'DLC-Coated Razor Blade Grinding & Metallurgy', '2028-02-15', 'VERIFIED', 'Audit PDF'),
  ('20000000-0000-0000-0000-000000000008', 'ISO 22716', 'JQA-OSK-22716-409', 'JQA Japan', 'Olay Amino-Peptide & Niacinamide Active Complex GMP', '2027-01-18', 'VERIFIED', 'COA PDF'),
  ('10000000-0000-0000-0000-000000000005', 'ISO 14001', 'BSI-US-14001-502', 'BSI Americas', 'South Boston Grooming Blade Assembly & EHS', '2027-11-20', 'VERIFIED', 'Audit PDF')
ON CONFLICT (facility_id, standard) DO NOTHING;
