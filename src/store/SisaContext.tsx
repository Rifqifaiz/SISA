import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DROPBOX_POINTS } from '../data/dropboxPoints';
import {
  B3_COST_PER_KG,
  INITIAL_CLAIMS,
  INITIAL_CLUSTERS,
  INITIAL_LIVING_LAB_AUDITS,
  INITIAL_POINT_FILLS,
  INITIAL_SEALED_BAGS,
  getReconcileStatus,
} from '../data/seedData';
import type {
  Compartment,
  DisposalReason,
  KonsolSession,
  LivingLabAudit,
  LokasiSession,
  MilkRunCluster,
  PbfSession,
  PointClaim,
  RedeemedVoucher,
  RiskLevel,
  ScanClaimDraft,
  SealedBag,
  VoucherCatalogItem,
  WargaAccount,
} from '../types';

const STORAGE_KEY = 'sisa-catalyst-2027-v1';

interface ScannedDropbox {
  code: string;
  name: string;
  kecamatan: string;
}

interface PersistedState {
  version: 2;
  /** Akun simulasi opsional di Web Warga */
  wargaAccount: WargaAccount | null;
  /** True bila warga memilih "Lanjut Tanpa Login (Mode Cepat)" di pintu masuk Web Warga */
  wargaGuestEntered: boolean;
  /** Sesi login terpisah untuk Aplikasi Lokasi (TTK/Apoteker tuan rumah) */
  lokasiSession: LokasiSession | null;
  /** Sesi login terpisah untuk Konsol Operator / Akses Baca Dinkes-BPOM */
  konsolSession: KonsolSession | null;
  /** Sesi login terpisah untuk Portal Klien PBF (B2B) */
  pbfSession: PbfSession | null;
  /** Titik dropbox aktif yang dipindai di Web Warga */
  scannedDropbox: ScannedDropbox | null;
  /** Klaim foto Mode Berpoin (antrean + riwayat lintas Warga & Konsol) */
  claims: PointClaim[];
  /** Voucher mitra yang sudah ditukar warga */
  redeemedVouchers: RedeemedVoucher[];
  /** Titik lokasi yang sedang dipilih di Aplikasi Lokasi */
  activeLocationCode: string;
  /** Persentase isi kompartemen A/B/C per titik dropbox */
  pointFills: Record<string, Record<Compartment, number>>;
  /** Daftar kantong bersegel lintas Aplikasi Lokasi -> Konsol -> Portal PBF */
  sealedBags: SealedBag[];
  /** Klaster rute jemput dinamis (milk-run) B3 */
  clusters: MilkRunCluster[];
  /** Hasil audit sortir sampel fisik khusus fase living lab kampus */
  livingLabAudits: LivingLabAudit[];
}

function createInitialState(): PersistedState {
  return {
    version: 2,
    wargaAccount: null,
    wargaGuestEntered: false,
    lokasiSession: null,
    konsolSession: null,
    pbfSession: null,
    scannedDropbox: null,
    claims: INITIAL_CLAIMS,
    redeemedVouchers: [],
    activeLocationCode: '#00412',
    pointFills: INITIAL_POINT_FILLS,
    sealedBags: INITIAL_SEALED_BAGS,
    clusters: INITIAL_CLUSTERS,
    livingLabAudits: INITIAL_LIVING_LAB_AUDITS,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (parsed && parsed.version === 2 && Array.isArray(parsed.claims) && Array.isArray(parsed.sealedBags)) {
      return {
        ...createInitialState(),
        ...parsed,
        pointFills: { ...INITIAL_POINT_FILLS, ...(parsed.pointFills ?? {}) },
      };
    }
  } catch {
    /* abaikan penyimpanan rusak */
  }
  return createInitialState();
}

