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
import { generateSeed, makeCode } from '../data/seed';
import type { CegahEntry, Entry, PointToken, RedeemedVoucher } from '../types';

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
  /** Hanya entri buatan pengguna yang disimpan; data simulasi dibangkitkan ulang (deterministik) relatif ke hari ini. */
  userEntries: Entry[];
  /** Tanda dosis warga per kode QR */
  doses: Record<string, boolean[]>;
  /** Token poin yang diterbitkan dari PILAH / OLAH */
  issuedTokens: PointToken[];
  /** Daftar kode token/aktivitas yang sudah diklaim warga */
  claimedCodes: string[];
  /** Riwayat klaim poin warga */
  claimedHistory: PointToken[];
  /** Voucher yang sudah ditukar warga */
  vouchers: RedeemedVoucher[];
}

const INITIAL_DEMO_CLAIMS: PointToken[] = [
  {
    code: 'POIN-AWAL1',
    points: 15,
    label: 'Pengembalian obat sisa ke drop box apotek mitra (data awal)',
    pillar: 'PILAH',
    date: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    code: 'POIN-AWAL2',
    points: 10,
    label: 'Setor blister kosong bersih ke bank sampah mitra (data awal)',
    pillar: 'OLAH',
    date: new Date(Date.now() - 86400000).toISOString(),
  },
];

const EMPTY: PersistedState = {
  version: 1,
  userEntries: [],
  doses: {},
  issuedTokens: [],
  claimedCodes: INITIAL_DEMO_CLAIMS.map((c) => c.code),
  claimedHistory: INITIAL_DEMO_CLAIMS,
  vouchers: [],
};

function makeShortToken(prefix: string): string {
  return makeCode().replace('SISA-', `${prefix}-`);
}

export function tokenForEntry(entry: Entry): PointToken | null {
  if (entry.pillar === 'PILAH') {
    const suffix = entry.id.replace(/[^A-Za-z0-9]/g, '').slice(-4).toUpperCase().padStart(4, 'K');
    return {
      code: `POIN-P${suffix}`,
      points: 15,
      label: `Kembalikan obat sisa (${entry.name}) ke drop box`,
      pillar: 'PILAH',
      date: entry.date,
      entryId: entry.id,
    };
  }
  if (entry.pillar === 'OLAH') {
    const suffix = entry.id.replace(/[^A-Za-z0-9]/g, '').slice(-4).toUpperCase().padStart(4, 'B');
    const bonus = Math.min(15, Math.floor(entry.weightKg / 0.25) * 5);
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
  | { type: 'claim_token'; token: PointToken }
  | { type: 'redeem_voucher'; voucher: RedeemedVoucher }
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
      return EMPTY;
    case 'dose': {
      const cur = state.doses[action.code] ?? [];
      const next = Array.from({ length: action.total }, (_, i) => Boolean(cur[i]));
      next[action.index] = !next[action.index];
      return { ...state, doses: { ...state.doses, [action.code]: next } };
    }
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
    case 'toggle_voucher_used':
      return {
        ...state,
        vouchers: state.vouchers.map((v) => (v.id === action.id ? { ...v, used: !v.used } : v)),
      };
    default:
      return state;
  }
}

function load(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (parsed && parsed.version === 1 && Array.isArray(parsed.userEntries)) {
      return {
        version: 1,
        userEntries: parsed.userEntries,
        doses: parsed.doses ?? {},
        issuedTokens: parsed.issuedTokens ?? [],
        claimedCodes: parsed.claimedCodes ?? EMPTY.claimedCodes,
        claimedHistory: parsed.claimedHistory ?? EMPTY.claimedHistory,
        vouchers: parsed.vouchers ?? [],
      };
    }
  } catch {
    /* abaikan data rusak */
  }
  return EMPTY;
}

interface ToastState {
  id: number;
  message: string;
}

