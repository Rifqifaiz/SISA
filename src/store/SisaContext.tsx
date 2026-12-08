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
import { OWN_PHARMACY } from '../data/pharmacies';
import { generateSeed, makeCode } from '../data/seed';
import type { CegahEntry, Entry, Pillar, PointToken, RedeemedVoucher } from '../types';

const STORAGE_KEY = 'sisa-demo-v1';

export interface PointHistoryItem {
  id: string;
  date: string;
  label: string;
  delta: number;
  code?: string;
}

interface PersistedState {
  version: 1;
  /** ID kartu poin anonim lokal perangkat warga */
  memberId: string;
  /** Hanya entri buatan pengguna yang disimpan; data simulasi dibangkitkan ulang (deterministik) relatif ke hari ini. */
  userEntries: Entry[];
  /** Tanda dosis warga per kode QR */
  doses: Record<string, boolean[]>;
  /** Token poin yang diterbitkan dari PILAH / OLAH / Apoteker */
  issuedTokens: PointToken[];
  /** Daftar kode token/misi yang sudah diklaim warga */
  claimedCodes: string[];
  /** Riwayat klaim poin warga */
  claimedHistory: PointToken[];
  /** Tiket klaim hadiah / voucher yang sudah ditukar warga */
  vouchers: RedeemedVoucher[];
}