type Action =
  | { type: 'hydrate'; state: PersistedState }
  | { type: 'reset' }
  | { type: 'login_warga'; account: WargaAccount }
  | { type: 'enter_warga_guest' }
  | { type: 'logout_warga' }
  | { type: 'login_lokasi'; session: LokasiSession }
  | { type: 'logout_lokasi' }
  | { type: 'login_konsol'; session: KonsolSession }
  | { type: 'logout_konsol' }
  | { type: 'login_pbf'; session: PbfSession }
  | { type: 'logout_pbf' }
  | { type: 'scan_dropbox'; dropbox: ScannedDropbox }
  | { type: 'submit_claim'; claim: PointClaim }
  | { type: 'approve_claim'; id: string }
  | { type: 'reject_claim'; id: string; reason: string }
  | { type: 'redeem_voucher'; voucher: RedeemedVoucher }
  | { type: 'set_location'; code: string }
  | { type: 'mark_full'; code: string; compartment: Compartment }
  | { type: 'add_sealed_bag'; bag: SealedBag }
  | { type: 'handover_bag'; id: string; signatureDataUrl: string }
  | { type: 'schedule_cluster'; clusterId: string; manifestCode: string }
  | { type: 'record_reweigh'; bagId: string; reweighKg: number }
  | { type: 'add_audit'; audit: LivingLabAudit };

function reducer(state: PersistedState, action: Action): PersistedState {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'reset':
      return createInitialState();
    case 'login_warga':
      return { ...state, wargaAccount: action.account, wargaGuestEntered: true };
    case 'enter_warga_guest':
      return { ...state, wargaAccount: null, wargaGuestEntered: true };
    case 'logout_warga':
      return { ...state, wargaAccount: null, wargaGuestEntered: false };
    case 'login_lokasi':
      return { ...state, lokasiSession: action.session, activeLocationCode: action.session.pointCode };
    case 'logout_lokasi':
      return { ...state, lokasiSession: null };
    case 'login_konsol':
      return { ...state, konsolSession: action.session };
    case 'logout_konsol':
      return { ...state, konsolSession: null };
    case 'login_pbf':
      return { ...state, pbfSession: action.session };
    case 'logout_pbf':
      return { ...state, pbfSession: null };
    case 'scan_dropbox':
      return { ...state, scannedDropbox: action.dropbox };
    case 'submit_claim':
      return { ...state, claims: [action.claim, ...state.claims] };
    case 'approve_claim':
      return {
        ...state,
        claims: state.claims.map((c) =>
          c.id === action.id
            ? {
                ...c,
                status: 'disetujui',
                pointsAwarded: 20,
                rejectionReason: undefined,
                reviewedAt: new Date().toISOString(),
              }
            : c,
        ),
      };
    case 'reject_claim':
      return {
        ...state,
        claims: state.claims.map((c) =>
          c.id === action.id
            ? {
                ...c,
                status: 'ditolak',
                pointsAwarded: 0,
                rejectionReason: action.reason,
                reviewedAt: new Date().toISOString(),
              }
            : c,
        ),
      };
    case 'redeem_voucher':
      return { ...state, redeemedVouchers: [action.voucher, ...state.redeemedVouchers] };
    case 'set_location':
      return { ...state, activeLocationCode: action.code };
    case 'mark_full': {
      const current = state.pointFills[action.code] ?? { A: 50, B: 50, C: 50 };
      return {
        ...state,
        pointFills: {
          ...state.pointFills,
          [action.code]: { ...current, [action.compartment]: 100 },
        },
      };
    }
    case 'add_sealed_bag': {
      const current = state.pointFills[action.bag.pointCode] ?? { A: 50, B: 50, C: 50 };
      return {
        ...state,
        sealedBags: [action.bag, ...state.sealedBags],
        pointFills: {
          ...state.pointFills,
          [action.bag.pointCode]: { ...current, [action.bag.compartment]: 0 },
        },
      };
    }
    case 'handover_bag':
      return {
        ...state,
        sealedBags: state.sealedBags.map((b) =>
          b.id === action.id
            ? {
                ...b,
                stage: 'dijemput',
                handoverAt: new Date().toISOString(),
                signatureDataUrl: action.signatureDataUrl,
                manifestCode: b.manifestCode ?? 'MNF-2027-Q1-04',
              }
            : b,
        ),
      };
    case 'schedule_cluster': {
      const nowIso = new Date().toISOString();
      const targetCluster = state.clusters.find((c) => c.id === action.clusterId);
      return {
        ...state,
        clusters: state.clusters.map((c) =>
          c.id === action.clusterId
            ? { ...c, status: 'terjadwal', scheduledDate: nowIso, manifestCode: action.manifestCode }
            : c,
        ),
        sealedBags: targetCluster
          ? state.sealedBags.map((b) =>
              b.cluster === targetCluster.name && !b.manifestCode ? { ...b, manifestCode: action.manifestCode } : b,
            )
          : state.sealedBags,
      };
    }
    case 'record_reweigh':
      return {
        ...state,
        sealedBags: state.sealedBags.map((b) => {
          if (b.id !== action.bagId) return b;
          const cleanSeal = b.sealNumber.replace('#', '');
          const prefix = b.compartment === 'C' ? 'BA-DU/2027/Q1' : 'BAP-B3/2027/Q1';
          return {
            ...b,
            reweighKg: action.reweighKg,
            stage: 'selesai',
            manifestCode: b.manifestCode ?? 'MNF-2027-Q1-04',
            destructionCertNo: b.destructionCertNo ?? `${prefix}/${cleanSeal}`,
          };
        }),
      };
    case 'add_audit':
      return { ...state, livingLabAudits: [...state.livingLabAudits, action.audit] };
    default:
      return state;
  }
}

