import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where
} from 'firebase/firestore';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Globe2,
  LogIn,
  LogOut,
  Network,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Zap
} from 'lucide-react';
import {
  auth,
  db,
  getStandaloneUrl,
  handleFirestoreError,
  isEmbeddedPreview,
  OperationType,
  signInWithGoogle,
  signOutUser
} from './lib/firebase';
import {
  computeDownstreamImpact,
  computeLineage,
  computeSpofRegister,
  computeTierHHI,
  countryLabel,
  daysUntil,
  getFacilityCertStatus,
  type AnalystNote,
  type Facility,
  type NetworkData
} from './lib/graphAnalytics';

type TabKey = 'graph' | 'intake' | 'concentration' | 'certs';
type LensKey = 'spof' | 'geo' | 'cert' | 'confidence';

const TIER_X: Record<number, number> = { 3: 24, 2: 266, 1: 508, 0: 750 };
const NODE_W = 196;
const NODE_H = 72;

function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showOpenInBrowser, setShowOpenInBrowser] = useState(false);

  const [network, setNetwork] = useState<NetworkData | null>(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('graph');
  const [lens, setLens] = useState<LensKey>('spof');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('T2-OLEO');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [simMode, setSimMode] = useState<string>('');
  const [failoverActive, setFailoverActive] = useState(false);
  const [certFilter, setCertFilter] = useState<'all' | 'critical' | 'soon' | 'valid'>('all');
  const [selectedDocId, setSelectedDocId] = useState<string>('DOC-PG-1');

  // Per-user mitigation notes (direct Firestore Web SDK)
  const [notes, setNotes] = useState<AnalystNote[]>([]);
  const [noteInput, setNoteInput] = useState('');
  const [notePriority, setNotePriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  }

  async function fetchNetwork(currentUser: User | null = auth.currentUser) {
    try {
      const headers: Record<string, string> = {};
      if (currentUser) {
        const token = await currentUser.getIdToken();
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/network', { headers });
      if (!res.ok) throw new Error('Unable to load supply network');
      const data: NetworkData = await res.json();
      setNetwork(data);
      setApiError(null);
      if (data.extractionDocuments.length > 0) {
        setSelectedDocId((prev) =>
          data.extractionDocuments.some((d) => d.id === prev)
            ? prev
            : data.extractionDocuments[0].id
        );
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }

  // Track Firebase Auth + attach owner-scoped Firestore listener ONLY when signed in
  useEffect(() => {
    let unsubNotes: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      fetchNetwork(nextUser);

      if (unsubNotes) {
        unsubNotes();
        unsubNotes = null;
      }
      if (!nextUser) {
        setNotes([]);
        return;
      }

      const q = query(collection(db, 'analyst_notes'), where('ownerId', '==', nextUser.uid));
      unsubNotes = onSnapshot(
        q,
        (snap) => {
          const list: AnalystNote[] = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<AnalystNote, 'id'>) }))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setNotes(list);
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'analyst_notes');
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubNotes) unsubNotes();
    };
  }, []);

  async function ensureSignedIn(): Promise<User | null> {
    if (auth.currentUser) return auth.currentUser;
    setAuthError(null);
    setShowOpenInBrowser(false);
    try {
      const signedIn = await signInWithGoogle();
      return signedIn;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (
        isEmbeddedPreview() ||
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setShowOpenInBrowser(true);
        setAuthError('Sign-in popup could not open here. Open this app in a full browser tab to sign in.');
      } else {
        setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
      }
      return null;
    }
  }

  async function handleApproveDoc(docId: string) {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    setBusyAction(`approve:${docId}`);
    try {
      const token = await activeUser.getIdToken();
      const res = await fetch(`/api/extractions/${encodeURIComponent(docId)}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Approval failed');
      }
      await fetchNetwork(activeUser);
      showToast('Certificate committed and risk graph updated.');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Approval error');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleExtractDocument(payload: {
    fileName?: string;
    mimeType?: string;
    base64Data?: string;
    rawText?: string;
    preset?: string;
  }) {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    setBusyAction('extract');
    try {
      const token = await activeUser.getIdToken();
      const res = await fetch('/api/extractions/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Document extraction failed');
      }
      const created = await res.json();
      await fetchNetwork(activeUser);
      setSelectedDocId(created.id);
      setActiveTab('intake');
      showToast(`Extracted ${created.fileName} and queued for compliance review.`);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Extraction error');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      const base64Data = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          resolve(result.includes(',') ? result.split(',')[1] : '');
        };
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      await handleExtractDocument({
        fileName: file.name,
        mimeType: 'application/pdf',
        base64Data
      });
    } else {
      const rawText = await file.text().catch(() => '');
      await handleExtractDocument({ fileName: file.name, mimeType: file.type || 'text/plain', rawText });
    }
    e.target.value = '';
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    setBusyAction('note');
    try {
      await addDoc(collection(db, 'analyst_notes'), {
        ownerId: activeUser.uid,
        facilityId: selectedNodeId,
        priority: notePriority,
        body: trimmed.slice(0, 500),
        createdAt: new Date().toISOString()
      });
      setNoteInput('');
      showToast('Mitigation note saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'analyst_notes');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleDeleteNote(noteId: string) {
    if (!auth.currentUser) return;
    try {
      await deleteDoc(doc(db, 'analyst_notes', noteId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `analyst_notes/${noteId}`);
    }
  }

  async function handleResetPilot() {
    const activeUser = await ensureSignedIn();
    if (!activeUser) return;
    setBusyAction('reset');
    try {
      const token = await activeUser.getIdToken();
      await fetch('/api/pilot/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      setSimMode('');
      setFailoverActive(false);
      await fetchNetwork(activeUser);
      showToast('Pilot dataset restored to initial baseline.');
    } finally {
      setBusyAction(null);
    }
  }

  // Derived analytics
  const spofRegister = useMemo(() => (network ? computeSpofRegister(network) : []), [network]);
  const spofMap = useMemo(
    () => new Map(spofRegister.map((r) => [r.facility.id, r])),
    [spofRegister]
  );

  const tier1Hhi = useMemo(() => (network ? computeTierHHI(1, network) : { hhi: 0, shares: [] }), [network]);
  const tier2Hhi = useMemo(() => (network ? computeTierHHI(2, network) : { hhi: 0, shares: [] }), [network]);
  const tier3Hhi = useMemo(() => (network ? computeTierHHI(3, network) : { hhi: 0, shares: [] }), [network]);

  const simulation = useMemo(() => {
    if (!network || !simMode) return null;
    const [kind, target] = simMode.split(':');
    let seedIds: string[] = [];
    let title = '';
    if (kind === 'node') {
      const fac = network.facilities.find((f) => f.id === target);
      if (fac) {
        seedIds = [fac.id];
        title = `Outage Simulated: ${fac.name}`;
      }
    } else if (kind === 'strait') {
      seedIds = network.facilities
        .filter((f) => f.countryIso2 === 'MY' || f.countryIso2 === 'SG')
        .map((f) => f.id);
      title = `Malacca Strait & Johor/Singapore Hub Disruption (${seedIds.length} facilities)`;
    }

    const affectedNodes = new Set<string>();
    const affectedEdges = new Set<string>();
    const tier1Ids = new Set<string>();
    const skuShareMap = new Map<string, { sku: NetworkData['productSkus'][number]; share: number }>();
    const backups: { forFacility: string; backupName: string; qualified: boolean }[] = [];

    for (const sid of seedIds) {
      const fac = network.facilities.find((f) => f.id === sid);
      if (fac?.backupName) {
        backups.push({
          forFacility: fac.name,
          backupName: fac.backupName,
          qualified: fac.backupQualified
        });
      }
      const imp = computeDownstreamImpact(sid, network);
      imp.affectedNodes.forEach((n) => affectedNodes.add(n));
      imp.affectedEdges.forEach((e) => affectedEdges.add(e));
      imp.tier1Ids.forEach((t1) => tier1Ids.add(t1));
      for (const s of imp.impactedSkus) {
        const prev = skuShareMap.get(s.sku.id)?.share || 0;
        skuShareMap.set(s.sku.id, { sku: s.sku, share: Math.min(1, prev + s.share) });
      }
    }

    const impactedSkus = Array.from(skuShareMap.values())
      .map((x) => ({ sku: x.sku, share: x.share, revM: x.sku.annualRevenueM * x.share }))
      .sort((a, b) => b.revM - a.revM);

    const totalRevM = impactedSkus.reduce((acc, s) => acc + s.revM, 0);
    const hasQualifiedBackup = backups.some((b) => b.qualified);
    const reduction = failoverActive
      ? hasQualifiedBackup
        ? 0.65
        : backups.length > 0
        ? 0.25
        : 0
      : 0;

    return {
      seedIds: new Set(seedIds),
      title,
      affectedNodes,
      affectedEdges,
      tier1Ids: Array.from(tier1Ids),
      impactedSkus,
      totalRevM,
      mitigatedRevM: totalRevM * (1 - reduction),
      backups,
      hasQualifiedBackup
    };
  }, [network, simMode, failoverActive]);

  const hoverLineage = useMemo(() => {
    if (!network || !hoveredNodeId) return null;
    return computeLineage(hoveredNodeId, network.supplyEdges);
  }, [network, hoveredNodeId]);

  // SVG Layout coordinates
  const graphLayout = useMemo(() => {
    if (!network) return { positions: new Map<string, { x: number; y: number }>(), svgHeight: 580 };
    const positions = new Map<string, { x: number; y: number }>();
    const tierLists: Record<number, { id: string }[]> = {
      3: network.facilities.filter((f) => f.tier === 3).sort((a, b) => a.id.localeCompare(b.id)),
      2: network.facilities.filter((f) => f.tier === 2).sort((a, b) => a.id.localeCompare(b.id)),
      1: network.facilities.filter((f) => f.tier === 1).sort((a, b) => a.id.localeCompare(b.id)),
      0: [...network.productSkus].sort((a, b) => b.annualRevenueM - a.annualRevenueM)
    };
    const maxCount = Math.max(...Object.values(tierLists).map((l) => l.length));
    const svgHeight = Math.max(580, 68 + maxCount * (NODE_H + 22));

    for (const tier of [3, 2, 1, 0]) {
      const list = tierLists[tier];
      const totalH = list.length * NODE_H + Math.max(0, list.length - 1) * 20;
      const startY = Math.max(54, (svgHeight - totalH) / 2 + 16);
      list.forEach((item, idx) => {
        positions.set(item.id, { x: TIER_X[tier], y: startY + idx * (NODE_H + 20) });
      });
    }
    return { positions, svgHeight };
  }, [network]);

  if (loading || !network) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600 text-sm">
        <div className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-brand-600" />
          <span>Loading P&amp;G Sub-Tier Supplier Risk Network...</span>
        </div>
      </div>
    );
  }

  const totalPortfolioM = network.productSkus.reduce((acc, s) => acc + s.annualRevenueM, 0);
  const criticalSpofCount = spofRegister.filter((s) => s.severity === 'critical').length;
  const expiringCertCount = network.certifications.filter((c) => daysUntil(c.expiresAt) <= 60).length;
  const pendingDocsCount = network.extractionDocuments.filter((d) => d.status === 'NEEDS_REVIEW').length;

  const selectedFacility = network.facilities.find((f) => f.id === selectedNodeId) || null;
  const selectedSku = network.productSkus.find((s) => s.id === selectedNodeId) || null;
  const selectedNotes = notes.filter((n) => n.facilityId === selectedNodeId);
  const activeDoc =
    network.extractionDocuments.find((d) => d.id === selectedDocId) ||
    network.extractionDocuments[0] ||
    null;

  function getFacilityNodeVisual(f: Facility) {
    if (lens === 'spof') {
      const s = spofMap.get(f.id);
      if (s?.severity === 'critical') return { stroke: '#dc2626', badge: `SPOF · ${s.tier1Fanout} Plants`, color: '#b91c1c' };
      if (s?.severity === 'warning') return { stroke: '#d97706', badge: `${s.tier1Fanout} Plants · $${s.revenueAtRiskM.toFixed(0)}M`, color: '#b45309' };
      return { stroke: '#059669', badge: f.tier === 1 ? 'P&G Tier-1 Plant' : 'Diversified', color: '#047857' };
    }
    if (lens === 'geo') {
      if (f.geoRisk >= 55 || f.waterStress >= 4.3) return { stroke: '#dc2626', badge: `${f.countryIso2} · WS ${f.waterStress}`, color: '#b91c1c' };
      if (f.geoRisk >= 40 || f.waterStress >= 3.5) return { stroke: '#d97706', badge: `${f.countryIso2} · WS ${f.waterStress}`, color: '#b45309' };
      return { stroke: '#059669', badge: `${f.countryIso2} · Low Risk`, color: '#047857' };
    }
    if (lens === 'cert') {
      const cs = getFacilityCertStatus(f.id, network!.certifications);
      if (cs.level === 'error') return { stroke: '#dc2626', badge: cs.label, color: '#b91c1c' };
      if (cs.level === 'warning') return { stroke: '#d97706', badge: cs.label, color: '#b45309' };
      return { stroke: '#059669', badge: 'Certs Valid', color: '#047857' };
    }
    const pct = Math.round(f.aiConfidence * 100);
    if (pct < 85) return { stroke: '#dc2626', badge: `${pct}% BOM Only`, color: '#b91c1c' };
    if (pct < 92) return { stroke: '#d97706', badge: `${pct}% Review`, color: '#b45309' };
    return { stroke: '#059669', badge: `${pct}% Verified`, color: '#047857' };
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-brand-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              P&amp;G
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                  Sub-Tier Supplier Risk Mapper
                </h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-brand-50 text-brand-600 border border-brand-100 font-semibold">
                  CPG Pilot Portfolio
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                Multi-tier visibility across Tide, Gillette, Pampers, Olay, Head &amp; Shoulders, Dawn, Bounty &amp; Oral-B
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {simMode && (
              <button
                onClick={() => {
                  setSimMode('');
                  setFailoverActive(false);
                }}
                className="text-xs px-3 py-1.5 rounded-md bg-red-50 text-red-700 border border-red-200 font-semibold hover:bg-red-100"
              >
                Clear Outage Simulation
              </button>
            )}
            <button
              onClick={() => setActiveTab('intake')}
              className="text-xs px-3 py-1.5 rounded-md bg-white border border-slate-200 text-slate-700 hover:border-brand-600 flex items-center gap-1.5 font-medium"
            >
              <FileText className="w-3.5 h-3.5 text-brand-600" />
              <span>AI Review Queue</span>
              <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 font-bold">
                {pendingDocsCount}
              </span>
            </button>

            {user ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <span className="text-xs text-slate-600 hidden md:inline max-w-[160px] truncate">
                  {user.email}
                </span>
                <button
                  onClick={handleResetPilot}
                  disabled={busyAction === 'reset'}
                  title="Restore initial P&G pilot demo data"
                  className="text-xs px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  Reset Pilot
                </button>
                <button
                  onClick={() => signOutUser()}
                  className="text-xs px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => ensureSignedIn()}
                className="text-xs px-3 py-1.5 rounded-md bg-brand-600 text-white font-semibold hover:bg-brand-700 flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 space-y-4">
        {/* Toast & Error Alerts */}
        {toast && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 font-medium flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{toast}</span>
            </div>
            <button onClick={() => setToast(null)} className="text-emerald-700 underline">
              Dismiss
            </button>
          </div>
        )}

        {(authError || apiError) && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{authError || apiError}</span>
            </div>
            {showOpenInBrowser && (
              <a
                href={getStandaloneUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded bg-red-700 text-white font-semibold hover:bg-red-800"
              >
                Open in Browser to Sign In
              </a>
            )}
          </div>
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm">
            <div className="text-xs text-slate-500 font-medium">P&amp;G Pilot Revenue Mapped</div>
            <div className="text-2xl font-bold text-brand-600 font-mono mt-1">
              ${totalPortfolioM.toFixed(0)}M
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {network.productSkus.length} Hero SKUs · {network.facilities.length} Facilities (T1–T3)
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm">
            <div className="text-xs text-slate-500 font-medium">Critical SPOF Diamonds</div>
            <div
              className={`text-2xl font-bold font-mono mt-1 ${
                criticalSpofCount > 0 ? 'text-red-600' : 'text-emerald-600'
              }`}
            >
              {criticalSpofCount}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Convergent Tier-2 bottlenecks lacking backup
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm">
            <div className="text-xs text-slate-500 font-medium">Certs Expiring ≤60 Days</div>
            <div
              className={`text-2xl font-bold font-mono mt-1 ${
                expiringCertCount > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
            >
              {expiringCertCount}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              RSPO MB, ISCC PLUS, ISO 22716 &amp; ISO 13485
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-sm">
            <div className="text-xs text-slate-500 font-medium">Tier-2 Geographic HHI</div>
            <div
              className={`text-2xl font-bold font-mono mt-1 ${
                tier2Hhi.hhi > 2500 ? 'text-red-600' : 'text-amber-600'
              }`}
            >
              {tier2Hhi.hhi.toLocaleString()}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {tier2Hhi.hhi > 2500 ? 'High Concentration (>2,500)' : 'Moderate Concentration'}
            </div>
          </div>
        </section>

        {/* Tabs */}
        <nav className="flex items-center gap-6 border-b border-slate-200 overflow-x-auto whitespace-nowrap text-xs font-medium">
          {[
            { id: 'graph', label: 'Dependency Graph & What-If', icon: Network },
            { id: 'intake', label: `AI Extraction Queue (${pendingDocsCount})`, icon: Upload },
            { id: 'concentration', label: 'SPOF Register & Regional HHI', icon: Globe2 },
            { id: 'certs', label: 'Certification Vault', icon: ShieldCheck }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabKey)}
                className={`py-2.5 flex items-center gap-1.5 border-b-2 transition ${
                  active
                    ? 'border-brand-600 text-brand-600 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* ==================== TAB 1: GRAPH & WHAT-IF ==================== */}
        {activeTab === 'graph' && (
          <div className="space-y-3">
            {/* Lens + Outage Controls */}
            <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shadow-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-500 mr-1">Risk Lens:</span>
                {(
                  [
                    ['spof', 'SPOF Bottlenecks'],
                    ['geo', 'Geo & Water Stress'],
                    ['cert', 'Cert Health'],
                    ['confidence', 'Evidence Confidence']
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setLens(key)}
                    className={`text-xs px-2.5 py-1.5 rounded-md border font-medium transition ${
                      lens === key
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="sim-select" className="text-xs font-semibold text-slate-500">
                  What-If Disruption:
                </label>
                <select
                  id="sim-select"
                  value={simMode}
                  onChange={(e) => {
                    setSimMode(e.target.value);
                    setFailoverActive(false);
                  }}
                  className="text-xs px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-slate-800"
                >
                  <option value="">None (Normal Operations)</option>
                  <option value="node:T2-OLEO">Pasir Gudang Oleochemicals Shutdown (Tide + Dawn + H&amp;S + Olay)</option>
                  <option value="node:T2-BLAD">Solingen Precision Blades Halt (Gillette Sole Source)</option>
                  <option value="node:T2-SAP">Himeji SAP Core Polymer Outage (Pampers)</option>
                  <option value="node:T2-PEPT">Osaka Peptide BioLab Shutdown (Olay Regenerist)</option>
                  <option value="node:T2-RESN">Jurong Island PCR Resin &amp; PVA Film Halt (4 Plants)</option>
                  <option value="strait:MY-SG">Malacca Strait / Johor-Singapore Port Disruption</option>
                  <option value="node:T2-PULP">Arauco BioPulp Wildfire / Drought Cut (Pampers + Bounty)</option>
                  <option value="node:T2-BRST">Suzhou Precision Moldings Customs Hold (Oral-B + Gillette)</option>
                </select>
              </div>
            </div>

            {/* Active Simulation Banner */}
            {simulation && (
              <div className="rounded-lg border border-red-300 bg-red-50 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-red-900 font-semibold">
                  <Zap className="w-4 h-4 text-red-600 shrink-0" />
                  <span>
                    {simulation.title} —{' '}
                    {failoverActive
                      ? `$${simulation.mitigatedRevM.toFixed(1)}M remaining exposure (down from $${simulation.totalRevM.toFixed(1)}M via backup failover)`
                      : `$${simulation.totalRevM.toFixed(1)}M Revenue-at-Risk across ${simulation.impactedSkus.length} P&G SKUs & ${simulation.tier1Ids.length} Tier-1 plants`}
                  </span>
                </div>
                <button
                  disabled={simulation.backups.length === 0}
                  onClick={() => setFailoverActive((v) => !v)}
                  className={`px-3 py-1.5 rounded-md border font-semibold shrink-0 ${
                    simulation.backups.length === 0
                      ? 'bg-red-100 text-red-400 border-red-200 cursor-not-allowed'
                      : 'bg-white text-slate-900 border-slate-300 hover:border-brand-600'
                  }`}
                >
                  {simulation.backups.length === 0
                    ? 'No Alternate Supplier Mapped'
                    : failoverActive
                    ? 'Disable Backup Failover'
                    : 'Simulate Backup Failover'}
                </button>
              </div>
            )}

            {/* Graph + Inspector Layout */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className="xl:col-span-8 bg-white border border-slate-200 rounded-lg p-3 shadow-sm min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pb-2 mb-2 border-b border-slate-100">
                  <span>
                    {lens === 'spof' && 'Red = Shared diamond bottleneck lacking qualified backup · Amber = Multi-plant link · Green = Diversified'}
                    {lens === 'geo' && 'Red = Elevated regional risk or severe water stress (≥4.3/5) · Amber = Moderate · Green = Low'}
                    {lens === 'cert' && 'Red = Expired or ≤30d remaining · Amber = Expiring 31–60d · Green = Valid >60d'}
                    {lens === 'confidence' && 'Red = BOM-only unverified (<85%) · Amber = Pending review · Green = Verified certificate (≥92%)'}
                  </span>
                  <span className="font-medium">Click any node to inspect · Hover to trace lineage</span>
                </div>
                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 970 ${graphLayout.svgHeight}`}
                    className="w-full min-w-[780px] h-auto block select-none"
                    role="img"
                    aria-label="P&G multi-tier supply chain dependency graph"
                  >
                    {[
                      { x: TIER_X[3], title: 'TIER 3 · FEEDSTOCKS' },
                      { x: TIER_X[2], title: 'TIER 2 · CHEM / SAP / RESIN / PULP' },
                      { x: TIER_X[1], title: 'TIER 1 · P&G PLANTS' },
                      { x: TIER_X[0], title: 'P&G PILOT SKUS' }
                    ].map((h) => (
                      <g key={h.title}>
                        <text x={h.x} y={24} fill="#64748b" fontSize={12} fontWeight={700}>
                          {h.title}
                        </text>
                        <line x1={h.x} y1={32} x2={h.x + NODE_W} y2={32} stroke="#e2e8f0" strokeWidth={1} />
                      </g>
                    ))}

                    {/* Edges */}
                    {network.supplyEdges.map((e) => {
                      const p1 = graphLayout.positions.get(e.srcId);
                      const p2 = graphLayout.positions.get(e.dstId);
                      if (!p1 || !p2) return null;
                      const x1 = p1.x + NODE_W;
                      const y1 = p1.y + NODE_H / 2;
                      const x2 = p2.x;
                      const y2 = p2.y + NODE_H / 2;
                      const dx = (x2 - x1) * 0.5;
                      const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
                      const key = `${e.srcId}->${e.dstId}`;

                      let stroke = '#cbd5e1';
                      let width = e.isSoleSource ? 2.4 : 1.6;
                      let opacity = 0.85;
                      let dash = e.isSoleSource ? undefined : '4 3';

                      if (simulation) {
                        if (simulation.affectedEdges.has(key)) {
                          stroke = failoverActive && simulation.hasQualifiedBackup ? '#d97706' : '#dc2626';
                          width = 3;
                          opacity = 1;
                          dash = undefined;
                        } else {
                          opacity = 0.16;
                        }
                      } else if (hoverLineage) {
                        if (hoverLineage.edgeKeys.has(key)) {
                          stroke = '#003da5';
                          width = 2.8;
                          opacity = 1;
                        } else {
                          opacity = 0.15;
                        }
                      } else if (lens === 'spof' && e.isSoleSource && e.edgeKind === 'SUPPLY') {
                        stroke = '#fca5a5';
                      }

                      return (
                        <path
                          key={e.id}
                          d={d}
                          fill="none"
                          stroke={stroke}
                          strokeWidth={width}
                          strokeOpacity={opacity}
                          strokeDasharray={dash}
                        />
                      );
                    })}

                    {/* Facility Nodes */}
                    {network.facilities.map((f) => {
                      const p = graphLayout.positions.get(f.id);
                      if (!p) return null;
                      const vis = getFacilityNodeVisual(f);
                      const isSel = selectedNodeId === f.id;
                      let opacity = 1;
                      let stroke = vis.stroke;
                      let strokeW = isSel ? 2.8 : 1.5;

                      if (simulation) {
                        if (simulation.seedIds.has(f.id)) {
                          stroke = '#dc2626';
                          strokeW = 3;
                        } else if (simulation.affectedNodes.has(f.id)) {
                          stroke = failoverActive && simulation.hasQualifiedBackup ? '#d97706' : '#dc2626';
                          strokeW = 2.2;
                        } else {
                          opacity = 0.22;
                        }
                      } else if (hoverLineage && !hoverLineage.nodes.has(f.id)) {
                        opacity = 0.26;
                      }

                      return (
                        <g
                          key={f.id}
                          opacity={opacity}
                          className="cursor-pointer"
                          onClick={() => setSelectedNodeId(f.id)}
                          onMouseEnter={() => setHoveredNodeId(f.id)}
                          onMouseLeave={() => setHoveredNodeId(null)}
                        >
                          {simulation?.seedIds.has(f.id) && (
                            <rect
                              x={p.x - 3}
                              y={p.y - 3}
                              width={NODE_W + 6}
                              height={NODE_H + 6}
                              rx={10}
                              fill="none"
                              stroke="#dc2626"
                              className="pulse-ring"
                            />
                          )}
                          <rect
                            x={p.x}
                            y={p.y}
                            width={NODE_W}
                            height={NODE_H}
                            rx={8}
                            fill={isSel ? '#f8fafc' : '#ffffff'}
                            stroke={stroke}
                            strokeWidth={strokeW}
                          />
                          <rect x={p.x} y={p.y} width={5} height={NODE_H} rx={2} fill={stroke} />
                          <text x={p.x + 12} y={p.y + 21} fill="#0f172a" fontSize={12} fontWeight={700}>
                            {truncate(f.name, 24)}
                          </text>
                          <text x={p.x + 12} y={p.y + 39} fill="#64748b" fontSize={12}>
                            {truncate(`${f.adminRegion}, ${f.countryIso2}`, 24)}
                          </text>
                          <text x={p.x + 12} y={p.y + 58} fill={vis.color} fontSize={12} fontWeight={600}>
                            {truncate(vis.badge, 24)}
                          </text>
                        </g>
                      );
                    })}

                    {/* SKU Nodes */}
                    {network.productSkus.map((s) => {
                      const p = graphLayout.positions.get(s.id);
                      if (!p) return null;
                      const isSel = selectedNodeId === s.id;
                      let opacity = 1;
                      let stroke = '#003da5';
                      let strokeW = isSel ? 2.8 : 1.5;

                      if (simulation) {
                        if (simulation.affectedNodes.has(s.id)) {
                          stroke = failoverActive && simulation.hasQualifiedBackup ? '#d97706' : '#dc2626';
                          strokeW = 2.4;
                        } else {
                          opacity = 0.22;
                        }
                      } else if (hoverLineage && !hoverLineage.nodes.has(s.id)) {
                        opacity = 0.26;
                      }

                      return (
                        <g
                          key={s.id}
                          opacity={opacity}
                          className="cursor-pointer"
                          onClick={() => setSelectedNodeId(s.id)}
                          onMouseEnter={() => setHoveredNodeId(s.id)}
                          onMouseLeave={() => setHoveredNodeId(null)}
                        >
                          <rect
                            x={p.x}
                            y={p.y}
                            width={NODE_W}
                            height={NODE_H}
                            rx={8}
                            fill={isSel ? '#eef4ff' : '#ffffff'}
                            stroke={stroke}
                            strokeWidth={strokeW}
                          />
                          <rect x={p.x} y={p.y} width={5} height={NODE_H} rx={2} fill={stroke} />
                          <text x={p.x + 12} y={p.y + 21} fill="#0f172a" fontSize={12} fontWeight={700}>
                            {truncate(`${s.brand} · ${s.category}`, 24)}
                          </text>
                          <text x={p.x + 12} y={p.y + 39} fill="#64748b" fontSize={12}>
                            {truncate(s.name, 24)}
                          </text>
                          <text x={p.x + 12} y={p.y + 58} fill="#003da5" fontSize={12} fontWeight={700}>
                            ${s.annualRevenueM.toFixed(0)}M · {s.launchQuarter}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Inspector Panel */}
              <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-4">
                {simulation && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-red-900 uppercase tracking-wide">
                        Outage Blast Radius
                      </span>
                      <span className="font-mono text-sm font-bold text-red-700">
                        ${(failoverActive ? simulation.mitigatedRevM : simulation.totalRevM).toFixed(1)}M
                      </span>
                    </div>
                    <div className="bg-white rounded border border-red-100 divide-y divide-slate-100 px-2.5">
                      {simulation.impactedSkus.map((item) => (
                        <div key={item.sku.id} className="py-1.5 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 truncate pr-2">
                            {item.sku.brand} — {item.sku.name}
                          </span>
                          <span className="font-mono font-semibold text-red-600 shrink-0">
                            ${item.revM.toFixed(1)}M
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="bg-white rounded border border-red-100 p-2 text-xs space-y-1">
                      <div className="font-semibold text-slate-500">Alternate Backup Readiness</div>
                      {simulation.backups.length === 0 ? (
                        <div className="text-red-700 font-semibold">Sole source — zero backup facilities mapped.</div>
                      ) : (
                        simulation.backups.map((b) => (
                          <div key={b.forFacility} className="flex items-center justify-between gap-2">
                            <span className="text-slate-700 truncate">{b.backupName}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-xs font-semibold shrink-0 ${
                                b.qualified
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {b.qualified ? 'Qualified' : 'Needs Qualification'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {selectedFacility && (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                            Tier {selectedFacility.tier} · {selectedFacility.facilityType.replace('_', ' ')}
                          </span>
                          <span className="font-mono text-slate-400">{selectedFacility.osId}</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mt-1">{selectedFacility.name}</h3>
                        <p className="text-xs text-slate-500">
                          {selectedFacility.adminRegion}, {countryLabel(selectedFacility.countryIso2)} · Port{' '}
                          <span className="font-mono">{selectedFacility.exportPort}</span>
                        </p>
                      </div>
                      {selectedFacility.tier >= 2 && (
                        <button
                          onClick={() => {
                            setSimMode(`node:${selectedFacility.id}`);
                            setFailoverActive(false);
                          }}
                          className="text-xs px-2.5 py-1.5 rounded-md bg-red-50 text-red-700 border border-red-200 font-semibold hover:bg-red-100 shrink-0"
                        >
                          Simulate Outage
                        </button>
                      )}
                    </div>

                    {(() => {
                      const imp = computeDownstreamImpact(selectedFacility.id, network);
                      const facCerts = network.certifications.filter((c) => c.facilityId === selectedFacility.id);
                      const outEdges = network.supplyEdges.filter((e) => e.srcId === selectedFacility.id);
                      return (
                        <>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200">
                              <div className="text-slate-500">Rev at Risk</div>
                              <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                                ${imp.revenueAtRiskM.toFixed(1)}M
                              </div>
                            </div>
                            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200">
                              <div className="text-slate-500">Water Stress</div>
                              <div
                                className={`font-mono font-bold text-sm mt-0.5 ${
                                  selectedFacility.waterStress >= 4.3 ? 'text-red-600' : 'text-slate-900'
                                }`}
                              >
                                {selectedFacility.waterStress}/5.0
                              </div>
                            </div>
                            <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200">
                              <div className="text-slate-500">Confidence</div>
                              <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                                {Math.round(selectedFacility.aiConfidence * 100)}%
                              </div>
                            </div>
                          </div>

                          <div className="p-2.5 rounded-md bg-slate-50 border border-slate-200 text-xs flex items-center justify-between gap-2">
                            <span className="text-slate-500 font-medium">Backup Source:</span>
                            {selectedFacility.backupName ? (
                              <span className="font-semibold text-slate-800 text-right">
                                {selectedFacility.backupName}{' '}
                                <span
                                  className={`ml-1 px-1.5 py-0.5 rounded border ${
                                    selectedFacility.backupQualified
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}
                                >
                                  {selectedFacility.backupQualified ? 'Qualified' : 'Pending Audit'}
                                </span>
                              </span>
                            ) : (
                              <span className="text-red-600 font-bold">None (Sole Source)</span>
                            )}
                          </div>

                          <div>
                            <div className="text-xs font-semibold text-slate-500 mb-1.5">
                              Active Certifications ({facCerts.length})
                            </div>
                            <div className="divide-y divide-slate-100 border border-slate-200 rounded-md px-2.5">
                              {facCerts.map((c) => {
                                const d = daysUntil(c.expiresAt);
                                const tone =
                                  d <= 30
                                    ? 'bg-red-50 text-red-700 border-red-200'
                                    : d <= 60
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200';
                                return (
                                  <div key={c.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                                    <div className="min-w-0">
                                      <div className="font-semibold text-slate-900">{c.standard}</div>
                                      <div className="text-slate-500 font-mono truncate">
                                        {c.certNumber} · {c.issuingBody}
                                      </div>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded border font-semibold shrink-0 ${tone}`}>
                                      {d < 0 ? `Expired ${Math.abs(d)}d` : `${d}d left`}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <div className="text-xs font-semibold text-slate-500 mb-1.5">
                              Downstream Supply Links ({outEdges.length})
                            </div>
                            <div className="divide-y divide-slate-100 border border-slate-200 rounded-md px-2.5">
                              {outEdges.map((e) => {
                                const targetName =
                                  network.facilities.find((x) => x.id === e.dstId)?.name ||
                                  network.productSkus.find((x) => x.id === e.dstId)?.name ||
                                  e.dstId;
                                return (
                                  <div key={e.id} className="py-1.5 flex items-center justify-between gap-2 text-xs">
                                    <div className="min-w-0">
                                      <div className="font-medium text-slate-900 truncate">→ {targetName}</div>
                                      <div className="text-slate-500 truncate">
                                        {e.materialName} · {e.evidenceType}
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <div className="font-mono font-semibold">{Math.round(e.volumeShare * 100)}%</div>
                                      {e.isSoleSource && (
                                        <div className="text-red-600 font-bold">Sole</div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      );
                    })()}

                    {/* Analyst Mitigation Notes (Owner-scoped personal notes) */}
                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">
                          My Mitigation Notes
                        </span>
                        {!user && (
                          <span className="text-xs text-slate-400">Sign in on save</span>
                        )}
                      </div>
                      <form onSubmit={handleAddNote} className="space-y-2">
                        <div className="flex gap-2">
                          <select
                            value={notePriority}
                            onChange={(e) => setNotePriority(e.target.value as 'HIGH' | 'MEDIUM' | 'LOW')}
                            className="text-xs px-2 py-1.5 rounded-md border border-slate-300 bg-white"
                          >
                            <option value="HIGH">High</option>
                            <option value="MEDIUM">Med</option>
                            <option value="LOW">Low</option>
                          </select>
                          <input
                            type="text"
                            value={noteInput}
                            onChange={(e) => setNoteInput(e.target.value)}
                            maxLength={500}
                            placeholder="Log dual-sourcing or renewal action..."
                            className="flex-1 min-w-0 text-xs px-2.5 py-1.5 rounded-md border border-slate-300 focus:outline-none focus:border-brand-600"
                          />
                          <button
                            type="submit"
                            disabled={busyAction === 'note'}
                            className="text-xs px-2.5 py-1.5 rounded-md bg-brand-600 text-white font-semibold hover:bg-brand-700 shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </form>
                      {selectedNotes.length > 0 && (
                        <div className="space-y-1.5">
                          {selectedNotes.map((n) => (
                            <div
                              key={n.id}
                              className="p-2 rounded bg-slate-50 border border-slate-200 text-xs flex items-start justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <span
                                  className={`inline-block mr-1.5 px-1.5 py-0.2 rounded font-semibold ${
                                    n.priority === 'HIGH'
                                      ? 'bg-red-100 text-red-700'
                                      : n.priority === 'MEDIUM'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  {n.priority}
                                </span>
                                <span className="text-slate-800 break-words">{n.body}</span>
                              </div>
                              <button
                                onClick={() => handleDeleteNote(n.id)}
                                className="text-slate-400 hover:text-red-600 shrink-0"
                                aria-label="Delete note"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {selectedSku && (
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs px-2 py-0.5 rounded bg-brand-50 text-brand-600 font-semibold">
                          {selectedSku.brand} · {selectedSku.category}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 mt-1">{selectedSku.name}</h3>
                        <p className="text-xs font-mono text-slate-500">{selectedSku.skuCode}</p>
                      </div>
                      <span className="text-base font-mono font-bold text-brand-600">
                        ${selectedSku.annualRevenueM.toFixed(0)}M
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                        <div className="text-slate-500">Launch Target</div>
                        <div className="font-semibold mt-0.5">{selectedSku.launchQuarter}</div>
                      </div>
                      <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                        <div className="text-slate-500">Required Claims</div>
                        <div className="font-semibold mt-0.5">{selectedSku.complianceClaims.join(', ')}</div>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-500 mb-1.5">Tier-1 Plant Allocation</div>
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-md px-2.5">
                        {network.supplyEdges
                          .filter((e) => e.dstId === selectedSku.id)
                          .map((e) => (
                            <div key={e.id} className="py-2 flex justify-between text-xs">
                              <span className="font-medium text-slate-800">
                                {network.facilities.find((f) => f.id === e.srcId)?.name}
                              </span>
                              <span className="font-mono font-semibold">{Math.round(e.volumeShare * 100)}%</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                )}
              </aside>
            </div>
          </div>
        )}

        {/* ==================== TAB 2: AI EXTRACTION WORKBENCH ==================== */}
        {activeTab === 'intake' && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    AI Compliance Document Extraction &amp; Entity Resolution
                  </h2>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${
                      network.multimodalAiReady
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {network.multimodalAiReady ? 'Multimodal PDF AI Active' : 'Standard Document Parser'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload RSPO, ISCC PLUS, ISO 22716, ISO 13485, FSC, or COA compliance files to extract entities, match against canonical facilities, and commit renewals directly to the graph.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.csv"
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busyAction === 'extract'}
                  className="text-xs px-3 py-2 rounded-md border border-slate-300 bg-white text-slate-800 font-semibold hover:border-brand-600 flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Certificate / BOM</span>
                </button>
                <button
                  onClick={() => handleExtractDocument({ preset: 'rotterdam_backup' })}
                  disabled={busyAction === 'extract'}
                  className="text-xs px-3 py-2 rounded-md bg-brand-600 text-white font-semibold hover:bg-brand-700"
                >
                  + Rotterdam Surfactant Backup
                </button>
                <button
                  onClick={() => handleExtractDocument({ preset: 'basel_olay_backup' })}
                  disabled={busyAction === 'extract'}
                  className="text-xs px-3 py-2 rounded-md border border-brand-100 bg-brand-50 text-brand-600 font-semibold hover:bg-brand-100"
                >
                  + Basel Olay Backup
                </button>
                <button
                  onClick={() => handleExtractDocument({ preset: 'suzhou_iso' })}
                  disabled={busyAction === 'extract'}
                  className="text-xs px-3 py-2 rounded-md border border-slate-200 bg-slate-50 text-slate-700 font-semibold hover:border-slate-400"
                >
                  + Suzhou ISO 13485
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Queue List */}
              <div className="lg:col-span-4 space-y-2">
                {network.extractionDocuments.map((docItem) => {
                  const isSel = activeDoc?.id === docItem.id;
                  const approved = docItem.status === 'APPROVED';
                  return (
                    <button
                      key={docItem.id}
                      onClick={() => setSelectedDocId(docItem.id)}
                      className={`w-full text-left p-3 rounded-lg border transition shadow-sm ${
                        isSel
                          ? 'bg-white border-brand-600 ring-1 ring-brand-600'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-slate-500">{docItem.docType}</span>
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                            approved
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {approved ? 'Committed' : 'Needs Review'}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 mt-1 break-all">
                        {docItem.fileName}
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mt-1.5">
                        <span>{docItem.entityMatch?.matchedLabel || 'Matched Facility'}</span>
                        <span className="font-mono font-semibold">
                          {Math.round(docItem.overallConfidence * 100)}% conf
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected Document Detail */}
              {activeDoc && (
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-3 border-b border-slate-200">
                    <div className="min-w-0">
                      <div className="text-xs font-mono text-slate-500">{activeDoc.docType}</div>
                      <h3 className="text-sm font-bold text-slate-900 mt-0.5 break-all">
                        {activeDoc.fileName}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">{activeDoc.summary}</p>
                    </div>
                    {activeDoc.status === 'NEEDS_REVIEW' ? (
                      <button
                        onClick={() => handleApproveDoc(activeDoc.id)}
                        disabled={busyAction === `approve:${activeDoc.id}`}
                        className="text-xs px-4 py-2 rounded-md bg-brand-600 text-white font-semibold hover:bg-brand-700 shrink-0"
                      >
                        {busyAction === `approve:${activeDoc.id}`
                          ? 'Committing...'
                          : 'Approve & Commit to Graph'}
                      </button>
                    ) : (
                      <span className="text-xs px-3 py-1.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold shrink-0">
                        Committed{activeDoc.reviewedBy ? ` · ${activeDoc.reviewedBy}` : ''}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-500">Extracted Compliance Fields</div>
                      <div className="rounded-md border border-slate-200 divide-y divide-slate-100 bg-slate-50">
                        {activeDoc.extractedFields.map((field) => (
                          <div key={field.label} className="p-2.5 text-xs">
                            <div className="flex items-center justify-between text-slate-500">
                              <span>{field.label}</span>
                              <span
                                className={`font-mono font-semibold ${
                                  field.confidence >= 0.92 ? 'text-emerald-700' : 'text-amber-700'
                                }`}
                              >
                                {Math.round(field.confidence * 100)}%
                              </span>
                            </div>
                            <div className="font-semibold text-slate-900 mt-0.5">{field.value}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-500">
                        Canonical Entity Resolution (Open Supply Hub)
                      </div>
                      <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2.5 text-xs">
                        <div>
                          <div className="text-slate-500">Extracted Entity Name</div>
                          <div className="font-semibold text-slate-900 mt-0.5">
                            {activeDoc.entityMatch.extractedName}
                          </div>
                        </div>
                        <div className="p-3 rounded-md bg-brand-50 border border-brand-100 space-y-1">
                          <div className="font-bold text-brand-700">
                            Matched Facility: {activeDoc.entityMatch.matchedLabel}
                          </div>
                          <div className="font-mono text-brand-600">
                            OS ID: {activeDoc.entityMatch.osId}
                          </div>
                          <div className="flex items-center gap-4 pt-1 text-slate-700">
                            <span>
                              Name similarity:{' '}
                              <strong>{Math.round(activeDoc.entityMatch.trgmScore * 100)}%</strong>
                            </span>
                            <span>
                              Geo offset: <strong>{activeDoc.entityMatch.geoDistKm} km</strong>
                            </span>
                          </div>
                        </div>
                        <p className="text-slate-500">
                          Approving updates active certificates, backup qualification status, and upstream link confidence across the dependency graph immediately.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: SPOF REGISTER & REGIONAL HHI ==================== */}
        {activeTab === 'concentration' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Apparent vs. Hidden Geographic Concentration (HHI)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tier-1 P&amp;G plants appear concentrated in US/APAC converting hubs, while Tier-2 chemical, polymer, and resin capacity re-converges across Asia-Pacific bottlenecks.
                </p>
              </div>
              {[
                { title: 'Tier-1 P&G Manufacturing Plants', data: tier1Hhi },
                { title: 'Tier-2 Chemical, SAP, Resin & Pulp', data: tier2Hhi },
                { title: 'Tier-3 Raw Material Feedstocks', data: tier3Hhi }
              ].map((block) => (
                <div key={block.title} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{block.title}</span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded font-mono font-bold ${
                        block.data.hhi > 2500
                          ? 'bg-red-100 text-red-700'
                          : block.data.hhi >= 1500
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      HHI {block.data.hhi.toLocaleString()}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {block.data.shares.map((s) => (
                      <div key={s.country} className="text-xs space-y-0.5">
                        <div className="flex justify-between">
                          <span className="font-medium text-slate-700">{countryLabel(s.country)}</span>
                          <span className="font-mono text-slate-600">{s.pct.toFixed(1)}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-brand-600"
                            style={{ width: `${Math.min(100, s.pct)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3 min-w-0">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Sub-Tier SPOF Bottleneck Register</h2>
                <p className="text-xs text-slate-500">
                  Ranked by compounded downstream P&amp;G Revenue-at-Risk across all active SKUs.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-semibold">Facility</th>
                      <th className="py-2 px-2 font-semibold">Location</th>
                      <th className="py-2 px-2 font-semibold">Plant Fan-Out</th>
                      <th className="py-2 px-2 font-semibold">Rev at Risk</th>
                      <th className="py-2 px-2 font-semibold">Backup</th>
                      <th className="py-2 pl-2 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {spofRegister.map((row) => (
                      <tr key={row.facility.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3">
                          <div className="font-bold text-slate-900">{row.facility.name}</div>
                          <div className="text-slate-500">
                            Tier {row.facility.tier} · {row.facility.facilityType.replace('_', ' ')}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-slate-700">
                          {row.facility.adminRegion}, {row.facility.countryIso2}
                        </td>
                        <td
                          className={`py-2.5 px-2 font-mono font-bold ${
                            row.tier1Fanout >= 2 ? 'text-red-600' : 'text-slate-700'
                          }`}
                        >
                          {row.tier1Fanout} Plants
                        </td>
                        <td className="py-2.5 px-2 font-mono font-bold text-slate-900">
                          ${row.revenueAtRiskM.toFixed(1)}M
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`px-2 py-0.5 rounded font-semibold ${
                              row.facility.backupQualified
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : row.facility.backupName
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {row.facility.backupQualified
                              ? 'Qualified'
                              : row.facility.backupName
                              ? 'Pending'
                              : 'Sole Source'}
                          </span>
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <button
                            onClick={() => {
                              setSelectedNodeId(row.facility.id);
                              setSimMode(`node:${row.facility.id}`);
                              setFailoverActive(false);
                              setActiveTab('graph');
                            }}
                            className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 font-medium hover:border-brand-600 hover:text-brand-600"
                          >
                            Simulate
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: CERTIFICATION VAULT ==================== */}
        {activeTab === 'certs' && (
          <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Certification Vault &amp; Product Claim Cascade
                </h2>
                <p className="text-xs text-slate-500">
                  Tracks facility-level certifications and highlights P&amp;G SKUs whose compliance or sustainability claims are exposed.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {(
                  [
                    ['all', 'All'],
                    ['critical', 'Expired / ≤30d'],
                    ['soon', 'Expiring 31–60d'],
                    ['valid', 'Valid >60d']
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => setCertFilter(k)}
                    className={`px-2.5 py-1 rounded-md border font-medium ${
                      certFilter === k
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Facility</th>
                    <th className="py-2 px-2 font-semibold">Standard</th>
                    <th className="py-2 px-2 font-semibold">Certificate #</th>
                    <th className="py-2 px-2 font-semibold">Expiry Status</th>
                    <th className="py-2 px-2 font-semibold">Exposed P&amp;G SKUs</th>
                    <th className="py-2 pl-2 font-semibold text-right">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...network.certifications]
                    .map((c) => {
                      const fac = network.facilities.find((f) => f.id === c.facilityId);
                      const d = daysUntil(c.expiresAt);
                      const bucket = d <= 30 ? 'critical' : d <= 60 ? 'soon' : 'valid';
                      const imp = fac ? computeDownstreamImpact(fac.id, network) : null;
                      const matchingSkus = (imp?.impactedSkus || []).filter((s) =>
                        s.sku.complianceClaims.includes(c.standard)
                      );
                      return { cert: c, fac, days: d, bucket, matchingSkus, totalSkus: imp?.impactedSkus.length || 0 };
                    })
                    .filter((r) => certFilter === 'all' || r.bucket === certFilter)
                    .sort((a, b) => a.days - b.days)
                    .map((r) => (
                      <tr key={r.cert.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3">
                          <div className="font-bold text-slate-900">{r.fac?.name || r.cert.facilityId}</div>
                          <div className="text-slate-500">
                            Tier {r.fac?.tier} · {r.fac?.countryIso2}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-slate-900">{r.cert.standard}</td>
                        <td className="py-2.5 px-2 font-mono text-slate-500">{r.cert.certNumber}</td>
                        <td className="py-2.5 px-2">
                          <span
                            className={`px-2 py-0.5 rounded font-semibold border ${
                              r.days <= 30
                                ? 'bg-red-50 text-red-700 border-red-200'
                                : r.days <= 60
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {r.days < 0 ? `Expired ${Math.abs(r.days)}d ago` : `${r.days}d left (${r.cert.expiresAt})`}
                          </span>
                        </td>
                        <td className="py-2.5 px-2">
                          {r.matchingSkus.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {r.matchingSkus.map((s) => (
                                <span
                                  key={s.sku.id}
                                  className={`px-1.5 py-0.5 rounded border font-medium ${
                                    r.days <= 60
                                      ? 'bg-red-50 text-red-700 border-red-200'
                                      : 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {s.sku.brand}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-500">{r.totalSkus} linked SKUs (site audit)</span>
                          )}
                        </td>
                        <td className="py-2.5 pl-2 text-right text-slate-500">{r.cert.sourceLabel}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
