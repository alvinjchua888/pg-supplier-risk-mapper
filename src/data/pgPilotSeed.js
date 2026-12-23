export const PG_PILOT_SEED = {
  facilities: [
    // Tier 3: Raw Feedstocks & Origins (6 facilities)
    {
      id: 'T3-PALM',
      osId: 'MY2021401SABA',
      name: 'Sabah Palm Kernel Refinery',
      facilityType: 'RAW_FEEDSTOCK',
      tier: 3,
      countryIso2: 'MY',
      adminRegion: 'Sabah',
      exportPort: 'MYBKI',
      waterStress: 2.8,
      geoRisk: 48,
      aiConfidence: 0.93,
      backupName: 'Sumatra RSPO Mill (ID)',
      backupQualified: true,
      isPublic: true
    },
    {
      id: 'T3-ACRY',
      osId: 'KR2020882ULSA',
      name: 'Ulsan Petrochemical Acrylics',
      facilityType: 'RAW_FEEDSTOCK',
      tier: 3,
      countryIso2: 'KR',
      adminRegion: 'Ulsan',
      exportPort: 'KRUSN',
      waterStress: 2.4,
      geoRisk: 34,
      aiConfidence: 0.95,
      backupName: 'Houston Monomer Complex (US)',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T3-EUCA',
      osId: 'BR2022119BAHI',
      name: 'Bahia Eucalyptus Plantations',
      facilityType: 'RAW_FEEDSTOCK',
      tier: 3,
      countryIso2: 'BR',
      adminRegion: 'Bahia',
      exportPort: 'BRSSA',
      waterStress: 3.6,
      geoRisk: 42,
      aiConfidence: 0.94,
      backupName: 'Uruguay FSC Forestry (UY)',
      backupQualified: true,
      isPublic: true
    },
    {
      id: 'T3-CITR',
      osId: 'BE2021774ANTW',
      name: 'Antwerp Specialty Citral',
      facilityType: 'RAW_FEEDSTOCK',
      tier: 3,
      countryIso2: 'BE',
      adminRegion: 'Antwerp',
      exportPort: 'BEANR',
      waterStress: 3.1,
      geoRisk: 22,
      aiConfidence: 0.96,
      backupName: 'Ludwigshafen Aroma Chem (DE)',
      backupQualified: true,
      isPublic: true
    },
    {
      id: 'T3-STEL',
      osId: 'SE2021509SAND',
      name: 'Sandviken Strip Steel',
      facilityType: 'RAW_FEEDSTOCK',
      tier: 3,
      countryIso2: 'SE',
      adminRegion: 'Gavleborg',
      exportPort: 'SEGOT',
      waterStress: 1.4,
      geoRisk: 16,
      aiConfidence: 0.96,
      backupName: 'Hitachi Specialty Steel (JP)',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T3-BIOF',
      osId: 'JP2022318KYOT',
      name: 'Kyoto Bio-Fermentation Lab',
      facilityType: 'RAW_FEEDSTOCK',
      tier: 3,
      countryIso2: 'JP',
      adminRegion: 'Kyoto',
      exportPort: 'JPOSA',
      waterStress: 2.5,
      geoRisk: 38,
      aiConfidence: 0.91,
      backupName: 'Zurich Amino Substrates (CH)',
      backupQualified: true,
      isPublic: true
    },

    // Tier 2: Surfactants, SAP Polymers, Fragrances, PCR Resin & Film, Pulp, Blades, Peptides, Precision Parts (8 facilities)
    {
      id: 'T2-OLEO',
      osId: 'MY2020512PASI',
      name: 'Pasir Gudang Oleochemicals',
      facilityType: 'SURFACTANT_CHEM',
      tier: 2,
      countryIso2: 'MY',
      adminRegion: 'Johor',
      exportPort: 'MYPGU',
      waterStress: 3.9,
      geoRisk: 56,
      aiConfidence: 0.87,
      backupName: 'Rotterdam BioSurfactants BV (NL)',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T2-SAP',
      osId: 'JP2019334HIME',
      name: 'Himeji SuperAbsorbent KK',
      facilityType: 'POLYMER_SAP',
      tier: 2,
      countryIso2: 'JP',
      adminRegion: 'Hyogo',
      exportPort: 'JPUKB',
      waterStress: 2.9,
      geoRisk: 45,
      aiConfidence: 0.91,
      backupName: '',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T2-FRAG',
      osId: 'FR2021602GRAS',
      name: 'Grasse Aroma & Fragrances',
      facilityType: 'FRAGRANCE_HOUSE',
      tier: 2,
      countryIso2: 'FR',
      adminRegion: 'Provence',
      exportPort: 'FRMRS',
      waterStress: 3.7,
      geoRisk: 26,
      aiConfidence: 0.92,
      backupName: 'Holzminden Scent Works (DE)',
      backupQualified: true,
      isPublic: true
    },
    {
      id: 'T2-RESN',
      osId: 'SG2022908JURO',
      name: 'Jurong Island PCR & Film',
      facilityType: 'RESIN_PACKAGING',
      tier: 2,
      countryIso2: 'SG',
      adminRegion: 'Jurong Island',
      exportPort: 'SGSIN',
      waterStress: 4.5,
      geoRisk: 32,
      aiConfidence: 0.88,
      backupName: 'Antwerp Circular Polymers (BE)',
      backupQualified: true,
      isPublic: true
    },
    {
      id: 'T2-PULP',
      osId: 'CL2021227ARAU',
      name: 'Arauco BioPulp Mill',
      facilityType: 'PULP_MILL',
      tier: 2,
      countryIso2: 'CL',
      adminRegion: 'Biobio',
      exportPort: 'CLCOR',
      waterStress: 4.4,
      geoRisk: 44,
      aiConfidence: 0.95,
      backupName: 'Kemi Nordic Pulp Oy (FI)',
      backupQualified: true,
      isPublic: true
    },
    {
      id: 'T2-BRST',
      osId: 'CN2020449SUZH',
      name: 'Suzhou Precision Moldings',
      facilityType: 'PRECISION_MOLDING',
      tier: 2,
      countryIso2: 'CN',
      adminRegion: 'Jiangsu',
      exportPort: 'CNSHA',
      waterStress: 4.3,
      geoRisk: 68,
      aiConfidence: 0.79,
      backupName: '',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T2-BLAD',
      osId: 'DE2019705SOLI',
      name: 'Solingen Precision Blades',
      facilityType: 'PRECISION_MOLDING',
      tier: 2,
      countryIso2: 'DE',
      adminRegion: 'North Rhine-Westphalia',
      exportPort: 'DEHAM',
      waterStress: 2.2,
      geoRisk: 21,
      aiConfidence: 0.94,
      backupName: '',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T2-PEPT',
      osId: 'JP2021883OSAK',
      name: 'Osaka Peptide BioLab',
      facilityType: 'SURFACTANT_CHEM',
      tier: 2,
      countryIso2: 'JP',
      adminRegion: 'Osaka',
      exportPort: 'JPOSA',
      waterStress: 2.7,
      geoRisk: 41,
      aiConfidence: 0.86,
      backupName: 'Basel DermaActives AG (CH)',
      backupQualified: false,
      isPublic: true
    },

    // Tier 1: P&G Manufacturing & Converting Plants (5 facilities)
    {
      id: 'T1-LIMA',
      osId: 'US2019001LIMA',
      name: 'Lima Fabric & Home Plant',
      facilityType: 'PLANT_CMT',
      tier: 1,
      countryIso2: 'US',
      adminRegion: 'Ohio',
      exportPort: 'USCLE',
      waterStress: 1.8,
      geoRisk: 18,
      aiConfidence: 0.99,
      backupName: '',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T1-CAPE',
      osId: 'US2019002CAPE',
      name: 'Cape Girardeau Plant',
      facilityType: 'PLANT_CMT',
      tier: 1,
      countryIso2: 'US',
      adminRegion: 'Missouri',
      exportPort: 'USMSY',
      waterStress: 2.1,
      geoRisk: 20,
      aiConfidence: 0.99,
      backupName: '',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T1-IOWA',
      osId: 'US2019003IOWA',
      name: 'Iowa City Beauty & Oral',
      facilityType: 'PLANT_CMT',
      tier: 1,
      countryIso2: 'US',
      adminRegion: 'Iowa',
      exportPort: 'USCHI',
      waterStress: 2.0,
      geoRisk: 19,
      aiConfidence: 0.99,
      backupName: '',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T1-CABU',
      osId: 'PH2020004CABU',
      name: 'Cabuyao APAC Plant',
      facilityType: 'PLANT_CMT',
      tier: 1,
      countryIso2: 'PH',
      adminRegion: 'Laguna',
      exportPort: 'PHMNL',
      waterStress: 3.4,
      geoRisk: 46,
      aiConfidence: 0.97,
      backupName: '',
      backupQualified: false,
      isPublic: true
    },
    {
      id: 'T1-BOST',
      osId: 'US2018005BOST',
      name: 'South Boston Grooming Plant',
      facilityType: 'PLANT_CMT',
      tier: 1,
      countryIso2: 'US',
      adminRegion: 'Massachusetts',
      exportPort: 'USBOS',
      waterStress: 1.9,
      geoRisk: 17,
      aiConfidence: 0.99,
      backupName: '',
      backupQualified: false,
      isPublic: true
    }
  ],

  productSkus: [
    {
      id: 'SKU-TIDE',
      skuCode: 'PG-TIDE-PODS-81',
      brand: 'Tide',
      name: 'Tide PODS Ultra OXI (81ct)',
      category: 'Fabric Care',
      annualRevenueM: 128.0,
      launchQuarter: 'Q3 2027',
      complianceClaims: ['RSPO MB', 'ISCC PLUS', 'EPA Safer Choice'],
      isPublic: true
    },
    {
      id: 'SKU-GILL',
      skuCode: 'PG-GILL-FUS5-8',
      brand: 'Gillette',
      name: 'Fusion5 ProGlide Cartridges (8ct)',
      category: 'Grooming',
      annualRevenueM: 118.0,
      launchQuarter: 'Q3 2027',
      complianceClaims: ['ISO 9001', 'ISO 14001', 'ISCC PLUS'],
      isPublic: true
    },
    {
      id: 'SKU-PAMP',
      skuCode: 'PG-PAMP-SWAD-N1',
      brand: 'Pampers',
      name: 'Pampers Swaddlers Newborn',
      category: 'Baby Care',
      annualRevenueM: 112.0,
      launchQuarter: 'Q2 2027',
      complianceClaims: ['FSC', 'OEKO-TEX 100', 'ISO 22716'],
      isPublic: true
    },
    {
      id: 'SKU-OLAY',
      skuCode: 'PG-OLAY-REGN-50',
      brand: 'Olay',
      name: 'Regenerist Micro-Sculpting Cream',
      category: 'Skin Care',
      annualRevenueM: 86.0,
      launchQuarter: 'Q2 2027',
      complianceClaims: ['ISO 22716', 'RSPO MB', 'ISCC PLUS'],
      isPublic: true
    },
    {
      id: 'SKU-HNS',
      skuCode: 'PG-HNS-CLN-400',
      brand: 'Head & Shoulders',
      name: 'Classic Clean Shampoo (400mL)',
      category: 'Hair Care',
      annualRevenueM: 74.0,
      launchQuarter: 'Q3 2027',
      complianceClaims: ['RSPO MB', 'ISO 22716', 'ISCC PLUS'],
      isPublic: true
    },
    {
      id: 'SKU-DAWN',
      skuCode: 'PG-DAWN-PLAT-16',
      brand: 'Dawn',
      name: 'Platinum Powerwash Dish Spray',
      category: 'Home Care',
      annualRevenueM: 64.0,
      launchQuarter: 'Q3 2027',
      complianceClaims: ['RSPO MB', 'EPA Safer Choice', 'ISCC PLUS'],
      isPublic: true
    },
    {
      id: 'SKU-BNTY',
      skuCode: 'PG-BNTY-SAS-12',
      brand: 'Bounty',
      name: 'Bounty Select-A-Size (12 Mega)',
      category: 'Family Care',
      annualRevenueM: 62.0,
      launchQuarter: 'Q2 2027',
      complianceClaims: ['FSC', 'SMETA'],
      isPublic: true
    },
    {
      id: 'SKU-ORLB',
      skuCode: 'PG-ORLB-PRO-RF',
      brand: 'Oral-B',
      name: 'CrossAction Refill Heads',
      category: 'Oral Care',
      annualRevenueM: 44.0,
      launchQuarter: 'Q4 2027',
      complianceClaims: ['ISO 13485', 'ISCC PLUS'],
      isPublic: true
    }
  ],

  supplyEdges: [
    // T3 -> T2
    { id: 'E-1', edgeKind: 'SUPPLY', srcId: 'T3-PALM', dstId: 'T2-OLEO', materialName: 'RSPO Palm Kernel Fatty Alcohols', materialCategory: 'RAW_FEEDSTOCK', volumeShare: 0.85, isSoleSource: true, substitutionWeeks: 12, evidenceType: 'RSPO_TC', confidenceScore: 0.93, isPublic: true },
    { id: 'E-2', edgeKind: 'SUPPLY', srcId: 'T3-ACRY', dstId: 'T2-SAP', materialName: 'Glacial Acrylic Acid Monomer', materialCategory: 'RAW_FEEDSTOCK', volumeShare: 0.90, isSoleSource: true, substitutionWeeks: 14, evidenceType: 'COA_PDF', confidenceScore: 0.95, isPublic: true },
    { id: 'E-3', edgeKind: 'SUPPLY', srcId: 'T3-ACRY', dstId: 'T2-RESN', materialName: 'PVA Film Base Polymer', materialCategory: 'RAW_FEEDSTOCK', volumeShare: 0.65, isSoleSource: false, substitutionWeeks: 9, evidenceType: 'COA_PDF', confidenceScore: 0.92, isPublic: true },
    { id: 'E-4', edgeKind: 'SUPPLY', srcId: 'T3-EUCA', dstId: 'T2-PULP', materialName: 'Certified Eucalyptus Chips', materialCategory: 'RAW_FEEDSTOCK', volumeShare: 0.80, isSoleSource: false, substitutionWeeks: 8, evidenceType: 'FSC_COC', confidenceScore: 0.94, isPublic: true },
    { id: 'E-5', edgeKind: 'SUPPLY', srcId: 'T3-CITR', dstId: 'T2-FRAG', materialName: 'Synthetic Citral & Menthol Base', materialCategory: 'RAW_FEEDSTOCK', volumeShare: 0.75, isSoleSource: false, substitutionWeeks: 6, evidenceType: 'COA_PDF', confidenceScore: 0.96, isPublic: true },
    { id: 'E-19', edgeKind: 'SUPPLY', srcId: 'T3-STEL', dstId: 'T2-BLAD', materialName: 'Martensitic Razor Strip Steel', materialCategory: 'RAW_FEEDSTOCK', volumeShare: 0.95, isSoleSource: true, substitutionWeeks: 18, evidenceType: 'COA_PDF', confidenceScore: 0.96, isPublic: true },
    { id: 'E-20', edgeKind: 'SUPPLY', srcId: 'T3-BIOF', dstId: 'T2-PEPT', materialName: 'Bio-Fermented Niacinamide Base', materialCategory: 'RAW_FEEDSTOCK', volumeShare: 0.85, isSoleSource: false, substitutionWeeks: 10, evidenceType: 'COA_PDF', confidenceScore: 0.91, isPublic: true },

    // T2 -> T1 (Hidden CPG Diamonds)
    // Pasir Gudang Oleochemicals feeds 3 Tier-1 P&G Plants (Tide + Dawn + H&S + Olay!)
    { id: 'E-6', edgeKind: 'SUPPLY', srcId: 'T2-OLEO', dstId: 'T1-LIMA', materialName: 'Alcohol Ethoxylate & Dish Surfactant', materialCategory: 'SURFACTANT', volumeShare: 0.82, isSoleSource: true, substitutionWeeks: 14, evidenceType: 'RSPO_TC', confidenceScore: 0.88, isPublic: true },
    { id: 'E-7', edgeKind: 'SUPPLY', srcId: 'T2-OLEO', dstId: 'T1-IOWA', materialName: 'SLES & Cosmetic Emulsifier Esters', materialCategory: 'SURFACTANT', volumeShare: 0.75, isSoleSource: true, substitutionWeeks: 12, evidenceType: 'BOM', confidenceScore: 0.83, isPublic: true },
    { id: 'E-8', edgeKind: 'SUPPLY', srcId: 'T2-OLEO', dstId: 'T1-CABU', materialName: 'APAC SLES & Betaine Blend', materialCategory: 'SURFACTANT', volumeShare: 0.90, isSoleSource: true, substitutionWeeks: 12, evidenceType: 'RSPO_TC', confidenceScore: 0.89, isPublic: true },

    // Himeji SAP feeds both Pampers plants (Sole Source!)
    { id: 'E-9', edgeKind: 'SUPPLY', srcId: 'T2-SAP', dstId: 'T1-CAPE', materialName: 'High-Retention SAP Core Polymer', materialCategory: 'POLYMER_SAP', volumeShare: 0.95, isSoleSource: true, substitutionWeeks: 16, evidenceType: 'COA_PDF', confidenceScore: 0.91, isPublic: true },
    { id: 'E-10', edgeKind: 'SUPPLY', srcId: 'T2-SAP', dstId: 'T1-CABU', materialName: 'APAC SAP Absorbent Granules', materialCategory: 'POLYMER_SAP', volumeShare: 1.0, isSoleSource: true, substitutionWeeks: 16, evidenceType: 'COA_PDF', confidenceScore: 0.90, isPublic: true },

    // Grasse Aroma feeds Lima & Iowa City
    { id: 'E-11', edgeKind: 'SUPPLY', srcId: 'T2-FRAG', dstId: 'T1-LIMA', materialName: 'Micro-Encapsulated Fresh Scent', materialCategory: 'FRAGRANCE', volumeShare: 0.70, isSoleSource: false, substitutionWeeks: 10, evidenceType: 'COA_PDF', confidenceScore: 0.92, isPublic: true },
    { id: 'E-12', edgeKind: 'SUPPLY', srcId: 'T2-FRAG', dstId: 'T1-IOWA', materialName: 'Fine Skin & Hair Care Fragrance', materialCategory: 'FRAGRANCE', volumeShare: 0.65, isSoleSource: false, substitutionWeeks: 8, evidenceType: 'COA_PDF', confidenceScore: 0.93, isPublic: true },

    // Jurong Island PCR Resin & Film feeds 4 Tier-1 Plants!
    { id: 'E-13', edgeKind: 'SUPPLY', srcId: 'T2-RESN', dstId: 'T1-LIMA', materialName: 'PVA Pod Film & Clear Spray Bottles', materialCategory: 'PACKAGING_RESIN', volumeShare: 0.85, isSoleSource: true, substitutionWeeks: 10, evidenceType: 'BOM', confidenceScore: 0.85, isPublic: true },
    { id: 'E-14', edgeKind: 'SUPPLY', srcId: 'T2-RESN', dstId: 'T1-IOWA', materialName: 'PCR HDPE Bottles & Cream Jars', materialCategory: 'PACKAGING_RESIN', volumeShare: 0.72, isSoleSource: false, substitutionWeeks: 7, evidenceType: 'COA_PDF', confidenceScore: 0.90, isPublic: true },
    { id: 'E-15', edgeKind: 'SUPPLY', srcId: 'T2-RESN', dstId: 'T1-CABU', materialName: 'APAC PCR HDPE Bottles & Jars', materialCategory: 'PACKAGING_RESIN', volumeShare: 0.80, isSoleSource: false, substitutionWeeks: 6, evidenceType: 'COA_PDF', confidenceScore: 0.91, isPublic: true },
    { id: 'E-21', edgeKind: 'SUPPLY', srcId: 'T2-RESN', dstId: 'T1-BOST', materialName: 'ISCC Recycled Blister & Tray Resin', materialCategory: 'PACKAGING_RESIN', volumeShare: 0.60, isSoleSource: false, substitutionWeeks: 6, evidenceType: 'COA_PDF', confidenceScore: 0.89, isPublic: true },

    // Arauco BioPulp feeds Cape Girardeau & Cabuyao
    { id: 'E-16', edgeKind: 'SUPPLY', srcId: 'T2-PULP', dstId: 'T1-CAPE', materialName: 'FSC Bleached Fluff & Towel Pulp', materialCategory: 'PULP_FIBER', volumeShare: 0.75, isSoleSource: false, substitutionWeeks: 8, evidenceType: 'FSC_COC', confidenceScore: 0.95, isPublic: true },
    { id: 'E-17', edgeKind: 'SUPPLY', srcId: 'T2-PULP', dstId: 'T1-CABU', materialName: 'FSC Baby Diaper Fluff Pulp', materialCategory: 'PULP_FIBER', volumeShare: 0.65, isSoleSource: false, substitutionWeeks: 8, evidenceType: 'FSC_COC', confidenceScore: 0.94, isPublic: true },

    // Suzhou Precision Moldings now spans BOTH Oral-B (Iowa City) and Gillette (South Boston)!
    { id: 'E-18', edgeKind: 'SUPPLY', srcId: 'T2-BRST', dstId: 'T1-IOWA', materialName: 'Angled Nylon 6.12 Bristle Heads', materialCategory: 'PRECISION_PART', volumeShare: 0.95, isSoleSource: true, substitutionWeeks: 15, evidenceType: 'BOM', confidenceScore: 0.79, isPublic: true },
    { id: 'E-22', edgeKind: 'SUPPLY', srcId: 'T2-BRST', dstId: 'T1-BOST', materialName: 'Micro-Molded Razor Pivot Housings', materialCategory: 'PRECISION_PART', volumeShare: 0.70, isSoleSource: true, substitutionWeeks: 14, evidenceType: 'BOM', confidenceScore: 0.77, isPublic: true },

    // Solingen Blades -> South Boston (Sole Source)
    { id: 'E-23', edgeKind: 'SUPPLY', srcId: 'T2-BLAD', dstId: 'T1-BOST', materialName: 'DLC-Coated 5-Blade Steel Edges', materialCategory: 'PRECISION_PART', volumeShare: 1.0, isSoleSource: true, substitutionWeeks: 20, evidenceType: 'COA_PDF', confidenceScore: 0.94, isPublic: true },

    // Osaka Peptide BioLab -> Iowa City & Cabuyao (Olay Regenerist)
    { id: 'E-24', edgeKind: 'SUPPLY', srcId: 'T2-PEPT', dstId: 'T1-IOWA', materialName: 'Amino-Peptide II & B3 Complex', materialCategory: 'SURFACTANT', volumeShare: 0.90, isSoleSource: true, substitutionWeeks: 14, evidenceType: 'COA_PDF', confidenceScore: 0.86, isPublic: true },
    { id: 'E-25', edgeKind: 'SUPPLY', srcId: 'T2-PEPT', dstId: 'T1-CABU', materialName: 'APAC Olay Regenerist Active Premix', materialCategory: 'SURFACTANT', volumeShare: 0.85, isSoleSource: true, substitutionWeeks: 14, evidenceType: 'COA_PDF', confidenceScore: 0.85, isPublic: true },

    // T1 -> SKUs (Manufacturing Allocation)
    { id: 'M-1', edgeKind: 'MANUFACTURE', srcId: 'T1-LIMA', dstId: 'SKU-TIDE', materialName: 'Tide PODS Packaging & Pods Line', materialCategory: 'FINISHED_GOOD', volumeShare: 1.0, isSoleSource: true, substitutionWeeks: 12, evidenceType: 'BOM', confidenceScore: 0.99, isPublic: true },
    { id: 'M-8', edgeKind: 'MANUFACTURE', srcId: 'T1-LIMA', dstId: 'SKU-DAWN', materialName: 'Dawn Powerwash Filling Line', materialCategory: 'FINISHED_GOOD', volumeShare: 1.0, isSoleSource: true, substitutionWeeks: 10, evidenceType: 'BOM', confidenceScore: 0.99, isPublic: true },
    { id: 'M-2', edgeKind: 'MANUFACTURE', srcId: 'T1-CAPE', dstId: 'SKU-PAMP', materialName: 'NA Diaper Converting Line', materialCategory: 'FINISHED_GOOD', volumeShare: 0.70, isSoleSource: false, substitutionWeeks: 10, evidenceType: 'BOM', confidenceScore: 0.99, isPublic: true },
    { id: 'M-3', edgeKind: 'MANUFACTURE', srcId: 'T1-CABU', dstId: 'SKU-PAMP', materialName: 'APAC Diaper Converting Line', materialCategory: 'FINISHED_GOOD', volumeShare: 0.30, isSoleSource: false, substitutionWeeks: 10, evidenceType: 'BOM', confidenceScore: 0.98, isPublic: true },
    { id: 'M-4', edgeKind: 'MANUFACTURE', srcId: 'T1-IOWA', dstId: 'SKU-HNS', materialName: 'NA Hair Care Blending Line', materialCategory: 'FINISHED_GOOD', volumeShare: 0.60, isSoleSource: false, substitutionWeeks: 8, evidenceType: 'BOM', confidenceScore: 0.99, isPublic: true },
    { id: 'M-5', edgeKind: 'MANUFACTURE', srcId: 'T1-CABU', dstId: 'SKU-HNS', materialName: 'APAC Hair Care Blending Line', materialCategory: 'FINISHED_GOOD', volumeShare: 0.40, isSoleSource: false, substitutionWeeks: 8, evidenceType: 'BOM', confidenceScore: 0.98, isPublic: true },
    { id: 'M-9', edgeKind: 'MANUFACTURE', srcId: 'T1-IOWA', dstId: 'SKU-OLAY', materialName: 'NA Olay Skin Care Emulsion Line', materialCategory: 'FINISHED_GOOD', volumeShare: 0.65, isSoleSource: false, substitutionWeeks: 10, evidenceType: 'BOM', confidenceScore: 0.99, isPublic: true },
    { id: 'M-10', edgeKind: 'MANUFACTURE', srcId: 'T1-CABU', dstId: 'SKU-OLAY', materialName: 'APAC Olay Regenerist Fill Line', materialCategory: 'FINISHED_GOOD', volumeShare: 0.35, isSoleSource: false, substitutionWeeks: 10, evidenceType: 'BOM', confidenceScore: 0.98, isPublic: true },
    { id: 'M-6', edgeKind: 'MANUFACTURE', srcId: 'T1-CAPE', dstId: 'SKU-BNTY', materialName: 'Paper Towel Converting Line', materialCategory: 'FINISHED_GOOD', volumeShare: 1.0, isSoleSource: true, substitutionWeeks: 10, evidenceType: 'BOM', confidenceScore: 0.99, isPublic: true },
    { id: 'M-7', edgeKind: 'MANUFACTURE', srcId: 'T1-IOWA', dstId: 'SKU-ORLB', materialName: 'Oral Care Assembly & Blister', materialCategory: 'FINISHED_GOOD', volumeShare: 1.0, isSoleSource: true, substitutionWeeks: 12, evidenceType: 'BOM', confidenceScore: 0.99, isPublic: true },
    { id: 'M-11', edgeKind: 'MANUFACTURE', srcId: 'T1-BOST', dstId: 'SKU-GILL', materialName: 'Gillette Cartridge Welding & Pack', materialCategory: 'FINISHED_GOOD', volumeShare: 1.0, isSoleSource: true, substitutionWeeks: 16, evidenceType: 'BOM', confidenceScore: 0.99, isPublic: true }
  ],

  certifications: [
    { id: 'C-1', facilityId: 'T3-PALM', standard: 'RSPO MB', certNumber: 'CU-RSPO-SCC-814209', issuingBody: 'Control Union', scopeSummary: 'Palm Kernel Oil Mass Balance Refining', expiresAt: '2027-08-18', verificationStatus: 'VERIFIED', sourceLabel: 'RSPO TC PDF', isPublic: true },
    { id: 'C-2', facilityId: 'T3-ACRY', standard: 'ISO 9001', certNumber: 'DNV-KR-9001-442', issuingBody: 'DNV', scopeSummary: 'Petrochemical Acrylic Monomer Quality', expiresAt: '2027-10-12', verificationStatus: 'VERIFIED', sourceLabel: 'COA PDF', isPublic: true },
    { id: 'C-3', facilityId: 'T3-EUCA', standard: 'FSC', certNumber: 'FSC-C091422', issuingBody: 'SGS Brazil', scopeSummary: 'FSC 100% Hardwood Pulpwood Forestry', expiresAt: '2027-09-01', verificationStatus: 'VERIFIED', sourceLabel: 'FSC CoC PDF', isPublic: true },
    { id: 'C-4', facilityId: 'T3-CITR', standard: 'ISO 22716', certNumber: 'BV-BE-22716-771', issuingBody: 'Bureau Veritas', scopeSummary: 'Cosmetic Fragrance Ingredient GMP', expiresAt: '2027-11-15', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true },
    { id: 'C-16', facilityId: 'T3-STEL', standard: 'ISO 14001', certNumber: 'DNV-SE-14001-618', issuingBody: 'DNV Sweden', scopeSummary: 'Precision Specialty Strip Steel Environmental Mgmt', expiresAt: '2027-11-30', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true },
    { id: 'C-17', facilityId: 'T3-BIOF', standard: 'ISO 22716', certNumber: 'JQA-JP-22716-210', issuingBody: 'JQA Japan', scopeSummary: 'Bio-Fermented Cosmetic Substrate GMP', expiresAt: '2027-09-10', verificationStatus: 'VERIFIED', sourceLabel: 'COA PDF', isPublic: true },

    // Critical / Expiring Tier-2 Certs
    { id: 'C-5', facilityId: 'T2-OLEO', standard: 'RSPO MB', certNumber: 'RSPO-MY-2025-4410', issuingBody: 'BSI Malaysia', scopeSummary: 'Fatty Alcohol Ethoxylates & SLES Mass Balance', expiresAt: '2027-01-12', verificationStatus: 'VERIFIED', sourceLabel: 'RSPO TC PDF', isPublic: true },
    { id: 'C-6', facilityId: 'T2-OLEO', standard: 'ISO 22716', certNumber: 'ISO22716-MY-883', issuingBody: 'SIRIM QAS', scopeSummary: 'Personal Care Surfactant GMP', expiresAt: '2026-12-01', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true },
    { id: 'C-7', facilityId: 'T2-SAP', standard: 'OEKO-TEX 100', certNumber: 'OTX-JP-2026-991', issuingBody: 'Nissenken', scopeSummary: 'Baby-Safe Super Absorbent Core Polymer (Class I)', expiresAt: '2027-09-20', verificationStatus: 'VERIFIED', sourceLabel: 'OEKO-TEX PDF', isPublic: true },
    { id: 'C-8', facilityId: 'T2-FRAG', standard: 'ISO 22716', certNumber: 'AFNOR-FR-22716-19', issuingBody: 'AFNOR', scopeSummary: 'Cosmetic & Laundry Fragrance GMP', expiresAt: '2027-02-06', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true },
    { id: 'C-9', facilityId: 'T2-RESN', standard: 'ISCC PLUS', certNumber: 'ISCC-PLUS-SG-7041', issuingBody: 'TUV SUD', scopeSummary: 'Circular PCR HDPE Resin & PVA Film Mass Balance', expiresAt: '2027-01-07', verificationStatus: 'VERIFIED', sourceLabel: 'ISCC PDF', isPublic: true },
    { id: 'C-10', facilityId: 'T2-PULP', standard: 'FSC', certNumber: 'FSC-C114908', issuingBody: 'Preferred by Nature', scopeSummary: 'FSC Mix Credit Bleached Fluff & Tissue Pulp', expiresAt: '2027-08-30', verificationStatus: 'VERIFIED', sourceLabel: 'FSC CoC PDF', isPublic: true },
    { id: 'C-11', facilityId: 'T2-BRST', standard: 'ISO 13485', certNumber: 'TUV-CN-13485-552', issuingBody: 'TUV Rheinland', scopeSummary: 'Oral Care & Grooming Precision Molding', expiresAt: '2027-01-29', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true },
    { id: 'C-18', facilityId: 'T2-BLAD', standard: 'ISO 9001', certNumber: 'TUV-DE-9001-8890', issuingBody: 'TUV NORD', scopeSummary: 'DLC-Coated Razor Blade Grinding & Metallurgy', expiresAt: '2028-02-15', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true },
    { id: 'C-19', facilityId: 'T2-PEPT', standard: 'ISO 22716', certNumber: 'JQA-OSK-22716-409', issuingBody: 'JQA Japan', scopeSummary: 'Olay Amino-Peptide & Niacinamide Active Complex GMP', expiresAt: '2027-01-18', verificationStatus: 'VERIFIED', sourceLabel: 'COA PDF', isPublic: true },

    // Tier-1 P&G Plant Certs
    { id: 'C-12', facilityId: 'T1-LIMA', standard: 'EPA Safer Choice', certNumber: 'EPA-SC-US-1044', issuingBody: 'US EPA', scopeSummary: 'Fabric & Home Care Formulation Plant', expiresAt: '2028-03-01', verificationStatus: 'VERIFIED', sourceLabel: 'Registry Sync', isPublic: true },
    { id: 'C-13', facilityId: 'T1-CAPE', standard: 'SMETA', certNumber: 'SEDEX-US-88201', issuingBody: 'Intertek', scopeSummary: '4-Pillar Ethical & Environmental Converting Audit', expiresAt: '2027-10-01', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true },
    { id: 'C-14', facilityId: 'T1-IOWA', standard: 'ISO 13485', certNumber: 'UL-US-13485-309', issuingBody: 'UL Solutions', scopeSummary: 'Oral-B, Olay & Hair Care GMP Manufacturing', expiresAt: '2027-12-15', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true },
    { id: 'C-15', facilityId: 'T1-CABU', standard: 'ISO 22716', certNumber: 'SGS-PH-22716-812', issuingBody: 'SGS Philippines', scopeSummary: 'APAC Baby, Skin & Hair Care GMP Hub', expiresAt: '2027-07-30', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true },
    { id: 'C-20', facilityId: 'T1-BOST', standard: 'ISO 14001', certNumber: 'BSI-US-14001-502', issuingBody: 'BSI Americas', scopeSummary: 'South Boston Grooming Blade Assembly & EHS', expiresAt: '2027-11-20', verificationStatus: 'VERIFIED', sourceLabel: 'Audit PDF', isPublic: true }
  ],

  extractionDocuments: [
    {
      id: 'DOC-PG-1',
      ownerId: 'system',
      isPublic: true,
      fileName: 'BSI-RSPO-2027_Pasir_Gudang_Oleochemicals_Renewal.pdf',
      docType: 'RSPO_CERT',
      status: 'NEEDS_REVIEW',
      overallConfidence: 0.91,
      summary: 'Renews RSPO Mass Balance & ISO 22716 GMP for Pasir Gudang Oleochemicals through Jan 2028 across Tide, Dawn, Head & Shoulders, and Olay.',
      extractedFields: [
        { label: 'Certificate #', value: 'RSPO-MY-2027-4410-R2 (BSI Malaysia)', confidence: 0.97 },
        { label: 'Facility', value: 'Pasir Gudang Oleochemicals Bhd — Johor, Malaysia', confidence: 0.93 },
        { label: 'Renewed RSPO MB', value: 'Valid thru 2028-01-12 (Fatty Alcohols & SLES)', confidence: 0.92 },
        { label: 'Renewed ISO 22716', value: 'Valid thru 2027-12-01 (Personal Care GMP)', confidence: 0.87 },
        { label: 'Linked P&G Plants', value: 'Lima Fabric & Home (US), Iowa City Beauty (US)', confidence: 0.89 }
      ],
      entityMatch: {
        extractedName: 'Pasir Gudang Oleochemicals Bhd',
        matchedLabel: 'Pasir Gudang Oleochemicals',
        osId: 'MY2020512PASI',
        trgmScore: 0.94,
        geoDistKm: 0.3
      },
      targetFacilityId: 'T2-OLEO',
      applyAction: {
        renewCerts: [
          { certId: 'C-5', standard: 'RSPO MB', certNumber: 'RSPO-MY-2027-4410-R2', expiresAt: '2028-01-12', issuingBody: 'BSI Malaysia', scopeSummary: 'Fatty Alcohol Ethoxylates & SLES Mass Balance' },
          { certId: 'C-6', standard: 'ISO 22716', certNumber: 'ISO22716-MY-883-R2', expiresAt: '2027-12-01', issuingBody: 'SIRIM QAS', scopeSummary: 'Personal Care Surfactant GMP' }
        ],
        newConfidence: 0.96,
        upgradeEdgeIds: ['E-6', 'E-7']
      },
      createdAt: '2026-12-22T15:40:00Z'
    },
    {
      id: 'DOC-PG-2',
      ownerId: 'system',
      isPublic: true,
      fileName: 'TUV_ISCC_PLUS_2027_Jurong_Island_PCR_Resin.pdf',
      docType: 'ISCC_PLUS',
      status: 'NEEDS_REVIEW',
      overallConfidence: 0.89,
      summary: 'Extends ISCC PLUS circular PCR HDPE resin, cream jar, and water-soluble PVA pod film certification for Jurong Island through Jan 2028.',
      extractedFields: [
        { label: 'Certificate #', value: 'ISCC-PLUS-SG-7041-2027 (TUV SUD)', confidence: 0.96 },
        { label: 'Certified Site', value: 'Jurong Island PCR Resin & Film Pte Ltd — Singapore', confidence: 0.90 },
        { label: 'Covered Materials', value: 'Circular PCR HDPE Bottles, Olay Jars, PVA Pod Film', confidence: 0.91 },
        { label: 'Valid Until', value: '2028-01-07', confidence: 0.95 }
      ],
      entityMatch: {
        extractedName: 'Jurong Island PCR Resin & Film Pte Ltd',
        matchedLabel: 'Jurong Island PCR & Film',
        osId: 'SG2022908JURO',
        trgmScore: 0.91,
        geoDistKm: 0.2
      },
      targetFacilityId: 'T2-RESN',
      applyAction: {
        renewCerts: [
          { certId: 'C-9', standard: 'ISCC PLUS', certNumber: 'ISCC-PLUS-SG-7041-2027', expiresAt: '2028-01-07', issuingBody: 'TUV SUD', scopeSummary: 'Circular PCR HDPE Resin & PVA Film Mass Balance' }
        ],
        newConfidence: 0.96,
        upgradeEdgeIds: ['E-13']
      },
      createdAt: '2026-12-22T14:15:00Z'
    },
    {
      id: 'DOC-PG-4',
      ownerId: 'system',
      isPublic: true,
      fileName: 'JQA-ISO22716-2027_Osaka_Peptide_BioLab_Olay.pdf',
      docType: 'ISO_22716',
      status: 'NEEDS_REVIEW',
      overallConfidence: 0.92,
      summary: 'Renews ISO 22716 Cosmetics GMP certificate for Osaka Peptide BioLab covering Olay Regenerist Amino-Peptide II active complexes.',
      extractedFields: [
        { label: 'Certificate #', value: 'JQA-OSK-22716-409-R1 (JQA Japan)', confidence: 0.96 },
        { label: 'Facility', value: 'Osaka Peptide & Niacinamide BioLab — Osaka, JP', confidence: 0.92 },
        { label: 'Scope', value: 'Amino-Peptide II & Vitamin B3 Active Skin Complexes', confidence: 0.91 },
        { label: 'Valid Until', value: '2028-01-18', confidence: 0.95 }
      ],
      entityMatch: {
        extractedName: 'Osaka Peptide & Niacinamide BioLab',
        matchedLabel: 'Osaka Peptide BioLab',
        osId: 'JP2021883OSAK',
        trgmScore: 0.92,
        geoDistKm: 0.2
      },
      targetFacilityId: 'T2-PEPT',
      applyAction: {
        renewCerts: [
          { certId: 'C-19', standard: 'ISO 22716', certNumber: 'JQA-OSK-22716-409-R1', expiresAt: '2028-01-18', issuingBody: 'JQA Japan', scopeSummary: 'Olay Amino-Peptide & Niacinamide Active Complex GMP' }
        ],
        newConfidence: 0.95,
        upgradeEdgeIds: ['E-24', 'E-25']
      },
      createdAt: '2026-12-22T13:05:00Z'
    },
    {
      id: 'DOC-PG-3',
      ownerId: 'system',
      isPublic: true,
      fileName: 'FSC-C114908_Arauco_BioPulp_CoC_2027.pdf',
      docType: 'FSC_COC',
      status: 'APPROVED',
      overallConfidence: 0.97,
      summary: 'Auto-committed via exact Open Supply Hub match. Verified FSC Mix Credit fluff & towel pulp chain of custody.',
      extractedFields: [
        { label: 'Certificate #', value: 'FSC-C114908 (Preferred by Nature)', confidence: 0.98 },
        { label: 'Facility', value: 'Arauco BioPulp Mill — Biobio, Chile', confidence: 0.97 },
        { label: 'Valid Until', value: '2027-08-30', confidence: 0.98 }
      ],
      entityMatch: {
        extractedName: 'Arauco BioPulp Mill',
        matchedLabel: 'Arauco BioPulp Mill',
        osId: 'CL2021227ARAU',
        trgmScore: 0.99,
        geoDistKm: 0.0
      },
      targetFacilityId: 'T2-PULP',
      applyAction: {},
      createdAt: '2026-12-21T19:00:00Z'
    }
  ]
};