interface SisaContextValue {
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
  // Poin SISA
  pointsBalance: number;
  totalEarnedPoints: number;
  issuedTokens: PointToken[];
  unclaimedTokens: PointToken[];
  claimedCodes: string[];
  pointHistory: PointHistoryItem[];
  vouchers: RedeemedVoucher[];
  isCodeClaimed: (code: string) => boolean;
  claimPointToken: (token: PointToken) => boolean;
  claimByCodeString: (rawCode: string) => { ok: boolean; message: string; points?: number };
  redeemReward: (reward: { id: string; title: string; partner: string; cost: number }) => RedeemedVoucher | null;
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
    (code: string, index: number, total: number) => dispatch({ type: 'dose', code, index, total }),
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
      label: `Tukar voucher: ${v.title}`,
      delta: -v.cost,
      code: v.code,
    }));
    return [...earned, ...spent].sort((a, b) => b.date.localeCompare(a.date));
  }, [state.claimedHistory, state.vouchers]);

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

      // Support scanning full URL or JSON/query like sisa://poin?code=POIN-XXXX&pts=15&pillar=PILAH
      let extractedCode = cleaned.toUpperCase();
      let urlPoints: number | null = null;
      let urlPillar: 'PILAH' | 'OLAH' = 'PILAH';
      const urlCodeMatch = cleaned.match(/(POIN-[A-Z0-9-]{4,14})/i);
      if (urlCodeMatch) {
        extractedCode = urlCodeMatch[1].toUpperCase();
        const ptsMatch = cleaned.match(/[?&]pts=(\d+)/i);
        if (ptsMatch) urlPoints = Math.min(50, Math.max(5, Number(ptsMatch[1])));
        if (/pillar=OLAH|POIN-O/i.test(cleaned)) urlPillar = 'OLAH';
      }

      if (state.claimedCodes.includes(extractedCode)) {
        return { ok: false, message: `Kode ${extractedCode} sudah pernah diklaim.` };
      }

      // 1. Check issued tokens in local store
      const found = state.issuedTokens.find((t) => t.code.toUpperCase() === extractedCode);
      if (found) {
        dispatch({ type: 'claim_token', token: found });
        return { ok: true, message: `+${found.points} poin berhasil diklaim!`, points: found.points };
      }

      // 2. Accept valid POIN-Pxxxx / POIN-Oxxxx / SISA-xxxx tokens scanned from another device
      if (/^POIN-[PO][A-Z0-9]{3,10}$/.test(extractedCode)) {
        const isOlah = extractedCode.startsWith('POIN-O') || urlPillar === 'OLAH';
        const pts = urlPoints ?? (isOlah ? 10 : 15);
        const tok: PointToken = {
          code: extractedCode,
          points: pts,
          label: isOlah ? 'Setor blister kosong di apotek/bank sampah mitra' : 'Kembalikan obat sisa ke drop box apotek mitra',
          pillar: isOlah ? 'OLAH' : 'PILAH',
          date: new Date().toISOString(),
        };
        dispatch({ type: 'claim_token', token: tok });
        return { ok: true, message: `+${pts} poin berhasil diklaim!`, points: pts };
      }

      // 3. Support claiming directly with a CEGAH code if all doses are completed
      const cegah = entries.find((e): e is CegahEntry => e.pillar === 'CEGAH' && e.code.toUpperCase() === extractedCode);
      if (cegah) {
        const terapiCode = `TERAPI-${cegah.code.toUpperCase()}`;
        if (state.claimedCodes.includes(terapiCode)) {
          return { ok: false, message: `Poin ketuntasan ${cegah.code} sudah diklaim.` };
        }
        const total = cegah.freq * cegah.days;
        const taken = (state.doses[cegah.code] ?? []).filter(Boolean).length;
        if (taken < total) {
          return {
            ok: false,
            message: `Tuntaskan seluruh jadwal dosis (${taken}/${total}) sebelum klaim poin terapi.`,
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
        return { ok: true, message: '+20 poin ketuntasan terapi berhasil diklaim!', points: 20 };
      }

      return { ok: false, message: 'Kode tidak dikenali. Gunakan kode berawalan POIN-… dari struk/QR apotek.' };
    },
    [entries, state.claimedCodes, state.doses, state.issuedTokens],
  );

  const redeemReward = useCallback(
    (reward: { id: string; title: string; partner: string; cost: number }): RedeemedVoucher | null => {
      if (pointsBalance < reward.cost) return null;
      const voucher: RedeemedVoucher = {
        id: `v-${Date.now()}`,
        code: makeShortToken('VCR'),
        rewardId: reward.id,
        title: reward.title,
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

  const toggleVoucherUsed = useCallback((id: string) => dispatch({ type: 'toggle_voucher_used', id }), []);

  const value = useMemo<SisaContextValue>(
    () => ({
      entries,
      userEntries: state.userEntries,
      addEntry,
      reset,
      doses,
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
      claimPointToken,
      claimByCodeString,
      redeemReward,
      toggleVoucherUsed,
    }),
    [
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
      claimPointToken,
      claimByCodeString,
      redeemReward,
      toggleVoucherUsed,
    ],
  );

  function dosesAccessor() {
    return state.doses;
  }
  const doses = dosesAccessor();

  return <SisaContext.Provider value={value}>{children}</SisaContext.Provider>;
}

export function useSisa(): SisaContextValue {
  const ctx = useContext(SisaContext);
  if (!ctx) throw new Error('useSisa harus dipakai di dalam SisaProvider');
  return ctx;
}
