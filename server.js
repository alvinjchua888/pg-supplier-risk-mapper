import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { PG_PILOT_SEED } from './src/data/pgPilotSeed.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8')
);

const adminApp = getApps().length
  ? getApps()[0]
  : initializeApp({
      credential: applicationDefault(),
      projectId: firebaseConfig.projectId
    });

const adminAuth = getAuth(adminApp);
const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const app = express();
app.use(express.json({ limit: '12mb' }));

// ============================================================================
// Idempotent Seed & v2 Expansion Helper
// ============================================================================
let seedPromise = null;

async function ensureSeeded(force = false) {
  if (!force && seedPromise) return seedPromise;

  const task = (async () => {
    // Check if the expanded v2 portfolio (SKU-GILL) is already seeded
    if (!force) {
      const marker = await db.collection('product_skus').doc('SKU-GILL').get();
      if (marker.exists) return;
    }

    const batch = db.batch();
    const setOpts = force ? undefined : { merge: true };

    for (const item of PG_PILOT_SEED.facilities) {
      const { id, ...rest } = item;
      const ref = db.collection('facilities').doc(id);
      if (force) {
        batch.set(ref, rest);
      } else {
        const snap = await ref.get();
        if (!snap.exists) batch.set(ref, rest);
      }
    }
    for (const item of PG_PILOT_SEED.productSkus) {
      const { id, ...rest } = item;
      batch.set(db.collection('product_skus').doc(id), rest, setOpts || {});
    }
    for (const item of PG_PILOT_SEED.supplyEdges) {
      const { id, ...rest } = item;
      const ref = db.collection('supply_edges').doc(id);
      if (force) {
        batch.set(ref, rest);
      } else {
        const snap = await ref.get();
        if (!snap.exists) batch.set(ref, rest);
      }
    }
    for (const item of PG_PILOT_SEED.certifications) {
      const { id, ...rest } = item;
      const ref = db.collection('certifications').doc(id);
      if (force) {
        batch.set(ref, rest);
      } else {
        const snap = await ref.get();
        if (!snap.exists) batch.set(ref, rest);
      }
    }
    for (const item of PG_PILOT_SEED.extractionDocuments) {
      const { id, ...rest } = item;
      const ref = db.collection('extraction_documents').doc(id);
      if (force) {
        batch.set(ref, rest);
      } else {
        const snap = await ref.get();
        if (!snap.exists) batch.set(ref, rest);
      }
    }
    await batch.commit();
  })();

  if (!force) seedPromise = task;
  try {
    await task;
  } catch (err) {
    seedPromise = null;
    throw err;
  }
}

// ============================================================================
// Auth verification middleware (verifies Firebase ID token signature)
// ============================================================================
async function verifyOptionalAuth(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  return adminAuth.verifyIdToken(token);
}

