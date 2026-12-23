export interface Facility {
  id: string;
  osId: string;
  name: string;
  facilityType: string;
  tier: number;
  countryIso2: string;
  adminRegion: string;
  exportPort: string;
  waterStress: number;
  geoRisk: number;
  aiConfidence: number;
  backupName: string;
  backupQualified: boolean;
  isPublic: boolean;
}

export interface ProductSku {
  id: string;
  skuCode: string;
  brand: string;
  name: string;
  category: string;
  annualRevenueM: number;
  launchQuarter: string;
  complianceClaims: string[];
  isPublic: boolean;
}

export interface SupplyEdge {
  id: string;
  edgeKind: 'SUPPLY' | 'MANUFACTURE';
  srcId: string;
  dstId: string;
  materialName: string;
  materialCategory: string;
  volumeShare: number;
  isSoleSource: boolean;
  substitutionWeeks: number;
  evidenceType: string;
  confidenceScore: number;
  isPublic: boolean;
}

export interface Certification {
  id: string;
  facilityId: string;
  standard: string;
  certNumber: string;
  issuingBody: string;
  scopeSummary: string;
  expiresAt: string;
  verificationStatus: string;
  sourceLabel: string;
  isPublic: boolean;
}

export interface ExtractionDocument {
  id: string;
  ownerId: string;
  isPublic: boolean;
  fileName: string;
  docType: string;
  status: 'NEEDS_REVIEW' | 'APPROVED' | 'REJECTED';
  overallConfidence: number;
  summary: string;
  extractedFields: { label: string; value: string; confidence: number }[];
  entityMatch: {
    extractedName: string;
    matchedLabel: string;
    osId: string;
    trgmScore: number;
    geoDistKm: number;
  };
  targetFacilityId: string;
  extractionEngine?: string;
  createdAt: string;
  reviewedBy?: string;
}

export interface AnalystNote {
  id: string;
  ownerId: string;
  facilityId: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  body: string;
  createdAt: string;
}

export interface NetworkData {
  multimodalAiReady?: boolean;
  facilities: Facility[];
  productSkus: ProductSku[];
  supplyEdges: SupplyEdge[];
  certifications: Certification[];
  extractionDocuments: ExtractionDocument[];
}

const REFERENCE_TODAY = new Date('2026-12-22T00:00:00Z');

export function daysUntil(dateStr: string): number {
  const target = new Date(`${dateStr}T00:00:00Z`);
  return Math.round((target.getTime() - REFERENCE_TODAY.getTime()) / (1000 * 60 * 60 * 24));
}

export function getFacilityCertStatus(facilityId: string, certs: Certification[]) {
  const list = certs.filter((c) => c.facilityId === facilityId);
  if (list.length === 0) return { level: 'none' as const, minDays: 999, label: 'No Certs' };
  const minDays = Math.min(...list.map((c) => daysUntil(c.expiresAt)));
  if (minDays < 0) return { level: 'error' as const, minDays, label: `Expired (${Math.abs(minDays)}d ago)` };
  if (minDays <= 30) return { level: 'error' as const, minDays, label: `Expires in ${minDays}d` };
  if (minDays <= 60) return { level: 'warning' as const, minDays, label: `Expires in ${minDays}d` };
  return { level: 'success' as const, minDays, label: `Valid (${minDays}d+)` };
}

export function computeDownstreamImpact(startFacilityId: string, data: NetworkData) {
  const facMap = new Map(data.facilities.map((f) => [f.id, f]));
  const skuMap = new Map(data.productSkus.map((s) => [s.id, s]));

  const affectedNodes = new Set<string>([startFacilityId]);
  const affectedEdges = new Set<string>();
  const tier1Ids = new Set<string>();
  const skuShares = new Map<string, number>();
  const visited = new Set<string>([startFacilityId]);

  function dfs(currId: string, cumShare: number) {
    const outgoing = data.supplyEdges.filter((e) => e.srcId === currId);
    for (const e of outgoing) {
      affectedEdges.add(`${e.srcId}->${e.dstId}`);
      affectedNodes.add(e.dstId);
      const nextShare = cumShare * e.volumeShare;
      if (e.edgeKind === 'MANUFACTURE') {
        const prev = skuShares.get(e.dstId) || 0;
        skuShares.set(e.dstId, Math.min(1, prev + nextShare));
      } else {
        const dstFac = facMap.get(e.dstId);
        if (dstFac?.tier === 1) tier1Ids.add(dstFac.id);
        if (!visited.has(e.dstId)) {
          visited.add(e.dstId);
          dfs(e.dstId, nextShare);
          visited.delete(e.dstId);
        }
      }
    }
  }

  dfs(startFacilityId, 1.0);

  const impactedSkus = Array.from(skuShares.entries())
    .map(([skuId, share]) => {
      const sku = skuMap.get(skuId)!;
      return { sku, share, revM: sku.annualRevenueM * share };
    })
    .filter((x) => Boolean(x.sku))
    .sort((a, b) => b.revM - a.revM);

  const revenueAtRiskM = impactedSkus.reduce((acc, s) => acc + s.revM, 0);
  return {
    affectedNodes,
    affectedEdges,
    tier1Ids: Array.from(tier1Ids),
    impactedSkus,
    revenueAtRiskM
  };
}

