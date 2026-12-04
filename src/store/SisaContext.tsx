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
import { generateSeed } from '../data/seed';
import type { CegahEntry, Entry } from '../types';

const STORAGE_KEY = 'sisa-demo-v1';

interface PersistedState {
  version: 1;
  /** Hanya entri buatan pengguna yang disimpan; data simulasi dibangkitkan ulang (deterministik) relatif ke hari ini. */
  userEntries: Entry[];
  /** Tanda dosis warga per kode QR */
  doses: Record<string, boolean[]>;
}

const EMPTY: PersistedState = { version: 1, userEntries: [], doses: {} };

type Action =
  | { type: 'add'; entry: Entry }
  | { type: 'reset' }
  | { type: 'dose'; code: string; index: number; total: number };

function reducer(state: PersistedState, action: Action): PersistedState {
  switch (action.type) {
    case 'add':
      return { ...state, userEntries: [{ ...action.entry, isUser: true }, ...state.userEntries] };
    case 'reset':
      return EMPTY;
    case 'dose': {
      const cur = state.doses[action.code] ?? [];
      const next = Array.from({ length: action.total }, (_, i) => Boolean(cur[i]));
      next[action.index] = !next[action.index];
      return { ...state, doses: { ...state.doses, [action.code]: next } };
    }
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
      return { version: 1, userEntries: parsed.userEntries, doses: parsed.doses ?? {} };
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

  const value = useMemo<SisaContextValue>(
    () => ({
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
    }),
    [entries, state.userEntries, state.doses, addEntry, reset, toggleDose, toast, showToast, findCegah, latestCegah],
  );

  return <SisaContext.Provider value={value}>{children}</SisaContext.Provider>;
}

export function useSisa(): SisaContextValue {
  const ctx = useContext(SisaContext);
  if (!ctx) throw new Error('useSisa harus dipakai di dalam SisaProvider');
  return ctx;
}