export interface SubmitClaimPayload {
  pointCode: string;
  pointName: string;
  kecamatan: string;
  compartment: Compartment;
  reason?: DisposalReason;
  photoUrl: string;
  photoLabel: string;
  aiDetectedDrug: string;
  aiActiveIngredient: string;
  atcCode: string;
  riskLevel: RiskLevel;
  recommendedCompartment: Compartment;
  pointCodeVisible: boolean;
}

interface ToastState {
  id: number;
  message: string;
  tone?: 'ok' | 'warn';
}

interface SisaContextValue {
  wargaAccount: WargaAccount | null;
  wargaGuestEntered: boolean;
  lokasiSession: LokasiSession | null;
  konsolSession: KonsolSession | null;
  pbfSession: PbfSession | null;
  scannedDropbox: ScannedDropbox | null;
  claims: PointClaim[];
  redeemedVouchers: RedeemedVoucher[];
  activeLocationCode: string;
  pointFills: Record<string, Record<Compartment, number>>;
  sealedBags: SealedBag[];
  clusters: MilkRunCluster[];
  livingLabAudits: LivingLabAudit[];
  toast: ToastState | null;
  showToast: (message: string, tone?: 'ok' | 'warn') => void;
  resetDemo: () => void;
  // Warga actions & selectors
  pendingScanDraft: ScanClaimDraft | null;
  setPendingScanDraft: (draft: ScanClaimDraft | null) => void;
  loginWarga: (name: string, email: string) => void;
  enterWargaGuest: () => void;
  logoutWarga: () => void;
  // Lokasi, Konsol, PBF auth actions
  loginLokasi: (input: { staffName: string; pointCode: string; pinCode: string }) => void;
  logoutLokasi: () => void;
  loginKonsol: (input: { role: 'verifikator' | 'regulator'; name: string; email: string; organization: string }) => void;
  logoutKonsol: () => void;
  loginPbf: (input: { apjName: string; email: string; companyName: string; contractCode: string }) => void;
  logoutPbf: () => void;
  scanDropboxPoint: (point?: ScannedDropbox) => void;
  getWeeklyClaimsForEmail: (email: string) => PointClaim[];
  wargaPointsBalance: number;
  submitPointClaim: (payload: SubmitClaimPayload) => { ok: boolean; message: string; claim?: PointClaim };
  redeemPartnerVoucher: (item: VoucherCatalogItem) => { ok: boolean; message: string; voucher?: RedeemedVoucher };
  // Lokasi actions
  setActiveLocationCode: (code: string) => void;
  markCompartmentFull: (code: string, compartment: Compartment) => void;
  suggestNextSealNumber: (code: string, compartment: Compartment) => string;
  createSealedBag: (input: {
    pointCode: string;
    compartment: Compartment;
    sealNumber: string;
    weightKg: number;
    durationSeconds: number;
  }) => SealedBag;
  confirmBagHandover: (bagId: string, signatureDataUrl: string) => void;
  // Konsol actions
  approveClaim: (claimId: string) => void;
  rejectClaim: (claimId: string, reason: string) => void;
  scheduleClusterPickup: (clusterId: string) => void;
  recordBagReweigh: (bagId: string, reweighKg: number) => void;
  addLivingLabAudit: (input: { pointName: string; correctItems: number; wrongItems: number; notes?: string }) => void;
  // Shared aggregates for Konsol & Portal PBF
  compartmentKg: { A: number; B: number; C: number; total: number };
  secondarySavingsRp: number;
  reconcileStats: { matched: number; mismatched: number; pending: number; matchRatePct: number };
}