export function computeLineage(nodeId: string, edges: SupplyEdge[]) {
  const nodes = new Set<string>([nodeId]);
  const edgeKeys = new Set<string>();

  const walk = (id: string, dir: 'up' | 'down') => {
    for (const e of edges) {
      if (dir === 'down' && e.srcId === id) {
        edgeKeys.add(`${e.srcId}->${e.dstId}`);
        if (!nodes.has(e.dstId)) {
          nodes.add(e.dstId);
          walk(e.dstId, 'down');
        }
      }
      if (dir === 'up' && e.dstId === id) {
        edgeKeys.add(`${e.srcId}->${e.dstId}`);
        if (!nodes.has(e.srcId)) {
          nodes.add(e.srcId);
          walk(e.srcId, 'up');
        }
      }
    }
  };

  walk(nodeId, 'down');
  walk(nodeId, 'up');
  return { nodes, edgeKeys };
}

export function computeSpofRegister(data: NetworkData) {
  return data.facilities
    .filter((f) => f.tier >= 2)
    .map((f) => {
      const imp = computeDownstreamImpact(f.id, data);
      const certStatus = getFacilityCertStatus(f.id, data.certifications);
      const isDiamond = imp.tier1Ids.length >= 2;
      const isSoleAny = data.supplyEdges.some((e) => e.srcId === f.id && e.isSoleSource);
      const severity: 'critical' | 'warning' | 'normal' =
        (isDiamond && !f.backupQualified) || (imp.revenueAtRiskM >= 100 && isSoleAny && !f.backupQualified)
          ? 'critical'
          : isDiamond || imp.revenueAtRiskM >= 60
          ? 'warning'
          : 'normal';
      return {
        facility: f,
        tier1Fanout: imp.tier1Ids.length,
        affectedSkus: imp.impactedSkus.length,
        revenueAtRiskM: imp.revenueAtRiskM,
        certStatus,
        isDiamond,
        isSoleAny,
        severity
      };
    })
    .sort((a, b) => b.revenueAtRiskM - a.revenueAtRiskM);
}

export function computeTierHHI(tier: number, data: NetworkData) {
  const byCountry = new Map<string, number>();
  let total = 0;

  for (const f of data.facilities.filter((x) => x.tier === tier)) {
    const rev = computeDownstreamImpact(f.id, data).revenueAtRiskM;
    byCountry.set(f.countryIso2, (byCountry.get(f.countryIso2) || 0) + rev);
    total += rev;
  }

  const shares = Array.from(byCountry.entries())
    .map(([country, revM]) => ({
      country,
      revM,
      pct: total > 0 ? (revM / total) * 100 : 0
    }))
    .sort((a, b) => b.pct - a.pct);

  const hhi = Math.round(shares.reduce((acc, s) => acc + s.pct * s.pct, 0));
  return { hhi, shares };
}

export function countryLabel(code: string): string {
  const map: Record<string, string> = {
    US: 'United States',
    PH: 'Philippines',
    MY: 'Malaysia',
    JP: 'Japan',
    SG: 'Singapore',
    FR: 'France',
    CL: 'Chile',
    CN: 'China',
    KR: 'South Korea',
    BR: 'Brazil',
    BE: 'Belgium',
    SE: 'Sweden',
    DE: 'Germany',
    CH: 'Switzerland'
  };
  return map[code] || code;
}