async function requireAuth(req, res, next) {
  try {
    const decoded = await verifyOptionalAuth(req);
    if (!decoded) {
      return res.status(401).json({ error: 'Authentication required. Please sign in with Google.' });
    }
    req.user = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

// ============================================================================
// Trigram Similarity Entity Resolution Helper
// ============================================================================
function trigrams(str) {
  const clean = `  ${String(str || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()}  `;
  const set = new Set();
  for (let i = 0; i < clean.length - 2; i += 1) {
    set.add(clean.slice(i, i + 3));
  }
  return set;
}

function trigramSimilarity(a, b) {
  const ta = trigrams(a);
  const tb = trigrams(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) {
    if (tb.has(t)) inter += 1;
  }
  const union = ta.size + tb.size - inter;
  return union === 0 ? 0 : Number((inter / union).toFixed(3));
}

function resolveFacilityEntity(candidateName, contextText, facilities) {
  let best = facilities[0];
  let bestScore = 0;
  const combined = `${candidateName || ''} ${contextText || ''}`.toLowerCase();

  for (const f of facilities) {
    const tokens = f.name.toLowerCase().split(/\s+/).filter((t) => t.length > 3);
    const hitRatio = tokens.length ? tokens.filter((t) => combined.includes(t)).length / tokens.length : 0;
    const trgmDirect = trigramSimilarity(f.name, candidateName || '');
    const trgmText = trigramSimilarity(f.name, combined.slice(0, 400));
    const score = Math.min(0.99, Math.max(trgmDirect, trgmText, hitRatio * 0.94));
    if (score > bestScore) {
      bestScore = score;
      best = f;
    }
  }
  return {
    facility: best,
    score: Math.max(0.74, Number(bestScore.toFixed(2)))
  };
}

// ============================================================================
// Live Multimodal Gemini PDF / Text Extraction (when GEMINI_API_KEY is mounted)
// ============================================================================
async function extractWithGemini({ fileName, mimeType, base64Data, rawText, facilities }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const facilityHints = facilities
    .map((f) => `${f.id}: ${f.name} (${f.adminRegion}, ${f.countryIso2}, OS ID ${f.osId})`)
    .join('\n');

  const prompt = `You are a CPG supply chain compliance document parser for Procter & Gamble.
Extract structured certificate or qualification data from the attached document and return ONLY valid JSON with this exact shape:
{
  "docType": "RSPO_CERT" | "ISCC_PLUS" | "ISO_22716" | "FSC_COC" | "COA_PDF" | "BOM_UPLOAD",
  "standard": string (e.g. "RSPO MB", "ISCC PLUS", "ISO 22716", "ISO 13485", "FSC", "OEKO-TEX 100", "ISO 9001", "ISO 14001"),
  "certNumber": string,
  "issuingBody": string,
  "facilityName": string,
  "expiresAt": "YYYY-MM-DD",
  "scopeSummary": string,
  "isBackupQualification": boolean,
  "backupFacilityName": string,
  "summary": string,
  "overallConfidence": number (0.0 to 1.0),
  "extractedFields": [{ "label": string, "value": string, "confidence": number }]
}

Known P&G network facilities for context:
${facilityHints}`;

  const parts = [{ text: prompt }];
  if (base64Data && mimeType) {
    parts.push({
      inlineData: {
        mimeType,
        data: base64Data
      }
    });
  } else {
    parts.push({ text: `Filename: ${fileName}\nDocument Content:\n${String(rawText || '').slice(0, 18000)}` });
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      })
    }
  );

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini extraction failed (${response.status}): ${errText.slice(0, 200)}`);
  }

  const json = await response.json();
  const rawContent = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawContent) {
    throw new Error('Gemini returned empty extraction payload.');
  }
  const parsed = JSON.parse(rawContent);
  const { facility, score } = resolveFacilityEntity(
    parsed.facilityName || fileName,
    `${parsed.scopeSummary || ''} ${parsed.summary || ''}`,
    facilities
  );

  const validDocTypes = ['RSPO_CERT', 'ISCC_PLUS', 'ISO_22716', 'FSC_COC', 'COA_PDF', 'BOM_UPLOAD'];
  const docType = validDocTypes.includes(parsed.docType) ? parsed.docType : 'COA_PDF';
  const standard = String(parsed.standard || 'ISO 22716').slice(0, 40);
  const certNumber = String(parsed.certNumber || `GEM-${Date.now().toString().slice(-6)}`).slice(0, 60);
  const expiresAt = /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.expiresAt || ''))
    ? parsed.expiresAt
    : '2028-03-31';

  const extractedFields = Array.isArray(parsed.extractedFields) && parsed.extractedFields.length > 0
    ? parsed.extractedFields.slice(0, 6).map((f) => ({
        label: String(f.label || 'Field').slice(0, 60),
        value: String(f.value || '').slice(0, 180),
        confidence: Math.max(0.5, Math.min(0.99, Number(f.confidence) || 0.9))
      }))
    : [
        { label: 'Standard', value: standard, confidence: 0.95 },
        { label: 'Certificate #', value: certNumber, confidence: 0.93 },
        { label: 'Facility', value: parsed.facilityName || facility.name, confidence: score },
        { label: 'Valid Until', value: expiresAt, confidence: 0.94 }
      ];

  return {
    fileName: String(fileName || 'Uploaded_Compliance_Certificate.pdf').slice(0, 160),
    docType,
    overallConfidence: Math.max(0.6, Math.min(0.99, Number(parsed.overallConfidence) || score)),
    summary: String(parsed.summary || `AI-extracted ${standard} compliance record for ${facility.name}.`).slice(0, 400),
    extractedFields,
    entityMatch: {
      extractedName: String(parsed.facilityName || fileName).slice(0, 140),
      matchedLabel: facility.name,
      osId: facility.osId,
      trgmScore: score,
      geoDistKm: 0.2
    },
    targetFacilityId: facility.id,
    extractionEngine: GEMINI_MODEL,
    applyAction: parsed.isBackupQualification
      ? {
          qualifyBackup: true,
          backupName: String(parsed.backupFacilityName || facility.backupName || 'Qualified Alternate Supplier').slice(0, 140)
        }
      : {
          renewCerts: [
            {
              standard,
              certNumber,
              expiresAt,
              issuingBody: String(parsed.issuingBody || 'Verified Audit Body').slice(0, 80),
              scopeSummary: String(parsed.scopeSummary || `AI-extracted ${fileName}`).slice(0, 200)
            }
          ],
          newConfidence: Math.min(0.98, Math.max(facility.aiConfidence, 0.95))
        }
  };
}

// ============================================================================
// Heuristic / Preset Compliance Parser (Fallback when no API key is mounted)
// ============================================================================
function parseComplianceFallback({ fileName, rawText, facilities, preset }) {
  if (preset === 'rotterdam_backup') {
    const target = facilities.find((f) => f.id === 'T2-OLEO') || facilities[0];
    return {
      fileName: 'Rotterdam_BioSurfactants_RSPO_ISO22716_Qualification_2027.pdf',
      docType: 'RSPO_CERT',
      overallConfidence: 0.94,
      summary: 'Qualifies Rotterdam BioSurfactants BV (Netherlands) as a dual-source RSPO MB & ISO 22716 backup for Pasir Gudang Oleochemicals.',
      extractedFields: [
        { label: 'Backup Facility', value: 'Rotterdam BioSurfactants BV — Port of Rotterdam, NL', confidence: 0.96 },
        { label: 'Standards Verified', value: 'RSPO MB + ISO 22716 GMP (Valid thru 2028-04-30)', confidence: 0.95 },
        { label: 'Qualified Material Scope', value: 'Alcohol Ethoxylate Surfactant & SLES (Tide / Dawn / H&S)', confidence: 0.92 },
        { label: 'Primary Bottleneck Covered', value: 'Pasir Gudang Oleochemicals (MY2020512PASI)', confidence: 0.93 }
      ],
      entityMatch: {
        extractedName: 'Rotterdam BioSurfactants BV (Backup for Pasir Gudang)',
        matchedLabel: target.name,
        osId: target.osId,
        trgmScore: 0.94,
        geoDistKm: 0.1
      },
      targetFacilityId: target.id,
      extractionEngine: 'structured-parser',
      applyAction: {
        qualifyBackup: true,
        backupName: 'Rotterdam BioSurfactants BV (NL)'
      }
    };
  }

  if (preset === 'basel_olay_backup') {
    const target = facilities.find((f) => f.id === 'T2-PEPT') || facilities[0];
    return {
      fileName: 'Basel_DermaActives_ISO22716_Olay_Qualification_2027.pdf',
      docType: 'ISO_22716',
      overallConfidence: 0.93,
      summary: 'Qualifies Basel DermaActives AG (Switzerland) as a dual-source ISO 22716 GMP backup for Osaka Peptide BioLab covering Olay Regenerist.',
      extractedFields: [
        { label: 'Backup Facility', value: 'Basel DermaActives AG — Basel, Switzerland', confidence: 0.96 },
        { label: 'Standard Verified', value: 'ISO 22716 Cosmetics GMP (Valid thru 2028-06-30)', confidence: 0.94 },
        { label: 'Qualified Scope', value: 'Amino-Peptide II & Vitamin B3 Active Skin Complex', confidence: 0.91 },
        { label: 'Primary Bottleneck Covered', value: 'Osaka Peptide BioLab (JP2021883OSAK)', confidence: 0.93 }
      ],
      entityMatch: {
        extractedName: 'Basel DermaActives AG (Backup for Osaka Peptide BioLab)',
        matchedLabel: target.name,
        osId: target.osId,
        trgmScore: 0.93,
        geoDistKm: 0.1
      },
      targetFacilityId: target.id,
      extractionEngine: 'structured-parser',
      applyAction: {
        qualifyBackup: true,
        backupName: 'Basel DermaActives AG (CH)'
      }
    };
  }

  if (preset === 'suzhou_iso') {
    const target = facilities.find((f) => f.id === 'T2-BRST') || facilities[0];
    return {
      fileName: 'TUV_ISO13485_2028_Suzhou_Precision_Moldings.pdf',
      docType: 'ISO_22716',
      overallConfidence: 0.92,
      summary: 'Renews ISO 13485 precision molding certificate for Suzhou Precision Moldings covering both Oral-B brush heads and Gillette pivot housings.',
      extractedFields: [
        { label: 'Certificate #', value: 'TUV-CN-13485-552-2027 (TUV Rheinland)', confidence: 0.97 },
        { label: 'Facility', value: 'Suzhou Precision Moldings — Jiangsu, CN', confidence: 0.92 },
        { label: 'Scope', value: 'Oral-B Bristle Heads & Gillette Razor Pivot Housings', confidence: 0.90 },
        { label: 'Valid Until', value: '2028-01-29', confidence: 0.95 }
      ],
      entityMatch: {
        extractedName: 'Suzhou Precision Moldings',
        matchedLabel: target.name,
        osId: target.osId,
        trgmScore: 0.92,
        geoDistKm: 0.3
      },
      targetFacilityId: target.id,
      extractionEngine: 'structured-parser',
      applyAction: {
        renewCerts: [
          {
            certId: 'C-11',
            standard: 'ISO 13485',
            certNumber: 'TUV-CN-13485-552-2027',
            expiresAt: '2028-01-29',
            issuingBody: 'TUV Rheinland',
            scopeSummary: 'Oral Care & Grooming Precision Molding'
          }
        ],
        newConfidence: 0.95,
        upgradeEdgeIds: ['E-18', 'E-22']
      }
    };
  }

  const text = `${fileName || ''}\n${rawText || ''}`;
  const standards = ['RSPO MB', 'ISCC PLUS', 'ISO 22716', 'ISO 13485', 'ISO 14001', 'ISO 9001', 'OEKO-TEX 100', 'FSC', 'SMETA', 'EPA Safer Choice'];
  const detectedStandard = standards.find((s) => text.toLowerCase().includes(s.toLowerCase())) || 'ISO 22716';
  const dateMatch = text.match(/(202[6-9]-\d{2}-\d{2})/);
  const expiresAt = dateMatch ? dateMatch[1] : '2028-03-31';
  const certMatch = text.match(/([A-Z]{2,6}-[A-Z0-9]{2,6}-[0-9]{3,7}(?:-[A-Z0-9]+)?)/);
  const certNumber = certMatch ? certMatch[1] : `EXT-${Date.now().toString().slice(-6)}`;

  const { facility: best, score: matchScore } = resolveFacilityEntity(fileName, rawText, facilities);
  const isBackup = /backup|qualif|alternate|dual[- ]source/i.test(text);

  return {
    fileName: String(fileName || 'Uploaded_Compliance_Certificate.pdf').slice(0, 160),
    docType: detectedStandard === 'RSPO MB' ? 'RSPO_CERT' : detectedStandard === 'ISCC PLUS' ? 'ISCC_PLUS' : detectedStandard === 'FSC' ? 'FSC_COC' : 'COA_PDF',
    overallConfidence: matchScore,
    summary: isBackup
      ? `Extracted backup qualification record linked to ${best.name} (${detectedStandard}, valid thru ${expiresAt}).`
      : `Extracted ${detectedStandard} compliance certificate (${certNumber}) matched to ${best.name}, valid thru ${expiresAt}.`,
    extractedFields: [
      { label: 'Detected Standard', value: detectedStandard, confidence: 0.94 },
      { label: 'Certificate #', value: certNumber, confidence: 0.90 },
      { label: 'Matched Facility', value: `${best.name} — ${best.adminRegion}, ${best.countryIso2}`, confidence: matchScore },
      { label: 'Expiry Date', value: expiresAt, confidence: dateMatch ? 0.95 : 0.80 }
    ],
    entityMatch: {
      extractedName: String(fileName || 'Uploaded Document').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
      matchedLabel: best.name,
      osId: best.osId,
      trgmScore: matchScore,
      geoDistKm: 0.4
    },
    targetFacilityId: best.id,
    extractionEngine: 'structured-parser',
    applyAction: isBackup
      ? { qualifyBackup: true, backupName: best.backupName || 'Qualified Secondary Supplier' }
      : {
          renewCerts: [
            {
              standard: detectedStandard,
              certNumber,
              expiresAt,
              issuingBody: 'Verified Audit Body',
              scopeSummary: `Uploaded compliance attestation (${fileName})`
            }
          ],
          newConfidence: Math.min(0.98, Math.max(best.aiConfidence, 0.94))
        }
  };
}

// ============================================================================
// API Routes
// ============================================================================
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, multimodalAiReady: Boolean(process.env.GEMINI_API_KEY) });
});

app.get('/api/network', async (req, res) => {
  try {
    await ensureSeeded(false);
    const decoded = await verifyOptionalAuth(req).catch(() => null);

    const [facSnap, skuSnap, edgeSnap, certSnap, pubDocSnap] = await Promise.all([
      db.collection('facilities').get(),
      db.collection('product_skus').get(),
      db.collection('supply_edges').get(),
      db.collection('certifications').get(),
      db.collection('extraction_documents').where('isPublic', '==', true).get()
    ]);

    const docMap = new Map();
    pubDocSnap.forEach((d) => docMap.set(d.id, { id: d.id, ...d.data() }));

    if (decoded?.uid) {
      const ownDocSnap = await db
        .collection('extraction_documents')
        .where('ownerId', '==', decoded.uid)
        .get();
      ownDocSnap.forEach((d) => docMap.set(d.id, { id: d.id, ...d.data() }));
    }

    const extractionDocuments = Array.from(docMap.values()).sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );

    res.json({
      multimodalAiReady: Boolean(process.env.GEMINI_API_KEY),
      facilities: facSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      productSkus: skuSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      supplyEdges: edgeSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      certifications: certSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      extractionDocuments
    });
  } catch (err) {
    console.error('GET /api/network failed:', err);
    res.status(500).json({ error: 'Failed to load supply chain network.' });
  }
});

app.post('/api/extractions/extract', requireAuth, async (req, res) => {
  try {
    await ensureSeeded(false);
    const { fileName, mimeType, base64Data, rawText, preset } = req.body || {};
    const facSnap = await db.collection('facilities').get();
    const facilities = facSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    let extracted = null;
    if (!preset && process.env.GEMINI_API_KEY) {
      try {
        extracted = await extractWithGemini({
          fileName: typeof fileName === 'string' ? fileName : 'Compliance_Doc.pdf',
          mimeType: typeof mimeType === 'string' ? mimeType : '',
          base64Data: typeof base64Data === 'string' ? base64Data : '',
          rawText: typeof rawText === 'string' ? rawText.slice(0, 20000) : '',
          facilities
        });
      } catch (gemErr) {
        console.warn('Live multimodal extraction fallback triggered:', gemErr.message);
      }
    }

    if (!extracted) {
      extracted = parseComplianceFallback({
        fileName: typeof fileName === 'string' ? fileName : 'Compliance_Doc.pdf',
        rawText: typeof rawText === 'string' ? rawText.slice(0, 20000) : '',
        facilities,
        preset: typeof preset === 'string' ? preset : undefined
      });
    }

    const docRef = db.collection('extraction_documents').doc();
    const record = {
      ownerId: req.user.uid,
      isPublic: false,
      status: 'NEEDS_REVIEW',
      createdAt: new Date().toISOString(),
      ...extracted
    };
    await docRef.set(record);

    res.status(201).json({ id: docRef.id, ...record });
  } catch (err) {
    console.error('POST /api/extractions/extract failed:', err);
    res.status(500).json({ error: 'Failed to extract compliance document.' });
  }
});

app.post('/api/extractions/:docId/approve', requireAuth, async (req, res) => {
  try {
    const docRef = db.collection('extraction_documents').doc(req.params.docId);
    const docSnap = await docRef.get();
    if (!docSnap.exists) {
      return res.status(404).json({ error: 'Extraction document not found.' });
    }
    const docData = docSnap.data();
    if (!docData.isPublic && docData.ownerId !== req.user.uid) {
      return res.status(403).json({ error: 'Not authorized to approve this document.' });
    }

    const batch = db.batch();
    const action = docData.applyAction || {};

    if (Array.isArray(action.renewCerts)) {
      for (const certUpdate of action.renewCerts) {
        if (certUpdate.certId) {
          const certRef = db.collection('certifications').doc(certUpdate.certId);
          batch.set(
            certRef,
            {
              facilityId: docData.targetFacilityId,
              standard: certUpdate.standard,
              certNumber: certUpdate.certNumber,
              issuingBody: certUpdate.issuingBody || 'Verified Audit Body',
              scopeSummary: certUpdate.scopeSummary || 'Renewed via AI Extraction',
              expiresAt: certUpdate.expiresAt,
              verificationStatus: 'VERIFIED',
              sourceLabel: 'AI Extracted PDF',
              isPublic: true
            },
            { merge: true }
          );
        } else {
          const existingSnap = await db
            .collection('certifications')
            .where('facilityId', '==', docData.targetFacilityId)
            .where('standard', '==', certUpdate.standard)
            .limit(1)
            .get();
          const certRef = existingSnap.empty
            ? db.collection('certifications').doc()
            : existingSnap.docs[0].ref;
          batch.set(
            certRef,
            {
              facilityId: docData.targetFacilityId,
              standard: certUpdate.standard,
              certNumber: certUpdate.certNumber,
              issuingBody: certUpdate.issuingBody || 'Verified Audit Body',
              scopeSummary: certUpdate.scopeSummary || 'Verified via AI Extraction',
              expiresAt: certUpdate.expiresAt,
              verificationStatus: 'VERIFIED',
              sourceLabel: 'AI Extracted PDF',
              isPublic: true
            },
            { merge: true }
          );
        }
      }
    }

    if (docData.targetFacilityId && (action.qualifyBackup || action.newConfidence)) {
      const facUpdate = {};
      if (action.qualifyBackup) {
        facUpdate.backupQualified = true;
        if (action.backupName) facUpdate.backupName = action.backupName;
      }
      if (typeof action.newConfidence === 'number') {
        facUpdate.aiConfidence = action.newConfidence;
      }
      batch.set(db.collection('facilities').doc(docData.targetFacilityId), facUpdate, { merge: true });
    }

    if (Array.isArray(action.upgradeEdgeIds)) {
      for (const edgeId of action.upgradeEdgeIds) {
        batch.set(
          db.collection('supply_edges').doc(edgeId),
          { confidenceScore: 0.96, evidenceType: 'RSPO_TC' },
          { merge: true }
        );
      }
    }

    batch.update(docRef, {
      status: 'APPROVED',
      reviewedAt: new Date().toISOString(),
      reviewedBy: req.user.email || req.user.uid
    });

    await batch.commit();
    res.json({ ok: true, id: docRef.id, status: 'APPROVED' });
  } catch (err) {
    console.error('POST /api/extractions/:docId/approve failed:', err);
    res.status(500).json({ error: 'Failed to commit extraction updates.' });
  }
});

app.post('/api/pilot/reset', requireAuth, async (_req, res) => {
  try {
    await ensureSeeded(true);
    res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/pilot/reset failed:', err);
    res.status(500).json({ error: 'Failed to reset pilot dataset.' });
  }
});

// Serve static Vite build
const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(port, host, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