const SisaContext = createContext<SisaContextValue | null>(null);

export function SisaProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const [pendingScanDraft, setPendingScanDraft] = useState<ScanClaimDraft | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* abaikan bila kuota penuh */
    }
  }, [state]);

  // Sinkronisasi otomatis lintas tab peramban yang sama
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const next = JSON.parse(e.newValue) as PersistedState;
          if (next && next.version === 2) {
            dispatch({ type: 'hydrate', state: next });
          }
        } catch {
          /* abaikan */
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = useCallback((message: string, tone: 'ok' | 'warn' = 'ok') => {
    window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, tone });
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const resetDemo = useCallback(() => {
    dispatch({ type: 'reset' });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* abaikan */
    }
  }, []);

  const loginWarga = useCallback((name: string, email: string) => {
    dispatch({
      type: 'login_warga',
      account: {
        name: name.trim() || 'Rani Maharani (Simulasi)',
        email: email.trim().toLowerCase() || 'rani.ui@contoh.id',
        loggedInAt: new Date().toISOString(),
      },
    });
  }, []);

  const enterWargaGuest = useCallback(() => dispatch({ type: 'enter_warga_guest' }), []);
  const logoutWarga = useCallback(() => dispatch({ type: 'logout_warga' }), []);

  const loginLokasi = useCallback(
    (input: { staffName: string; pointCode: string; pinCode: string }) => {
      dispatch({
        type: 'login_lokasi',
        session: {
          staffName: input.staffName.trim() || 'apt. Dimas Pratama, S.Farm.',
          pointCode: input.pointCode || '#00412',
          pinCode: input.pinCode.trim() || '0412',
          loggedInAt: new Date().toISOString(),
        },
      });
    },
    [],
  );
  const logoutLokasi = useCallback(() => dispatch({ type: 'logout_lokasi' }), []);

  const loginKonsol = useCallback(
    (input: { role: 'verifikator' | 'regulator'; name: string; email: string; organization: string }) => {
      dispatch({
        type: 'login_konsol',
        session: {
          role: input.role,
          name: input.name.trim() || (input.role === 'regulator' ? 'Tim Pengawas BPOM/Dinkes' : 'Dionisio Ariel (Verifikator)'),
          email: input.email.trim().toLowerCase() || (input.role === 'regulator' ? 'pengawas@dinkes-depok.contoh.id' : 'verifikator@sisa.id'),
          organization: input.organization.trim() || (input.role === 'regulator' ? 'Dinkes Depok / BBPOM' : 'Tim Farmasi SISA'),
          loggedInAt: new Date().toISOString(),
        },
      });
    },
    [],
  );
  const logoutKonsol = useCallback(() => dispatch({ type: 'logout_konsol' }), []);

  const loginPbf = useCallback(
    (input: { apjName: string; email: string; companyName: string; contractCode: string }) => {
      dispatch({
        type: 'login_pbf',
        session: {
          apjName: input.apjName.trim() || 'apt. Hendra Wijaya, S.Farm.',
          email: input.email.trim().toLowerCase() || 'hendra.apj@pbfmitra-depok.id',
          companyName: input.companyName.trim() || 'PBF Mitra Cabang Depok',
          contractCode: input.contractCode.trim().toUpperCase() || 'PBF-DPK-2027',
          loggedInAt: new Date().toISOString(),
        },
      });
    },
    [],
  );
  const logoutPbf = useCallback(() => dispatch({ type: 'logout_pbf' }), []);

  const scanDropboxPoint = useCallback((point?: ScannedDropbox) => {
    dispatch({
      type: 'scan_dropbox',
      dropbox: point ?? { code: '#00412', name: 'Klinik Kampus UI', kecamatan: 'Beji' },
    });
  }, []);

  const getWeeklyClaimsForEmail = useCallback(
    (email: string) => {
      const norm = email.trim().toLowerCase();
      const cutoff = Date.now() - 7 * 86400000;
      return state.claims.filter(
        (c) =>
          c.accountEmail.toLowerCase() === norm &&
          c.status !== 'ditolak' &&
          new Date(c.submittedAt).getTime() >= cutoff,
      );
    },
    [state.claims],
  );

  const wargaPointsBalance = useMemo(() => {
    if (!state.wargaAccount) return 0;
    const norm = state.wargaAccount.email.toLowerCase();
    const earned = state.claims
      .filter((c) => c.accountEmail.toLowerCase() === norm && c.status === 'disetujui')
      .reduce((sum, c) => sum + c.pointsAwarded, 0);
    const spent = state.redeemedVouchers
      .filter((v) => v.accountEmail.toLowerCase() === norm)
      .reduce((sum, v) => sum + v.cost, 0);
    return Math.max(0, earned - spent);
  }, [state.claims, state.redeemedVouchers, state.wargaAccount]);

  const submitPointClaim = useCallback(
    (payload: SubmitClaimPayload): { ok: boolean; message: string; claim?: PointClaim } => {
      if (!state.wargaAccount) {
        return { ok: false, message: 'Silakan login terlebih dahulu untuk menggunakan Mode Berpoin.' };
      }
      const weekly = getWeeklyClaimsForEmail(state.wargaAccount.email);
      if (weekly.length >= 1) {
        return {
          ok: false,
          message:
            'Klaim ditolak otomatis (anti-fraud): maksimal 1 klaim per minggu per akun sudah tercapai. Anda tetap bisa membuang obat lewat Mode Cepat tanpa login.',
        };
      }
      const claim: PointClaim = {
        id: `clm-${Date.now()}`,
        accountEmail: state.wargaAccount.email,
        accountName: state.wargaAccount.name,
        pointCode: payload.pointCode,
        pointName: payload.pointName,
        kecamatan: payload.kecamatan,
        compartment: payload.compartment,
        reason: payload.reason,
        photoUrl: payload.photoUrl,
        photoLabel: payload.photoLabel,
        aiDetectedDrug: payload.aiDetectedDrug,
        aiActiveIngredient: payload.aiActiveIngredient,
        atcCode: payload.atcCode,
        riskLevel: payload.riskLevel,
        recommendedCompartment: payload.recommendedCompartment,
        pointCodeVisible: payload.pointCodeVisible,
        weeklyClaimCountAtSubmit: weekly.length,
        status: 'menunggu',
        pointsAwarded: 0,
        submittedAt: new Date().toISOString(),
        isUser: true,
      };
      dispatch({ type: 'submit_claim', claim });
      return {
        ok: true,
        message: 'Terkirim · Menunggu verifikasi tim farmasi (maks. 1×24 jam).',
        claim,
      };
    },
    [getWeeklyClaimsForEmail, state.wargaAccount],
  );

  const redeemPartnerVoucher = useCallback(
    (item: VoucherCatalogItem): { ok: boolean; message: string; voucher?: RedeemedVoucher } => {
      if (!state.wargaAccount) {
        return { ok: false, message: 'Login terlebih dahulu untuk menukar voucher mitra.' };
      }
      if (wargaPointsBalance < item.cost) {
        return { ok: false, message: 'Saldo Poin SISA belum mencukupi untuk voucher ini.' };
      }
      const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
      const voucher: RedeemedVoucher = {
        id: `vcr-${Date.now()}`,
        code: `SISA-${rand}`,
        voucherId: item.id,
        title: item.title,
        partner: item.partner,
        cost: item.cost,
        accountEmail: state.wargaAccount.email,
        redeemedAt: new Date().toISOString(),
      };
      dispatch({ type: 'redeem_voucher', voucher });
      return { ok: true, message: `Voucher ${voucher.code} berhasil diterbitkan!`, voucher };
    },
    [state.wargaAccount, wargaPointsBalance],
  );

  const setActiveLocationCode = useCallback((code: string) => dispatch({ type: 'set_location', code }), []);

  const markCompartmentFull = useCallback((code: string, compartment: Compartment) => {
    dispatch({ type: 'mark_full', code, compartment });
  }, []);

  const suggestNextSealNumber = useCallback(
    (code: string, compartment: Compartment): string => {
      const prefix = `${code}-${compartment}-`;
      const existingNums = state.sealedBags
        .filter((b) => b.sealNumber.startsWith(prefix))
        .map((b) => Number(b.sealNumber.slice(prefix.length)))
        .filter((n) => Number.isFinite(n));
      const nextNum = existingNums.length ? Math.max(...existingNums) + 1 : 1;
      return `${prefix}${String(nextNum).padStart(3, '0')}`;
    },
    [state.sealedBags],
  );

  const createSealedBag = useCallback(
    (input: {
      pointCode: string;
      compartment: Compartment;
      sealNumber: string;
      weightKg: number;
      durationSeconds: number;
    }): SealedBag => {
      const point = DROPBOX_POINTS.find((p) => p.code === input.pointCode) ?? DROPBOX_POINTS[0];
      const bag: SealedBag = {
        id: `bag-user-${Date.now()}`,
        sealNumber: input.sealNumber.trim() || suggestNextSealNumber(input.pointCode, input.compartment),
        pointCode: point.code,
        pointName: point.name,
        kecamatan: point.kecamatan,
        cluster: point.cluster,
        compartment: input.compartment,
        locationWeightKg: Math.round(input.weightKg * 10) / 10,
        reweighKg: null,
        sealedAt: new Date().toISOString(),
        durationSeconds: Math.max(1, Math.round(input.durationSeconds)),
        stage: 'siap_jemput',
        handlerName:
          input.compartment === 'C'
            ? 'Mitra Daur Ulang Kertas Depok (Simulasi)'
            : 'PT Pengelola B3 Berizin Nusantara (Simulasi)',
        isUser: true,
      };
      dispatch({ type: 'add_sealed_bag', bag });
      return bag;
    },
    [suggestNextSealNumber],
  );

  const confirmBagHandover = useCallback((bagId: string, signatureDataUrl: string) => {
    dispatch({ type: 'handover_bag', id: bagId, signatureDataUrl });
  }, []);

  const approveClaim = useCallback((claimId: string) => dispatch({ type: 'approve_claim', id: claimId }), []);

  const rejectClaim = useCallback((claimId: string, reason: string) => {
    dispatch({ type: 'reject_claim', id: claimId, reason });
  }, []);

  const scheduleClusterPickup = useCallback((clusterId: string) => {
    const manifestCode = `MNF-2027-Q1-${String(Math.floor(Math.random() * 80) + 10)}`;
    dispatch({ type: 'schedule_cluster', clusterId, manifestCode });
  }, []);

  const recordBagReweigh = useCallback((bagId: string, reweighKg: number) => {
    dispatch({ type: 'record_reweigh', bagId, reweighKg: Math.round(reweighKg * 10) / 10 });
  }, []);

  const addLivingLabAudit = useCallback(
    (input: { pointName: string; correctItems: number; wrongItems: number; notes?: string }) => {
      const total = Math.max(1, input.correctItems + input.wrongItems);
      const accuracyPct = Math.round((input.correctItems / total) * 100);
      const nextWeek = state.livingLabAudits.length + 1;
      dispatch({
        type: 'add_audit',
        audit: {
          id: `aud-${Date.now()}`,
          weekLabel: `Minggu ${nextWeek}`,
          pointName: input.pointName,
          date: new Date().toISOString(),
          correctItems: input.correctItems,
          wrongItems: input.wrongItems,
          accuracyPct,
          notes: input.notes?.trim() || undefined,
        },
      });
    },
    [state.livingLabAudits.length],
  );

  const compartmentKg = useMemo(() => {
    let A = 0;
    let B = 0;
    let C = 0;
    for (const bag of state.sealedBags) {
      if (bag.compartment === 'A') A += bag.locationWeightKg;
      else if (bag.compartment === 'B') B += bag.locationWeightKg;
      else C += bag.locationWeightKg;
    }
    const r = (v: number) => Math.round(v * 10) / 10;
    const rA = r(A);
    const rB = r(B);
    const rC = r(C);
    return { A: rA, B: rB, C: rC, total: r(rA + rB + rC) };
  }, [state.sealedBags]);

  const secondarySavingsRp = Math.round(compartmentKg.C * B3_COST_PER_KG);

  const reconcileStats = useMemo(() => {
    let matched = 0;
    let mismatched = 0;
    let pending = 0;
    for (const bag of state.sealedBags) {
      const st = getReconcileStatus(bag);
      if (st === 'cocok') matched += 1;
      else if (st === 'selisih') mismatched += 1;
      else pending += 1;
    }
    const evaluated = matched + mismatched;
    const matchRatePct = evaluated > 0 ? Math.round((matched / evaluated) * 100) : 100;
    return { matched, mismatched, pending, matchRatePct };
  }, [state.sealedBags]);

  const value = useMemo<SisaContextValue>(
    () => ({
      wargaAccount: state.wargaAccount,
      wargaGuestEntered: state.wargaGuestEntered,
      lokasiSession: state.lokasiSession,
      konsolSession: state.konsolSession,
      pbfSession: state.pbfSession,
      scannedDropbox: state.scannedDropbox,
      claims: state.claims,
      redeemedVouchers: state.redeemedVouchers,
      activeLocationCode: state.activeLocationCode,
      pointFills: state.pointFills,
      sealedBags: state.sealedBags,
      clusters: state.clusters,
      livingLabAudits: state.livingLabAudits,
      toast,
      showToast,
      resetDemo,
      pendingScanDraft,
      setPendingScanDraft,
      loginWarga,
      enterWargaGuest,
      logoutWarga,
      loginLokasi,
      logoutLokasi,
      loginKonsol,
      logoutKonsol,
      loginPbf,
      logoutPbf,
      scanDropboxPoint,
      getWeeklyClaimsForEmail,
      wargaPointsBalance,
      submitPointClaim,
      redeemPartnerVoucher,
      setActiveLocationCode,
      markCompartmentFull,
      suggestNextSealNumber,
      createSealedBag,
      confirmBagHandover,
      approveClaim,
      rejectClaim,
      scheduleClusterPickup,
      recordBagReweigh,
      addLivingLabAudit,
      compartmentKg,
      secondarySavingsRp,
      reconcileStats,
    }),
    [
      state,
      toast,
      showToast,
      resetDemo,
      pendingScanDraft,
      loginWarga,
      enterWargaGuest,
      logoutWarga,
      loginLokasi,
      logoutLokasi,
      loginKonsol,
      logoutKonsol,
      loginPbf,
      logoutPbf,
      scanDropboxPoint,
      getWeeklyClaimsForEmail,
      wargaPointsBalance,
      submitPointClaim,
      redeemPartnerVoucher,
      setActiveLocationCode,
      markCompartmentFull,
      suggestNextSealNumber,
      createSealedBag,
      confirmBagHandover,
      approveClaim,
      rejectClaim,
      scheduleClusterPickup,
      recordBagReweigh,
      addLivingLabAudit,
      compartmentKg,
      secondarySavingsRp,
      reconcileStats,
    ],
  );

  return <SisaContext.Provider value={value}>{children}</SisaContext.Provider>;
}

export function useSisa(): SisaContextValue {
  const ctx = useContext(SisaContext);
  if (!ctx) throw new Error('useSisa harus digunakan di dalam SisaProvider');
  return ctx;
}