const INITIAL_CLAIMED: PointToken[] = [
  {
    code: 'POIN-AWAL1',
    points: 15,
    label: 'Kembalikan obat sisa ke drop box Apotek Sehat Margonda',
    pillar: 'PILAH',
    date: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    code: 'POIN-AWAL2',
    points: 10,
    label: 'Setor blister kosong bersih ke Bank Sampah Mitra Depok',
    pillar: 'OLAH',
    date: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

const INITIAL_READY_TO_CLAIM: PointToken[] = [
  {
    code: 'POIN-PB7K2',
    points: 15,
    label: 'Struk Drop Box Apotek Sehat Margonda (pengembalian obat sisa)',
    pillar: 'PILAH',
    date: new Date(Date.now() - 3600 * 1000).toISOString(),
  },
];

function createEmptyState(): PersistedState {
  return {
    version: 1,
    memberId: makeCode().replace('SISA-', 'WRG-'),
    userEntries: [],
    doses: {},
    issuedTokens: INITIAL_READY_TO_CLAIM,
    claimedCodes: INITIAL_CLAIMED.map((c) => c.code),
    claimedHistory: INITIAL_CLAIMED,
    vouchers: [],
  };
}

function makeShortToken(prefix: string): string {
  return makeCode().replace('SISA-', `${prefix}-`);
}

export function tokenForEntry(entry: Entry): PointToken | null {
  if (entry.pillar === 'PILAH') {
    const suffix = entry.id.replace(/[^A-Za-z0-9]/g, '').slice(-4).toUpperCase().padStart(4, 'K');
    const extra = entry.risk === 'Tinggi' ? 5 : 0;
    return {
      code: `POIN-P${suffix}`,
      points: 15 + extra,
      label: `Drop box obat sisa: ${entry.name}${extra ? ' (prioritas risiko tinggi)' : ''}`,
      pillar: 'PILAH',
      date: entry.date,
      entryId: entry.id,
    };
  }
  if (entry.pillar === 'OLAH') {
    const suffix = entry.id.replace(/[^A-Za-z0-9]/g, '').slice(-4).toUpperCase().padStart(4, 'B');
    const bonus = Math.min(15, Math.floor(entry.weightKg / 0.2) * 5);
    return {
      code: `POIN-O${suffix}`,
      points: 10 + bonus,
      label: `Setor blister kosong (${entry.weightKg} kg) ke jalur OLAH`,
      pillar: 'OLAH',
      date: entry.date,
      entryId: entry.id,
    };
  }
  return null;
}

type Action =
  | { type: 'add'; entry: Entry }
  | { type: 'reset' }
  | { type: 'dose'; code: string; index: number; total: number }
  | { type: 'issue_token'; token: PointToken }
  | { type: 'claim_token'; token: PointToken }
  | { type: 'redeem_voucher'; voucher: RedeemedVoucher }
  | { type: 'verify_voucher'; codeOrId: string; verifier: string }
  | { type: 'toggle_voucher_used'; id: string };

function reducer(state: PersistedState, action: Action): PersistedState {
  switch (action.type) {
    case 'add': {
      const withUser = { ...action.entry, isUser: true };
      const tok = tokenForEntry(withUser);
      return {
        ...state,
        userEntries: [withUser, ...state.userEntries],
        issuedTokens: tok ? [tok, ...state.issuedTokens] : state.issuedTokens,
      };
    }
    case 'reset':
      return createEmptyState();
    case 'dose': {
      const cur = state.doses[action.code] ?? [];
      const next = Array.from({ length: action.total }, (_, i) => Boolean(cur[i]));
      next[action.index] = !next[action.index];
      return { ...state, doses: { ...state.doses, [action.code]: next } };
    }
    case 'issue_token':
      return {
        ...state,
        issuedTokens: [action.token, ...state.issuedTokens],
      };
    case 'claim_token': {
      const norm = action.token.code.toUpperCase();
      if (state.claimedCodes.includes(norm)) return state;
      const cleanTok = { ...action.token, code: norm, date: new Date().toISOString() };
      return {
        ...state,
        claimedCodes: [norm, ...state.claimedCodes],
        claimedHistory: [cleanTok, ...state.claimedHistory],
      };
    }
    case 'redeem_voucher':
      return {
        ...state,
        vouchers: [action.voucher, ...state.vouchers],
      };
    case 'verify_voucher': {
      const q = action.codeOrId.trim().toUpperCase();
      const nowIso = new Date().toISOString();
      return {
        ...state,
        vouchers: state.vouchers.map((v) =>
          v.id === action.codeOrId || v.code.toUpperCase() === q
            ? { ...v, used: true, verifiedBy: action.verifier, verifiedAt: nowIso }
            : v,
        ),
      };
    }
    case 'toggle_voucher_used':
      return {
        ...state,
        vouchers: state.vouchers.map((v) =>
          v.id === action.id
            ? {
                ...v,
                used: !v.used,
                verifiedBy: !v.used ? OWN_PHARMACY.pharmacistShort : undefined,
                verifiedAt: !v.used ? new Date().toISOString() : undefined,
              }
            : v,
        ),
      };
    default:
      return state;
  }
}

function load(): PersistedState {
  const fallback = createEmptyState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (parsed && parsed.version === 1 && Array.isArray(parsed.userEntries)) {
      const existingIssued = parsed.issuedTokens ?? [];
      const hasInitialDemo =
        existingIssued.some((t) => t.code === 'POIN-PB7K2') ||
        (parsed.claimedCodes ?? []).includes('POIN-PB7K2');
      return {
        version: 1,
        memberId: parsed.memberId ?? fallback.memberId,
        userEntries: parsed.userEntries,
        doses: parsed.doses ?? {},
        issuedTokens: hasInitialDemo ? existingIssued : [...INITIAL_READY_TO_CLAIM, ...existingIssued],
        claimedCodes: parsed.claimedCodes ?? fallback.claimedCodes,
        claimedHistory: parsed.claimedHistory ?? fallback.claimedHistory,
        vouchers: (parsed.vouchers ?? []).map((v) => ({
          ...v,
          category: v.category ?? 'Layanan Farmasi',
        })),
      };
    }
  } catch {
    /* abaikan data rusak */
  }
  return fallback;
}

interface ToastState {
  id: number;
  message: string;
}

interface SisaContextValue {
  memberId: string;
  entries: Entry[];
  userEntries: Entry[];
  addEntry: (e: Entry) => void;
  reset: () => void;
  doses: Record<string, boolean[]>;
  toggleDose: (code: string, index: number, total: number) => void;
  toast: ToastState | null;
  showToast: (message: string) => void;
  findCegah: (code: string) => CegahEntry | undefined;
  latestCegah: CegahEntry | undefined;
  // Poin & Sistem Klaim SISA
  pointsBalance: number;
  totalEarnedPoints: number;
  issuedTokens: PointToken[];
  unclaimedTokens: PointToken[];
  claimedCodes: string[];
  pointHistory: PointHistoryItem[];
  vouchers: RedeemedVoucher[];
  isCodeClaimed: (code: string) => boolean;
  issueManualPointToken: (opts: { pillar: Pillar; points: number; label: string }) => PointToken;
  claimPointToken: (token: PointToken) => boolean;
  claimByCodeString: (rawCode: string) => { ok: boolean; message: string; points?: number };
  redeemReward: (reward: {
    id: string;
    title: string;
    category: RedeemedVoucher['category'];
    partner: string;
    cost: number;
  }) => RedeemedVoucher | null;
  verifyVoucherClaim: (rawCodeOrPayload: string, verifier?: string) => { ok: boolean; message: string; voucher?: RedeemedVoucher };
  toggleVoucherUsed: (id: string) => void;
}

const SisaContext = createContext<SisaContextValue | null>(null);

export function SisaProvider({ children }: { children: ReactNode }) {
  const seed = useMemo(() => generateSeed(new Date()), []);
  const [state, dispatch] = useReducer(reducer, undefined, load);
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* penyimpanan penuh / mode privat */
    }
  }, [state]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const entries = useMemo(
    () => [...state.userEntries, ...seed].sort((a, b) => b.date.localeCompare(a.date)),
    [state.userEntries, seed],
  );

  const showToast = useCallback((message: string) => {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), message });
    timer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const addEntry = useCallback((entry: Entry) => dispatch({ type: 'add', entry }), []);
  const reset = useCallback(() => dispatch({ type: 'reset' }), []);
  const toggleDose = useCallback(
    (code: string, index: number, total: number) => dispatch({ type: 'dose', code: code.toUpperCase(), index, total }),
    [],
  );

  const findCegah = useCallback(
    (code: string) =>
      entries.find((e): e is CegahEntry => e.pillar === 'CEGAH' && e.code.toUpperCase() === code.toUpperCase()),
    [entries],
  );

  const latestCegah = useMemo(
    () => entries.find((e): e is CegahEntry => e.pillar === 'CEGAH'),
    [entries],
  );

  const isCodeClaimed = useCallback(
    (code: string) => state.claimedCodes.includes(code.trim().toUpperCase()),
    [state.claimedCodes],
  );

  const unclaimedTokens = useMemo(
    () => state.issuedTokens.filter((t) => !state.claimedCodes.includes(t.code.toUpperCase())),
    [state.issuedTokens, state.claimedCodes],
  );

  const totalEarnedPoints = useMemo(
    () => state.claimedHistory.reduce((sum, item) => sum + item.points, 0),
    [state.claimedHistory],
  );

  const totalSpentPoints = useMemo(
    () => state.vouchers.reduce((sum, v) => sum + v.cost, 0),
    [state.vouchers],
  );

  const pointsBalance = Math.max(0, totalEarnedPoints - totalSpentPoints);

  const pointHistory = useMemo<PointHistoryItem[]>(() => {
    const earned: PointHistoryItem[] = state.claimedHistory.map((c) => ({
      id: `earn-${c.code}`,
      date: c.date,
      label: c.label,
      delta: c.points,
      code: c.code,
    }));
    const spent: PointHistoryItem[] = state.vouchers.map((v) => ({
      id: `spend-${v.id}`,
      date: v.date,
      label: `Klaim hadiah: ${v.title}`,
      delta: -v.cost,
      code: v.code,
    }));
    return [...earned, ...spent].sort((a, b) => b.date.localeCompare(a.date));
  }, [state.claimedHistory, state.vouchers]);

  const issueManualPointToken = useCallback(
    (opts: { pillar: Pillar; points: number; label: string }): PointToken => {
      const prefix = opts.pillar === 'OLAH' ? 'POIN-O' : opts.pillar === 'CEGAH' ? 'POIN-C' : 'POIN-P';
      const code = makeCode().replace('SISA-', prefix);
      const token: PointToken = {
        code,
        points: opts.points,
        label: opts.label,
        pillar: opts.pillar,
        date: new Date().toISOString(),
      };
      dispatch({ type: 'issue_token', token });
      return token;
    },
    [],
  );

  const claimPointToken = useCallback(
    (token: PointToken): boolean => {
      const norm = token.code.trim().toUpperCase();
      if (state.claimedCodes.includes(norm)) return false;
      dispatch({ type: 'claim_token', token: { ...token, code: norm } });
      return true;
    },
    [state.claimedCodes],
  );

  const claimByCodeString = useCallback(
    (rawInput: string): { ok: boolean; message: string; points?: number } => {
      const cleaned = rawInput.trim();
      if (!cleaned) return { ok: false, message: 'Masukkan atau pindai kode klaim terlebih dahulu.' };

      let extractedCode = cleaned.toUpperCase();
      let urlPoints: number | null = null;
      let urlPillar: Pillar = 'PILAH';
      const urlCodeMatch = cleaned.match(/(POIN-[A-Z0-9-]{4,14})/i);
      if (urlCodeMatch) {
        extractedCode = urlCodeMatch[1].toUpperCase();
        const ptsMatch = cleaned.match(/[?&]pts=(\d+)/i);
        if (ptsMatch) urlPoints = Math.min(60, Math.max(5, Number(ptsMatch[1])));
        if (/pillar=OLAH|POIN-O/i.test(cleaned)) urlPillar = 'OLAH';
        else if (/pillar=CEGAH|POIN-C/i.test(cleaned)) urlPillar = 'CEGAH';
      }

      if (state.claimedCodes.includes(extractedCode)) {
        return { ok: false, message: `Kode ${extractedCode} sudah pernah diklaim sebelumnya.` };
      }

      const found = state.issuedTokens.find((t) => t.code.toUpperCase() === extractedCode);
      if (found) {
        dispatch({ type: 'claim_token', token: found });
        return { ok: true, message: `Klaim berhasil! +${found.points} Poin SISA masuk ke saldo.`, points: found.points };
      }

      if (/^POIN-[POC][A-Z0-9]{3,10}$/.test(extractedCode)) {
        const isOlah = extractedCode.startsWith('POIN-O') || urlPillar === 'OLAH';
        const isCegah = extractedCode.startsWith('POIN-C') || urlPillar === 'CEGAH';
        const pts = urlPoints ?? (isCegah ? 20 : isOlah ? 10 : 15);
        const tok: PointToken = {
          code: extractedCode,
          points: pts,
          label: isCegah
            ? 'Apresiasi kepatuhan terapi obat dari apotek mitra'
            : isOlah
              ? 'Setor blister kosong di apotek / bank sampah mitra'
              : 'Kembalikan obat sisa ke drop box apotek mitra',
          pillar: isCegah ? 'CEGAH' : isOlah ? 'OLAH' : 'PILAH',
          date: new Date().toISOString(),
        };
        dispatch({ type: 'claim_token', token: tok });
        return { ok: true, message: `Klaim berhasil! +${pts} Poin SISA masuk ke saldo.`, points: pts };
      }

      const cegah = entries.find((e): e is CegahEntry => e.pillar === 'CEGAH' && e.code.toUpperCase() === extractedCode);
      if (cegah) {
        const terapiCode = `TERAPI-${cegah.code.toUpperCase()}`;
        if (state.claimedCodes.includes(terapiCode)) {
          return { ok: false, message: `Poin ketuntasan ${cegah.code} sudah diklaim.` };
        }
        const total = cegah.freq * cegah.days;
        const taken = (state.doses[cegah.code.toUpperCase()] ?? []).filter(Boolean).length;
        if (taken < total) {
          return {
            ok: false,
            message: `Tuntaskan seluruh jadwal dosis (${taken}/${total}) di menu Pengingat untuk klaim +20 poin.`,
          };
        }
        const tok: PointToken = {
          code: terapiCode,
          points: 20,
          label: `Tuntas jadwal terapi obat (${cegah.code})`,
          pillar: 'CEGAH',
          date: new Date().toISOString(),
        };
        dispatch({ type: 'claim_token', token: tok });
        return { ok: true, message: 'Klaim berhasil! +20 Poin ketuntasan terapi masuk ke saldo.', points: 20 };
      }

      return { ok: false, message: 'Kode klaim tidak dikenali. Gunakan kode POIN-… dari struk/QR apotek mitra.' };
    },
    [entries, state.claimedCodes, state.doses, state.issuedTokens],
  );

  const redeemReward = useCallback(
    (reward: {
      id: string;
      title: string;
      category: RedeemedVoucher['category'];
      partner: string;
      cost: number;
    }): RedeemedVoucher | null => {
      if (pointsBalance < reward.cost) return null;
      const voucher: RedeemedVoucher = {
        id: `v-${Date.now()}`,
        code: makeShortToken('KLAIM'),
        rewardId: reward.id,
        title: reward.title,
        category: reward.category,
        partner: reward.partner,
        cost: reward.cost,
        date: new Date().toISOString(),
        used: false,
      };
      dispatch({ type: 'redeem_voucher', voucher });
      return voucher;
    },
    [pointsBalance],
  );

  const verifyVoucherClaim = useCallback(
    (
      rawCodeOrPayload: string,
      verifier = `${OWN_PHARMACY.pharmacistShort} (${OWN_PHARMACY.name})`,
    ): { ok: boolean; message: string; voucher?: RedeemedVoucher } => {
      const m = rawCodeOrPayload.toUpperCase().match(/((?:KLAIM|VCR)-[A-Z0-9]{3,10})/);
      const code = m ? m[1] : rawCodeOrPayload.trim().toUpperCase();
      if (!code) return { ok: false, message: 'Masukkan atau pindai kode tiket klaim warga (KLAIM-XXXX).' };

      const found = state.vouchers.find((v) => v.code.toUpperCase() === code || v.id === rawCodeOrPayload);
      if (!found) {
        return { ok: false, message: `Tiket ${code} tidak ditemukan pada daftar klaim aktif.` };
      }
      if (found.used) {
        return { ok: false, message: `Tiket ${found.code} sudah pernah diverifikasi/dipakai sebelumnya.` };
      }
      dispatch({ type: 'verify_voucher', codeOrId: found.code, verifier });
      return {
        ok: true,
        message: `Tiket ${found.code} (${found.title}) berhasil diverifikasi!`,
        voucher: { ...found, used: true, verifiedBy: verifier, verifiedAt: new Date().toISOString() },
      };
    },
    [state.vouchers],
  );

  const toggleVoucherUsed = useCallback((id: string) => dispatch({ type: 'toggle_voucher_used', id }), []);

  const value = useMemo<SisaContextValue>(
    () => ({
      memberId: state.memberId,
      entries,
      userEntries: state.userEntries,
      addEntry,
      reset,
      doses: state.doses,
      toggleDose,
      toast,
      showToast,
      findCegah,
      latestCegah,
      pointsBalance,
      totalEarnedPoints,
      issuedTokens: state.issuedTokens,
      unclaimedTokens,
      claimedCodes: state.claimedCodes,
      pointHistory,
      vouchers: state.vouchers,
      isCodeClaimed,
      issueManualPointToken,
      claimPointToken,
      claimByCodeString,
      redeemReward,
      verifyVoucherClaim,
      toggleVoucherUsed,
    }),
    [
      state.memberId,
      entries,
      state.userEntries,
      state.doses,
      state.issuedTokens,
      state.claimedCodes,
      state.vouchers,
      addEntry,
      reset,
      toggleDose,
      toast,
      showToast,
      findCegah,
      latestCegah,
      pointsBalance,
      totalEarnedPoints,
      unclaimedTokens,
      pointHistory,
      isCodeClaimed,
      issueManualPointToken,
      claimPointToken,
      claimByCodeString,
      redeemReward,
      verifyVoucherClaim,
      toggleVoucherUsed,
    ],
  );

  return <SisaContext.Provider value={value}>{children}</SisaContext.Provider>;
}

export function useSisa(): SisaContextValue {
  const ctx = useContext(SisaContext);
  if (!ctx) throw new Error('useSisa harus dipakai di dalam SisaProvider');
  return ctx;
}
