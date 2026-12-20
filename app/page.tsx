
'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { FormEvent } from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';

import {
  Wallet,
  History,
  Code2,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  LayoutDashboard,
  Receipt,
  Sun,
  Moon,
  Search,
  Download,
  Pencil,
  Trash2,
  LogOut,
  X,
  Menu,
  CalendarDays,
  ChevronRight,
  TrendingUp,
  User,
  CheckCircle2,
  LoaderCircle,
  ArrowRight,
  Inbox,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
  ChevronDown,
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  Database,
  Settings,
  Banknote,
  Coins,
  UserRound,
  CreditCard,
  Check,
  Clock,
  CircleHelp,
  ArrowUpRight as ExternalArrow,
} from 'lucide-react';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

import { supabase } from '../lib/supabase';

/* ==========================================
   01. TYPES
========================================== */

type TransactionType = 'income' | 'expense';

type Tx = {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string;
};

type View =
  | 'Dashboard'
  | 'Transaksi'
  | 'Riwayat Transaksi'
  | 'Profil';

type AuthMode = 'login' | 'register';

type TransactionFilter =
  | 'all'
  | 'income'
  | 'expense';

/* ==========================================
   02. CONSTANTS
========================================== */

const categories = {
  income: [
    'Gaji',
    'Freelance',
    'Bonus',
    'Investasi',
    'Lainnya',
  ],

  expense: [
    'Makanan',
    'Transportasi',
    'Tagihan',
    'Belanja',
    'Hiburan',
    'Kesehatan',
    'Pendidikan',
    'Lainnya',
  ],
};

const chartColors = [
  '#86b99a',
  '#8298ba',
  '#d6ac78',
  '#b899c9',
  '#d38d83',
  '#8fa9a3',
  '#9ca3af',
  '#b5c48e',
];

const navigation = [
  {
    name: 'Dashboard' as View,
    icon: LayoutDashboard,
  },
  {
    name: 'Transaksi' as View,
    icon: Receipt,
  },
  {
    name: 'Riwayat Transaksi' as View,
    icon: History,
  },
];

const transactionColumns =
  'id,title,amount,type,category,date';

/* ==========================================
   03. HELPERS
========================================== */

function today() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function money(value: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

function compactMoney(value: number) {
  const absolute = Math.abs(value);

  if (absolute >= 1000000000) {
    return `${Number(
      (value / 1000000000).toFixed(1)
    )}M`;
  }

  if (absolute >= 1000000) {
    return `${Number(
      (value / 1000000).toFixed(1)
    )}jt`;
  }

  if (absolute >= 1000) {
    return `${Number(
      (value / 1000).toFixed(1)
    )}rb`;
  }

  return String(value);
}

function formatDate(date: string) {
  if (!date) return '—';

  const parsed = new Date(
    date.length === 10
      ? `${date}T12:00:00`
      : date
  );

  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }

  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatPeriod(month: string) {
  if (!month) return 'Semua waktu';

  return new Date(
    `${month}-01T12:00:00`
  ).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
}

function createDraft(
  type: TransactionType = 'expense'
): Tx {
  return {
    id: '',
    title: '',
    amount: 0,
    type,
    category: categories[type][0],
    date: today(),
  };
}

function getDisplayName(
  user: SupabaseUser | null
) {
  const metadataName =
    user?.user_metadata?.full_name;

  if (
    typeof metadataName === 'string' &&
    metadataName.trim()
  ) {
    return metadataName.trim();
  }

  return (
    user?.email?.split('@')[0] || 'Pengguna'
  )
    .replace(/[._-]/g, ' ')
    .replace(/\b\w/g, (char) =>
      char.toUpperCase()
    );
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase() || 'U';
}

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 18) return 'Selamat sore';

  return 'Selamat malam';
}

function getErrorMessage(error: unknown) {
  const message =
    typeof error === 'object' &&
    error !== null &&
    'message' in error
      ? String(error.message)
      : 'Terjadi kesalahan. Silakan coba kembali.';

  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return 'Email atau password tidak sesuai.';
  }

  if (lower.includes('email not confirmed')) {
    return 'Silakan konfirmasi email terlebih dahulu.';
  }

  if (lower.includes('user already registered')) {
    return 'Email tersebut sudah terdaftar.';
  }

  if (lower.includes('invalid api key')) {
    return 'API Key Supabase tidak valid.';
  }

  if (lower.includes('rate limit')) {
    return 'Terlalu banyak percobaan. Silakan tunggu beberapa saat.';
  }

  if (lower.includes('failed to fetch')) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet.';
  }

  if (lower.includes('same password')) {
    return 'Password baru harus berbeda dari password sebelumnya.';
  }

  return message;
}

/* ==========================================
   04. DEMO DATA
========================================== */

function getDemoTransactions(): Tx[] {
  return [
    {
      id: 'demo-1',
      title: 'Gaji bulanan',
      amount: 8500000,
      type: 'income',
      category: 'Gaji',
      date: today(),
    },
    {
      id: 'demo-2',
      title: 'Belanja kebutuhan',
      amount: 450000,
      type: 'expense',
      category: 'Belanja',
      date: today(),
    },
    {
      id: 'demo-3',
      title: 'Internet rumah',
      amount: 240000,
      type: 'expense',
      category: 'Tagihan',
      date: today(),
    },
    {
      id: 'demo-4',
      title: 'Makan siang',
      amount: 85000,
      type: 'expense',
      category: 'Makanan',
      date: today(),
    },
  ];
}

/* ==========================================
   05. BRAND
========================================== */

function Brand({
  mobile = false,
}: {
  mobile?: boolean;
}) {
  return (
    <div className={mobile ? 'mobile-brand' : 'brand'}>
      <span className="logo">
        <Wallet size={22} strokeWidth={2} />
      </span>

      <span className="brand-text">
        rupiah<span className="green">.</span>
      </span>
    </div>
  );
}

/* ==========================================
   06. MONEY RAIN BACKGROUND
========================================== */

function MoneyRain() {
  const particles = [
    { left: 5, delay: -2, duration: 19, size: 28 },
    { left: 14, delay: -9, duration: 24, size: 42 },
    { left: 23, delay: -5, duration: 21, size: 25 },
    { left: 32, delay: -15, duration: 26, size: 35 },
    { left: 43, delay: -7, duration: 22, size: 30 },
    { left: 53, delay: -12, duration: 25, size: 44 },
    { left: 64, delay: -4, duration: 20, size: 27 },
    { left: 73, delay: -17, duration: 27, size: 37 },
    { left: 84, delay: -8, duration: 23, size: 32 },
    { left: 94, delay: -14, duration: 26, size: 25 },
  ];

  return (
    <div className="money-rain" aria-hidden="true">
      {particles.map((particle, index) => (
        <span
          key={index}
          className={`money-particle ${
            index % 3 === 0
              ? 'coin-particle'
              : 'banknote-particle'
          }`}
          style={{
            left: `${particle.left}%`,
            animationDelay: `${particle.delay}s`,
            animationDuration: `${particle.duration}s`,
          }}
        >
          {index % 3 === 0 ? (
            <Coins
              size={particle.size}
              strokeWidth={1.3}
            />
          ) : (
            <Banknote
              size={particle.size}
              strokeWidth={1.3}
            />
          )}
        </span>
      ))}
    </div>
  );
}

/* ==========================================
   07. REUSABLE COMPONENTS
========================================== */

function EmptyState({
  title,
  description,
  action,
  actionLabel,
}: {
  title: string;
  description: string;
  action?: () => void;
  actionLabel?: string;
}) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Inbox size={27} strokeWidth={1.6} />
      </span>

      <strong>{title}</strong>
      <p>{description}</p>

      {action && actionLabel && (
        <button
          type="button"
          className="primary"
          onClick={action}
        >
          {actionLabel}
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}

function ThemeButton({
  dark,
  onClick,
}: {
  dark: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="icon-button theme-toggle"
      aria-label={
        dark ? 'Mode terang' : 'Mode gelap'
      }
      title={
        dark ? 'Mode terang' : 'Mode gelap'
      }
      aria-pressed={dark}
      onClick={onClick}
    >
      {dark ? (
        <Sun size={19} />
      ) : (
        <Moon size={19} />
      )}
    </button>
  );
}

function TransactionIcon({
  type,
}: {
  type: TransactionType;
}) {
  return (
    <span className={`txicon ${type}`}>
      {type === 'income' ? (
        <ArrowDownLeft size={19} />
      ) : (
        <ArrowUpRight size={19} />
      )}
    </span>
  );
}

function LoadingScreen() {
  return (
    <main className="login loading-page">
      <div
        className="loading-screen"
        role="status"
      >
        <span className="logo loading-logo">
          <Wallet size={28} />
        </span>

        <strong>
          rupiah<span className="green">.</span>
        </strong>

        <p>Menyiapkan ruang keuanganmu.</p>

        <LoaderCircle
          size={23}
          className="spinner"
        />
      </div>
    </main>
  );
}

/* ==========================================
   08. MAIN COMPONENT
========================================== */

type ChartDetail = {
  title: string;
  period: string;
  transactions: Tx[];
};

function ChartDetailDialog({
  detail,
  dark,
  onClose,
}: {
  detail: ChartDetail;
  dark: boolean;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const ink = dark ? '#f1f7f3' : '#18251d';
  const muted = dark ? '#b8c6bd' : '#526158';
  const line = dark ? '#3d4b42' : '#d7e1da';
  const total = detail.transactions.reduce((sum, row) => sum + Number(row.amount), 0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="chart-detail-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        margin: 'auto',
        boxSizing: 'border-box',
        width: 'min(500px, calc(100% - 32px))',
        maxHeight: 'calc(100dvh - 32px)',
        overflow: 'auto',
        padding: 0,
        border: `1px solid ${line}`,
        borderRadius: 18,
        background: dark ? '#1c231e' : '#fff',
        color: ink,
        boxShadow: '0 14px 48px #0007',
      }}
    >
      <div style={{ padding: 'clamp(16px, 4vw, 24px)' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <h2 id="chart-detail-title" style={{ margin: 0, fontSize: 19 }}>
              {detail.title}
            </h2>
            <p style={{ margin: '4px 0 0', color: muted }}>{detail.period}</p>
          </div>
          <button
            type="button"
            aria-label="Tutup detail"
            onClick={onClose}
            style={{
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              width: 36,
              height: 36,
              border: `1px solid ${line}`,
              borderRadius: 8,
              color: ink,
              background: 'transparent',
              cursor: 'pointer',
            }}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, margin: '18px 0 8px' }}>
          <span style={{ color: muted }}>{detail.transactions.length} transaksi</span>
          <strong>{money(total)}</strong>
        </div>

        {detail.transactions.length ? (
          <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
            {detail.transactions.map((row) => (
              <li
                key={row.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) auto',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 0',
                  borderTop: `1px solid ${line}`,
                }}
              >
                <div style={{ overflowWrap: 'anywhere' }}>
                  <strong>{row.title}</strong>
                  <small style={{ display: 'block', marginTop: 3, color: muted }}>
                    {row.category} · {formatDate(row.date)}
                  </small>
                </div>
                <strong>{row.type === 'income' ? '+' : '−'}{money(Number(row.amount))}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ color: muted, margin: '8px 0 0' }}>Belum ada transaksi untuk pilihan ini.</p>
        )}
      </div>
    </dialog>
  );
}

export default function Page() {
  const [rows, setRows] = useState<Tx[]>([]);
  const [chartDetail, setChartDetail] = useState<ChartDetail | null>(null);

  const [user, setUser] =
    useState<SupabaseUser | null>(null);

  const [ready, setReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [dataFailed, setDataFailed] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');

  const [confirmPassword, setConfirmPassword] =
    useState('');

  const [authMode, setAuthMode] =
    useState<AuthMode>('login');

  const [showPassword, setShowPassword] =
    useState(false);

  const [dark, setDark] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [hideBalance, setHideBalance] = useState(false);

  const [view, setView] =
    useState<View>('Dashboard');

  const [month, setMonth] = useState(
    today().slice(0, 7)
  );

  const [query, setQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const pageSize = 10;


  const [filter, setFilter] =
    useState<TransactionFilter>('all');

  useEffect(() => { setHistoryPage(1); }, [query, filter, dateFrom, dateTo, view]);

  const [draft, setDraft] =
    useState<Tx | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<Tx | null>(null);

  const [busy, setBusy] = useState(false);

  const [reducedMotion, setReducedMotion] =
    useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  /* Profile States */

  const [profileName, setProfileName] =
    useState('');

  const [profileBusy, setProfileBusy] =
    useState(false);

  const [profileError, setProfileError] =
    useState('');

  const [newPassword, setNewPassword] =
    useState('');

  const [repeatNewPassword, setRepeatNewPassword] =
    useState('');

  const [showNewPassword, setShowNewPassword] =
    useState(false);

  const [passwordBusy, setPasswordBusy] =
    useState(false);

  const [passwordError, setPasswordError] =
    useState('');

  const [demoName, setDemoName] =
    useState('Pengguna Demo');

  const currentUserRef =
    useRef<string | null>(null);

  const userId = user?.id ?? null;

  const isDemo =
    !supabase &&
    process.env.NODE_ENV !== 'production';

  const modalOpen =
    Boolean(draft || deleteTarget);

  const displayName = isDemo
    ? demoName
    : getDisplayName(user);

  const accountInitial =
    getInitials(displayName);

  const firstName =
    displayName.split(' ')[0];

  /* ==========================================
     09. INITIALIZATION
  ========================================== */

  useEffect(() => {
    try {
      setDark(
        localStorage.getItem('rupiah-theme') !== 'light'
      );

      setCollapsed(
        localStorage.getItem('rupiah-sidebar') ===
          'collapsed'
      );

      setHideBalance(
        localStorage.getItem('rupiah-hide-balance') ===
          'true'
      );
    } catch {
      // Browser storage unavailable.
    }

    if (!supabase) {
      if (isDemo) {
        try {
          const saved =
            localStorage.getItem('rupiah-demo');

          const savedName =
            localStorage.getItem('rupiah-demo-name');

          setRows(
            saved
              ? JSON.parse(saved)
              : getDemoTransactions()
          );

          if (savedName) {
            setDemoName(savedName);
          }
        } catch {
          setRows(getDemoTransactions());
        }
      }

      setReady(true);
      return;
    }

    const client = supabase;
    let active = true;

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;

        const nextUser =
          session?.user ?? null;

        const nextId =
          nextUser?.id ?? null;

        if (
          currentUserRef.current !== nextId
        ) {
          setRows([]);
          setDraft(null);
          setDeleteTarget(null);
          setAccountOpen(false);
          setView('Dashboard');
          setQuery('');
          setFilter('all');
           setDateFrom('');
           setDateTo('');
           setHistoryPage(1);
          setMonth(today().slice(0, 7));
          setSuccess('');
          setError('');
          setProfileError('');
          setPasswordError('');
          setNewPassword('');
          setRepeatNewPassword('');
          setDataFailed(false);
          setLoadingData(Boolean(nextId));
        }

        currentUserRef.current = nextId;

        setUser(nextUser);
        setReady(true);
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [isDemo]);

  /* ==========================================
     10. FETCH TRANSACTIONS
  ========================================== */

  useEffect(() => {
    if (!supabase || !userId) return;

    const client = supabase;
    let active = true;

    async function fetchTransactions() {
      setLoadingData(true);
      setDataFailed(false);
      setError('');

      try {
        const result: Tx[] = [];

        const pageSize = 500;
        let offset = 0;

        while (active) {
          const { data, error } = await client
            .from('transactions')
            .select(transactionColumns)
            .eq('user_id', userId)
            .order('date', {
              ascending: false,
            })
            .order('id', {
              ascending: false,
            })
            .range(
              offset,
              offset + pageSize - 1
            );

          if (error) throw error;
          if (!active) return;

          const batch = (data ?? []).map(
            (item) => ({
              ...item,
              amount: Number(item.amount),
            })
          ) as Tx[];

          result.push(...batch);

          if (batch.length < pageSize) {
            break;
          }

          offset += pageSize;
        }

        if (
          active &&
          currentUserRef.current === userId
        ) {
          setRows(result);
        }
      } catch (err) {
        if (active) {
          setDataFailed(true);
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoadingData(false);
        }
      }
    }

    fetchTransactions();

    return () => {
      active = false;
    };
  }, [userId, refreshKey]);

  /* ==========================================
     11. LOCAL STORAGE
  ========================================== */

  useEffect(() => {
    if (!ready || !isDemo) return;

    try {
      localStorage.setItem(
        'rupiah-demo',
        JSON.stringify(rows)
      );

      localStorage.setItem(
        'rupiah-demo-name',
        demoName
      );
    } catch {
      // Browser storage unavailable.
    }
  }, [rows, ready, isDemo, demoName]);

  /* ==========================================
     12. THEME & PREFERENCES
  ========================================== */

  useEffect(() => {
    if (!ready) return;

    document.documentElement.dataset.theme =
      dark ? 'dark' : 'light';

    try {
      localStorage.setItem(
        'rupiah-theme',
        dark ? 'dark' : 'light'
      );

      localStorage.setItem(
        'rupiah-sidebar',
        collapsed ? 'collapsed' : 'expanded'
      );

      localStorage.setItem(
        'rupiah-hide-balance',
        String(hideBalance)
      );
    } catch {
      // Browser storage unavailable.
    }
  }, [dark, collapsed, hideBalance, ready]);

  /* ==========================================
     13. PROFILE INITIALIZATION
  ========================================== */

  useEffect(() => {
    setProfileName(displayName);
  }, [displayName, userId]);

  /* ==========================================
     14. REDUCED MOTION
  ========================================== */

  useEffect(() => {
    const media = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    const update = () =>
      setReducedMotion(media.matches);

    update();

    media.addEventListener('change', update);

    return () => {
      media.removeEventListener(
        'change',
        update
      );
    };
  }, []);

  /* ==========================================
     15. TOAST
  ========================================== */

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      setSuccess('');
    }, 4000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [success]);

  /* ==========================================
     16. ACCOUNT DROPDOWN
  ========================================== */

  useEffect(() => {
    if (!accountOpen) return;

    function handleClick(event: MouseEvent) {
      const target = event.target;

      if (
        target instanceof Element &&
        !target.closest('.account-menu')
      ) {
        setAccountOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAccountOpen(false);
      }
    }

    document.addEventListener(
      'click',
      handleClick
    );

    document.addEventListener(
      'keydown',
      handleEscape
    );

    return () => {
      document.removeEventListener(
        'click',
        handleClick
      );

      document.removeEventListener(
        'keydown',
        handleEscape
      );
    };
  }, [accountOpen]);

  /* ==========================================
     17. MODAL ACCESSIBILITY
  ========================================== */

  const busyRef = useRef(busy);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    if (!modalOpen) return;

    const previousOverflow =
      document.body.style.overflow;

    const previousFocus =
      document.activeElement as HTMLElement | null;

    document.body.style.overflow = 'hidden';

    const dialog =
      document.querySelector<HTMLElement>(
        '[role="dialog"]'
      );

    dialog?.focus();

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (
        event.key === 'Escape' &&
        !busyRef.current
      ) {
        setDraft(null);
        setDeleteTarget(null);
        setError('');
      }

      if (
        event.key === 'Tab' &&
        dialog
      ) {
        const elements = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'
          )
        ).filter(
          (element) =>
            element.getClientRects().length &&
            !element.matches(':disabled')
        );

        const first = elements[0];
        const last =
          elements[elements.length - 1];

        if (!first || !last) {
          event.preventDefault();
          return;
        }

        if (
          event.shiftKey &&
          (
            document.activeElement === first ||
            document.activeElement === dialog
          )
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === last
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener(
      'keydown',
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        'keydown',
        handleKeyDown
      );

      previousFocus?.focus();
    };
  }, [modalOpen]);

  /* ==========================================
     18. NAVIGATION
  ========================================== */

  function changeView(nextView: View) {
    setAccountOpen(false);

    if (
      nextView === view ||
      busy ||
      profileBusy ||
      passwordBusy
    ) {
      return;
    }

    setView(nextView);
    setQuery('');
    setFilter('all');
    setProfileError('');
    setPasswordError('');
    setNewPassword('');
    setRepeatNewPassword('');
    setShowNewPassword(false);

    if (nextView === 'Profil') {
      setProfileName(displayName);
    }

    window.scrollTo({
      top: 0,
      behavior: 'auto',
    });
  }

  function toggleTheme() {
    setDark((previous) => !previous);
  }

  function openTransaction(
    type: TransactionType = 'expense'
  ) {
    if (
      busy ||
      loadingData ||
      dataFailed
    ) return;

    setError('');
    setAccountOpen(false);
    setDraft(createDraft(type));
  }

  function editTransaction(transaction: Tx) {
    if (busy || loadingData || dataFailed) return;

    setError('');
    setDraft({ ...transaction });
  }

  function closeModal() {
    if (busy) return;

    setDraft(null);
    setDeleteTarget(null);
    setError('');
  }

  function changeAuthMode(mode: AuthMode) {
    if (busy) return;

    setAuthMode(mode);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setError('');
    setAuthNotice('');
  }

  function refreshTransactions() {
    if (
      loadingData ||
      busy ||
      !supabase
    ) return;

    setRefreshKey(
      (previous) => previous + 1
    );
  }

  /* ==========================================
     19. FINANCIAL CALCULATIONS
  ========================================== */

  const scoped = useMemo(() => {
    return rows.filter(
      (row) =>
        !month ||
        row.date.startsWith(month)
    );
  }, [rows, month]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    scoped.forEach((row) => {
      if (row.type === 'income') {
        income += Number(row.amount);
        incomeCount++;
      } else {
        expense += Number(row.amount);
        expenseCount++;
      }
    });

    const balance = rows.reduce(
      (total, row) =>
        total +
        (
          row.type === 'income'
            ? Number(row.amount)
            : -Number(row.amount)
        ),
      0
    );

    return {
      income,
      expense,
      balance,
      incomeCount,
      expenseCount,
      netIncome: income - expense,

      savingRate: income
        ? Math.round(
            ((income - expense) / income) * 100
          )
        : null,
    };
  }, [rows, scoped]);

  /* ==========================================
     20. SEARCH & FILTER
  ========================================== */

  const shown = useMemo(() => {
    const keyword =
      query.trim().toLowerCase();

    return (view === 'Riwayat Transaksi' ? rows : scoped)
      .filter((row) => {
        if (view === 'Riwayat Transaksi' && ((dateFrom && row.date < dateFrom) || (dateTo && row.date > dateTo))) return false;
        const matchType =
          filter === 'all' ||
          row.type === filter;

        const matchSearch =
          `${row.title} ${row.category}`
            .toLowerCase()
            .includes(keyword);

        return matchType && matchSearch;
      })
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date)
      );
  }, [scoped, rows, view, query, filter, dateFrom, dateTo]);

  const pageCount = Math.max(1, Math.ceil(shown.length / pageSize));
  const currentPage = Math.min(historyPage, pageCount);
  const displayedTransactions = view === 'Dashboard' ? shown.slice(0, 6)
    : view === 'Riwayat Transaksi' ? shown.slice((currentPage - 1) * pageSize, currentPage * pageSize) : shown;
  const historyIncome = shown.filter(r => r.type === 'income').reduce((sum, r) => sum + r.amount, 0);
  const historyExpense = shown.filter(r => r.type === 'expense').reduce((sum, r) => sum + r.amount, 0);

  /* ==========================================
     21. CHART DATA
  ========================================== */

  const pie = useMemo(() => {
    const grouped =
      new Map<string, number>();

    scoped.forEach((row) => {
      if (row.type !== 'expense') return;

      grouped.set(
        row.category,
        (grouped.get(row.category) || 0) +
          Number(row.amount)
      );
    });

    return Array.from(grouped.entries())
      .map(([name, value], index) => ({
        name,
        value,
        color:
          chartColors[
            index % chartColors.length
          ],
      }))
      .sort((a, b) => b.value - a.value);
  }, [scoped]);

  const bars = useMemo(() => {
    return Array.from(
      { length: 6 },
      (_, index) => {
        const date = new Date(
          `${month || today().slice(0, 7)}-01T12:00:00`
        );

        date.setMonth(
          date.getMonth() - 5 + index
        );

        const key =
          `${date.getFullYear()}-${String(
            date.getMonth() + 1
          ).padStart(2, '0')}`;

        const transactions = rows.filter(
          (row) =>
            row.date.startsWith(key)
        );

        return {
          key,
          name: date.toLocaleDateString(
            'id-ID',
            { month: 'short' }
          ),

          Masuk: transactions
            .filter(
              (row) => row.type === 'income'
            )
            .reduce(
              (sum, row) =>
                sum + Number(row.amount),
              0
            ),

          Keluar: transactions
            .filter(
              (row) => row.type === 'expense'
            )
            .reduce(
              (sum, row) =>
                sum + Number(row.amount),
              0
            ),
        };
      }
    );
  }, [rows, month]);

  const hasChartData = bars.some(
    (item) =>
      item.Masuk > 0 ||
      item.Keluar > 0
  );

  function openCashflowDetail(index: number, type: TransactionType) {
    const item = bars[index];
    if (!item) return;

    setChartDetail({
      title: type === 'income' ? 'Detail pemasukan' : 'Detail pengeluaran',
      period: formatPeriod(item.key),
      transactions: rows
        .filter((row) => row.type === type && row.date.startsWith(item.key))
        .sort((a, b) => b.date.localeCompare(a.date)),
    });
  }

  function openAllocationDetail(index: number) {
    const item = pie[index];
    if (!item) return;

    setChartDetail({
      title: `Pengeluaran · ${item.name}`,
      period: formatPeriod(month),
      transactions: scoped
        .filter((row) => row.type === 'expense' && row.category === item.name)
        .sort((a, b) => b.date.localeCompare(a.date)),
    });
  }

  /* ==========================================
     22. AUTHENTICATION
  ========================================== */

  async function authenticate(
    event: FormEvent
  ) {
    event.preventDefault();

    if (!supabase || busy) return;

    setError('');
    setAuthNotice('');

    const cleanEmail = email.trim();
    const cleanName = fullName.trim();

    if (!cleanEmail || !password) {
      setError(
        'Email dan password wajib diisi.'
      );
      return;
    }

    if (authMode === 'register') {
      if (cleanName.length < 2) {
        setError(
          'Masukkan nama lengkap yang valid.'
        );
        return;
      }

      if (password.length < 8) {
        setError(
          'Password minimal 8 karakter.'
        );
        return;
      }

      if (password !== confirmPassword) {
        setError(
          'Konfirmasi password tidak sesuai.'
        );
        return;
      }
    }

    setBusy(true);

    try {
      const result =
        authMode === 'register'
          ? await supabase.auth.signUp({
              email: cleanEmail,
              password,

              options: {
                emailRedirectTo:
                  window.location.origin,

                data: {
                  full_name: cleanName,
                },
              },
            })
          : await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password,
            });

      if (result.error) {
        throw result.error;
      }

      if (
        authMode === 'register' &&
        !result.data.session
      ) {
        setAuthMode('login');

        setAuthNotice(
          'Jika pendaftaran berhasil, periksa email untuk mengonfirmasi akun sebelum masuk.'
        );
      }

      setPassword('');
      setConfirmPassword('');
      setFullName('');
      setShowPassword(false);

      window.scrollTo({
        top: 0,
        behavior: 'auto',
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  /* ==========================================
     23. LOGOUT
  ========================================== */

  async function logout() {
    if (
      !supabase ||
      busy ||
      profileBusy ||
      passwordBusy
    ) return;

    setBusy(true);
    setError('');
    setAccountOpen(false);

    try {
      const { error } =
        await supabase.auth.signOut({
          scope: 'local',
        });

      if (error) throw error;

      currentUserRef.current = null;

      setUser(null);
      setRows([]);
      setDraft(null);
      setDeleteTarget(null);
      setSuccess('');
      setPassword('');
      setConfirmPassword('');
      setFullName('');
      setProfileName('');
      setNewPassword('');
      setRepeatNewPassword('');
      setShowPassword(false);
      setAuthMode('login');
      setView('Dashboard');
      setQuery('');
      setFilter('all');

      setAuthNotice(
        'Kamu telah keluar dari akun.'
      );

      window.scrollTo({
        top: 0,
        behavior: 'auto',
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  /* ==========================================
     24. UPDATE PROFILE
  ========================================== */

  async function updateProfile(
    event: FormEvent
  ) {
    event.preventDefault();

    if (profileBusy || busy || passwordBusy) return;

    setProfileError('');

    const name = profileName.trim();

    if (name.length < 2) {
      setProfileError(
        'Nama lengkap minimal 2 karakter.'
      );
      return;
    }

    if (name.length > 80) {
      setProfileError(
        'Nama lengkap maksimal 80 karakter.'
      );
      return;
    }

    const owner = userId;

    setProfileBusy(true);

    try {
      if (supabase && owner) {
        const { data, error } =
          await supabase.auth.updateUser({
            data: {
              full_name: name,
            },
          });

        if (error) throw error;

        if (
          currentUserRef.current !== owner
        ) {
          return;
        }

        setUser(data.user);
      } else if (isDemo) {
        setDemoName(name);
      } else {
        throw new Error(
          'Silakan masuk terlebih dahulu.'
        );
      }

      setProfileName(name);

      setSuccess(
        'Profil berhasil diperbarui.'
      );
    } catch (err) {
      if (currentUserRef.current === owner) {
        setProfileError(
          getErrorMessage(err)
        );
      }
    } finally {
      setProfileBusy(false);
    }
  }

  /* ==========================================
     25. CHANGE PASSWORD
  ========================================== */

  async function updatePassword(
    event: FormEvent
  ) {
    event.preventDefault();

    if (
      !supabase ||
      !userId ||
      passwordBusy ||
      profileBusy ||
      busy
    ) return;

    setPasswordError('');

    if (newPassword.length < 8) {
      setPasswordError(
        'Password baru minimal 8 karakter.'
      );
      return;
    }

    if (
      newPassword !== repeatNewPassword
    ) {
      setPasswordError(
        'Konfirmasi password tidak sesuai.'
      );
      return;
    }

    const owner = userId;

    setPasswordBusy(true);

    try {
      const { error } =
        await supabase.auth.updateUser({
          password: newPassword,
        });

      if (error) throw error;

      if (
        currentUserRef.current !== owner
      ) return;

      setNewPassword('');
      setRepeatNewPassword('');
      setShowNewPassword(false);

      setSuccess(
        'Password berhasil diperbarui.'
      );
    } catch (err) {
      if (currentUserRef.current === owner) {
        setPasswordError(
          getErrorMessage(err)
        );
      }
    } finally {
      setPasswordBusy(false);
    }
  }

  /* ==========================================
     26. SAVE TRANSACTION
  ========================================== */

  async function save(event: FormEvent) {
    event.preventDefault();

    if (
      !draft ||
      busy ||
      loadingData ||
      dataFailed
    ) return;

    setBusy(true);
    setError('');

    const owner = userId;

    try {
      const { id } = draft;

      const payload = {
        title: draft.title.trim(),
        amount: Number(draft.amount),
        type: draft.type,
        category: draft.category,
        date: draft.date,
      };

      if (!payload.title) {
        throw new Error(
          'Deskripsi transaksi wajib diisi.'
        );
      }

      if (
        !Number.isSafeInteger(payload.amount) ||
        payload.amount <= 0
      ) {
        throw new Error(
          'Masukkan nominal rupiah yang valid.'
        );
      }

      if (!payload.date) {
        throw new Error(
          'Tanggal transaksi wajib diisi.'
        );
      }

      let saved: Tx;

      if (supabase) {
        if (!owner) {
          throw new Error(
            'Silakan masuk terlebih dahulu.'
          );
        }

        const result = id
          ? await supabase
              .from('transactions')
              .update(payload)
              .eq('id', id)
              .eq('user_id', owner)
              .select(transactionColumns)
              .single()
          : await supabase
              .from('transactions')
              .insert({
                ...payload,
                user_id: owner,
              })
              .select(transactionColumns)
              .single();

        if (result.error) {
          throw result.error;
        }

        if (
          currentUserRef.current !== owner
        ) return;

        saved = {
          ...result.data,
          amount: Number(
            result.data.amount
          ),
        } as Tx;
      } else if (isDemo) {
        saved = {
          ...payload,
          id: id || crypto.randomUUID(),
        };
      } else {
        throw new Error(
          'Database belum dikonfigurasi.'
        );
      }

      setRows((previous) =>
        id
          ? previous.map((row) =>
              row.id === id
                ? saved
                : row
            )
          : [saved, ...previous]
      );

      if (
        month &&
        !saved.date.startsWith(month)
      ) {
        setMonth(
          saved.date.slice(0, 7)
        );
      }

      setQuery('');
      setFilter('all');
      setDraft(null);

      if (view === 'Profil') {
        setView('Dashboard');

        window.scrollTo({
          top: 0,
          behavior: 'auto',
        });
      }

      setSuccess(
        id
          ? 'Transaksi berhasil diperbarui.'
          : 'Transaksi berhasil ditambahkan.'
      );
    } catch (err) {
      if (currentUserRef.current === owner) {
        setError(getErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  /* ==========================================
     27. DELETE TRANSACTION
  ========================================== */

  function requestDelete(transaction: Tx) {
    if (busy || loadingData || dataFailed) return;

    setError('');
    setDeleteTarget(transaction);
  }

  async function removeTransaction() {
    if (!deleteTarget || busy) return;

    const id = deleteTarget.id;
    const owner = userId;

    setBusy(true);
    setError('');

    try {
      if (supabase) {
        if (!owner) {
          throw new Error(
            'Silakan masuk kembali.'
          );
        }

        const { error } = await supabase
          .from('transactions')
          .delete()
          .eq('id', id)
          .eq('user_id', owner)
          .select('id')
          .single();

        if (error) throw error;

        if (
          currentUserRef.current !== owner
        ) return;
      } else if (!isDemo) {
        throw new Error(
          'Database belum dikonfigurasi.'
        );
      }

      setRows((previous) =>
        previous.filter(
          (row) => row.id !== id
        )
      );

      setDeleteTarget(null);

      setSuccess(
        'Transaksi berhasil dihapus.'
      );
    } catch (err) {
      if (currentUserRef.current === owner) {
        setError(getErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  }

  /* ==========================================
     28. EXPORT CSV
  ========================================== */

  function downloadCSV() {
    if (!shown.length) {
      setError(
        'Belum ada transaksi untuk diekspor.'
      );
      return;
    }

    const escapeCSV = (value: unknown) => {
      const safe = String(value)
        .replace(
          /^[\s\u0000-\u001f]*[=+\-@]/,
          "'$&"
        )
        .replace(/"/g, '""');

      return `"${safe}"`;
    };

    const csv = [
      'Tanggal,Deskripsi,Kategori,Jenis,Nominal',

      ...shown.map((row) =>
        [
          row.date,
          row.title,
          row.category,
          row.type === 'income'
            ? 'Pemasukan'
            : 'Pengeluaran',
          row.amount,
        ]
          .map(escapeCSV)
          .join(',')
      ),
    ].join('\r\n');

    const blob = new Blob(
      ['\uFEFF' + csv],
      {
        type: 'text/csv;charset=utf-8',
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement('a');

    link.href = url;

    link.download =
      `rupiah-transaksi-${view === 'Riwayat Transaksi' ? 'riwayat' : month || 'semua'}.csv`;

    document.body.appendChild(link);

    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    setSuccess(
      'File transaksi berhasil disiapkan.'
    );
  }

  /* ==========================================
     29. LOADING
  ========================================== */

  if (!ready) {
    return <LoadingScreen />;
  }

  /* ==========================================
     30. DATABASE ERROR
  ========================================== */

  if (!supabase && !isDemo) {
    return (
      <main className="login">
        <section className="panel auth">
          <Brand />

          <div className="auth-heading">
            <AlertCircle size={30} />

            <h1>Konfigurasi diperlukan.</h1>

            <p>
              Koneksi database belum tersedia.
              Periksa environment variables
              Supabase pada pengaturan hosting.
            </p>
          </div>
        </section>
      </main>
    );
  }

  /* ==========================================
     31. LOGIN & REGISTER
  ========================================== */

  if (supabase && !user) {
    return (
      <main className="login auth-page auth-redesign">

        {/* Animated Background */}

        {!reducedMotion && <MoneyRain />}

        <div
          className="auth-background-grid"
          aria-hidden="true"
        />

        {/* Header */}

        <header className="auth-topbar">

          <Brand />

          <div className="auth-header-right">

            <span className="auth-header-label">
              <ShieldCheck size={15} />
              Personal finance
            </span>

            <ThemeButton
              dark={dark}
              onClick={toggleTheme}
            />

          </div>

        </header>

        <div className="auth-layout">

          {/* Left Visual */}

          <section className="auth-visual">

            <div className="auth-visual-content">

              <div className="auth-intro-label">

                <span className="auth-intro-dot" />

                Kelola uang dengan lebih baik

              </div>

              <h1>
                Keuangan lebih rapi.
                <br />

                <span className="auth-accent">
                  Hidup lebih terarah.
                </span>
              </h1>

              <p>
                Satu tempat untuk mencatat pemasukan,
                mengelola pengeluaran, dan memahami
                perjalanan keuanganmu.
              </p>

              {/* Financial Preview */}

              <div className="auth-preview">

                <div className="auth-preview-header">

                  <div className="preview-brand">
                    <Wallet size={20} />
                    <span>rupiah.</span>
                  </div>

                  <span className="preview-chip">
                    Overview
                  </span>

                </div>

                <small>Total saldo</small>

                <h2>Rp 7.725.000</h2>

                <div className="preview-chart">

                  {[35, 52, 43, 68, 57, 82, 74, 96]
                    .map((height, index) => (
                      <div
                        key={index}
                        className="preview-bar"
                        style={{
                          height: `${height}%`,
                          animationDelay:
                            `${index * 65}ms`,
                        }}
                      />
                    ))}

                </div>

                <div className="preview-summary">

                  <div>

                    <ArrowDownLeft size={18} />

                    <span>
                      <small>Pemasukan</small>
                      <strong>Rp 8.500.000</strong>
                    </span>

                  </div>

                  <div>

                    <ArrowUpRight size={18} />

                    <span>
                      <small>Pengeluaran</small>
                      <strong>Rp 775.000</strong>
                    </span>

                  </div>

                </div>

                <small className="preview-caption">
                  Ilustrasi dashboard
                </small>

              </div>

              {/* Benefits */}

              <div className="auth-benefits">

                <div className="auth-benefit">

                  <span className="benefit-icon">
                    <ShieldCheck size={19} />
                  </span>

                  <div>
                    <strong>Data pribadi</strong>
                    <small>
                      Terpisah untuk setiap akun
                    </small>
                  </div>

                </div>

                <div className="auth-benefit">

                  <span className="benefit-icon">
                    <TrendingUp size={19} />
                  </span>

                  <div>
                    <strong>Lebih terkontrol</strong>
                    <small>
                      Pantau setiap transaksi
                    </small>
                  </div>

                </div>

              </div>

            </div>

          </section>

          {/* Authentication Form */}

          <section className="auth-form-side">

            <div className="panel auth auth-card">

              <span className="auth-form-icon">
                {authMode === 'login' ? (
                  <Wallet size={25} />
                ) : (
                  <UserRound size={25} />
                )}
              </span>

              <div
                className="auth-heading"
                key={authMode}
              >

                <h1>
                  {authMode === 'login'
                    ? 'Selamat datang.'
                    : 'Buat akun baru.'}
                </h1>

                <p>
                  {authMode === 'login'
                    ? 'Masuk dan lanjutkan pengelolaan keuanganmu.'
                    : 'Mulai mencatat keuangan dengan akun pribadimu.'}
                </p>

              </div>

              <div className="auth-tabs">

                <button
                  type="button"
                  className={
                    authMode === 'login'
                      ? 'active'
                      : ''
                  }
                  aria-pressed={
                    authMode === 'login'
                  }
                  disabled={busy}
                  onClick={() =>
                    changeAuthMode('login')
                  }
                >
                  Masuk
                </button>

                <button
                  type="button"
                  className={
                    authMode === 'register'
                      ? 'active'
                      : ''
                  }
                  aria-pressed={
                    authMode === 'register'
                  }
                  disabled={busy}
                  onClick={() =>
                    changeAuthMode('register')
                  }
                >
                  Daftar
                </button>

              </div>

              {error && (
                <div
                  className="error"
                  role="alert"
                >
                  <AlertCircle size={18} />
                  <span>{error}</span>
                </div>
              )}

              {authNotice && (
                <div
                  className="notice"
                  role="status"
                >
                  <CheckCircle2 size={18} />
                  <span>{authNotice}</span>
                </div>
              )}

              <form
                className="auth-form"
                onSubmit={authenticate}
              >

                {/* Full Name */}

                {authMode === 'register' && (
                  <div className="auth-field">

                    <label htmlFor="full-name">
                      Nama lengkap
                    </label>

                    <div className="auth-input">

                      <UserRound size={18} />

                      <input
                        id="full-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Masukkan nama lengkap"
                        required
                        minLength={2}
                        maxLength={80}
                        disabled={busy}
                        value={fullName}
                        onChange={(event) =>
                          setFullName(
                            event.target.value
                          )
                        }
                      />

                    </div>

                  </div>
                )}

                {/* Email */}

                <div className="auth-field">

                  <label htmlFor="auth-email">
                    Alamat email
                  </label>

                  <div className="auth-input">

                    <Mail size={18} />

                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      placeholder="nama@email.com"
                      required
                      disabled={busy}
                      value={email}
                      onChange={(event) =>
                        setEmail(
                          event.target.value
                        )
                      }
                    />

                  </div>

                </div>

                {/* Password */}

                <div className="auth-field">

                  <label htmlFor="auth-password">
                    Password
                  </label>

                  <div className="auth-input">

                    <LockKeyhole size={18} />

                    <input
                      id="auth-password"
                      type={
                        showPassword
                          ? 'text'
                          : 'password'
                      }
                      required
                      minLength={
                        authMode === 'register'
                          ? 8
                          : undefined
                      }
                      autoComplete={
                        authMode === 'login'
                          ? 'current-password'
                          : 'new-password'
                      }
                      placeholder="Masukkan password"
                      disabled={busy}
                      value={password}
                      onChange={(event) =>
                        setPassword(
                          event.target.value
                        )
                      }
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      aria-label={
                        showPassword
                          ? 'Sembunyikan password'
                          : 'Tampilkan password'
                      }
                      onClick={() =>
                        setShowPassword(
                          (previous) => !previous
                        )
                      }
                    >
                      {showPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>

                  </div>

                </div>

                {/* Confirm Password */}

                {authMode === 'register' && (
                  <div className="auth-field confirm-password">

                    <label htmlFor="confirm-password">
                      Konfirmasi password
                    </label>

                    <div className="auth-input">

                      <LockKeyhole size={18} />

                      <input
                        id="confirm-password"
                        type={
                          showPassword
                            ? 'text'
                            : 'password'
                        }
                        required
                        minLength={8}
                        autoComplete="new-password"
                        placeholder="Ulangi password"
                        disabled={busy}
                        value={confirmPassword}
                        onChange={(event) =>
                          setConfirmPassword(
                            event.target.value
                          )
                        }
                      />

                    </div>

                    <small className="password-hint">
                      Gunakan minimal 8 karakter.
                    </small>

                  </div>
                )}

                <button
                  type="submit"
                  className="primary auth-submit"
                  disabled={busy}
                >
                  {busy ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="spinner"
                      />
                      Memproses...
                    </>
                  ) : (
                    <>
                      {authMode === 'login'
                        ? 'Masuk ke akun'
                        : 'Buat akun'}

                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

              </form>

              <div className="auth-switch">

                <span>
                  {authMode === 'login'
                    ? 'Belum punya akun?'
                    : 'Sudah punya akun?'}
                </span>

                <button
                  type="button"
                  className="text-button"
                  disabled={busy}
                  onClick={() =>
                    changeAuthMode(
                      authMode === 'login'
                        ? 'register'
                        : 'login'
                    )
                  }
                >
                  {authMode === 'login'
                    ? 'Daftar sekarang'
                    : 'Masuk di sini'}
                </button>

              </div>

              <div className="auth-footer">
                <ShieldCheck size={15} />

                <span>
                  Akses akun melalui Supabase Auth
                </span>
              </div>

            </div>

          </section>

        </div>

        <footer className="auth-page-footer">

          <span>
            © {new Date().getFullYear()} Rupiah.
          </span>

          <span>
            Dibuat untuk keuangan sehari-hari.
          </span>

        </footer>

      </main>
    );
  }

  /* ==========================================
     32. APPLICATION
  ========================================== */

  return (
    <div
      className={`shell ${
        collapsed ? 'collapsed' : ''
      }`}
    >

      {!reducedMotion && <MoneyRain />}

      {/* ======================================
         33. DESKTOP SIDEBAR
      ====================================== */}

      <aside
        className="sidebar sidebar-redesign"
        id="desktop-sidebar"
        aria-label="Navigasi desktop"
      >

        <div className="sidebar-header">

          <Brand />

          <button
            type="button"
            className="sidebar-toggle"
            aria-label={
              collapsed
                ? 'Buka sidebar'
                : 'Perkecil sidebar'
            }
            aria-expanded={!collapsed}
            aria-controls="desktop-sidebar"
            title={
              collapsed
                ? 'Buka sidebar'
                : 'Perkecil sidebar'
            }
            onClick={() =>
              setCollapsed(
                (previous) => !previous
              )
            }
          >
            <Menu size={20} />
          </button>

        </div>

        <nav className="sidebar-navigation">

          <small className="workspace-label">
            MENU UTAMA
          </small>

          {navigation.map(
            ({ name, icon: Icon }) => (
              <button
                key={name}
                type="button"
                className={`nav ${name === 'Riwayat Transaksi' ? 'history-nav' : ''} ${
                  view === name
                    ? 'active'
                    : ''
                }`}
                title={name}
                aria-label={name}
                aria-current={
                  view === name
                    ? 'page'
                    : undefined
                }
                onClick={() =>
                  changeView(name)
                }
              >
                <Icon
                  size={20}
                  strokeWidth={1.8}
                />

                <span className="nav-text">
                  {name}
                </span>

                {view === name && (
                  <ChevronRight
                    size={15}
                    className="nav-arrow"
                  />
                )}

              </button>
            )
          )}

        </nav>

        <div className="sidebottom">
          <div className="sidebar-credit">
            <span className="sidebar-credit-icon"><Code2 size={19} /></span>
            <div className="sidebar-credit-content">
              <small>Designed &amp; developed by</small>
              <a
                href="https://www.instagram.com/lutfiansyahz_/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram @lutfiansyahz"
              >
                @lutfiansyahz
              </a>
            </div>
          </div>
          <div className="sidebar-credit-footer">Rupiah <span /> Personal Finance</div>
        </div>

      </aside>

      {/* ======================================
         34. MAIN CONTENT
      ====================================== */}

      <main className="main">

        {/* Topbar */}

        <header className="topbar">

          <div className="breadcrumb">

            <span>Rupiah</span>

            <ChevronRight size={15} />

            <strong>{view}</strong>

          </div>

          <Brand mobile />

          <div className="topbar-actions">

            {supabase && view !== 'Profil' && (
              <button
                type="button"
                className="icon-button refresh-button"
                title="Muat ulang transaksi"
                aria-label="Muat ulang transaksi"
                disabled={
                  loadingData || busy
                }
                onClick={refreshTransactions}
              >
                <RefreshCw
                  size={18}
                  className={
                    loadingData
                      ? 'spinner'
                      : ''
                  }
                />
              </button>
            )}

            <ThemeButton
              dark={dark}
              onClick={toggleTheme}
            />

            <span className="topbar-divider" />

            {/* Account Dropdown */}

            <div className="account-menu">

              <button
                type="button"
                className="account-button"
                aria-label="Menu akun"
                aria-expanded={accountOpen}
                aria-controls="account-dropdown"
                onClick={() =>
                  setAccountOpen(
                    (previous) => !previous
                  )
                }
              >

                <span className="avatar">
                  {accountInitial}
                </span>

                <span className="account-info">

                  <strong>{displayName}</strong>

                  <small>Akun pribadi</small>

                </span>

                <ChevronDown
                  size={15}
                  className={`account-chevron ${
                    accountOpen
                      ? 'open'
                      : ''
                  }`}
                />

              </button>

              {accountOpen && (
                <div
                  className="account-dropdown"
                  id="account-dropdown"
                >

                  <div className="dropdown-heading">

                    <strong>{displayName}</strong>

                    <small className="account-email">
                      {user?.email ||
                        'Akun demo'}
                    </small>

                  </div>

                  <div className="dropdown-divider" />

                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() =>
                      changeView('Profil')
                    }
                  >
                    <UserRound size={17} />
                    Profil saya
                  </button>

                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      toggleTheme();
                      setAccountOpen(false);
                    }}
                  >
                    {dark ? (
                      <Sun size={17} />
                    ) : (
                      <Moon size={17} />
                    )}

                    {dark
                      ? 'Mode terang'
                      : 'Mode gelap'}
                  </button>

                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setHideBalance(
                        (previous) => !previous
                      );

                      setAccountOpen(false);
                    }}
                  >
                    {hideBalance ? (
                      <Eye size={17} />
                    ) : (
                      <EyeOff size={17} />
                    )}

                    {hideBalance
                      ? 'Tampilkan total saldo'
                      : 'Sembunyikan total saldo'}
                  </button>

                  {supabase && (
                    <>
                      <div className="dropdown-divider" />

                      <button
                        type="button"
                        className="dropdown-item danger"
                        disabled={
                          busy ||
                          profileBusy ||
                          passwordBusy
                        }
                        onClick={logout}
                      >
                        <LogOut size={17} />
                        Keluar dari akun
                      </button>
                    </>
                  )}

                </div>
              )}

            </div>

          </div>

        </header>

        {/* ======================================
           35. PAGE HEADER
        ====================================== */}

        <section className="page-header">

          <div
            className="page-heading"
            key={view}
          >

            <span className="eyebrow">

              {view === 'Dashboard'
                ? 'RINGKASAN KEUANGAN'
                : view !== 'Profil'
                  ? 'AKTIVITAS KEUANGAN'
                  : 'PENGATURAN AKUN'}

            </span>

            <h1>
              {view === 'Dashboard'
                ? `${getGreeting()}, ${firstName}.`
                : view !== 'Profil'
                  ? (view === 'Riwayat Transaksi' ? 'Riwayat transaksi' : 'Transaksi')
                  : 'Profil saya'}
            </h1>

            <p>
              {view === 'Dashboard'
                ? 'Pantau dan kelola keuanganmu hari ini.'
                : view !== 'Profil'
                  ? 'Semua catatan pemasukan dan pengeluaranmu.'
                  : 'Kelola informasi pribadi dan keamanan akunmu.'}
            </p>

          </div>

          {view !== 'Profil' && (
            <button
              type="button"
              className="primary desktop-add desktop-add-redesign"
              disabled={
                busy ||
                loadingData ||
                dataFailed
              }
              onClick={() =>
                openTransaction()
              }
            >
              <span className="desktop-add-icon">
                <Plus size={18} />
              </span>

              <span>Transaksi baru</span>
            </button>
          )}

        </section>

        {/* ======================================
           36. NOTIFICATIONS
        ====================================== */}

        {isDemo && (
          <div className="notice demo-notice">

            <Database size={18} />

            <div>
              <strong>Mode demo</strong>

              <span>
                {' '}· Data tersimpan di browser.
              </span>
            </div>

          </div>
        )}

        {error && !modalOpen && (
          <div
            className="error"
            role="alert"
          >

            <AlertCircle size={18} />

            <span>{error}</span>

            <button
              type="button"
              className="icon-button"
              aria-label="Tutup pesan"
              onClick={() =>
                setError('')
              }
            >
              <X size={17} />
            </button>

          </div>
        )}

        {/* ======================================
           37. PROFILE PAGE
        ====================================== */}

        {view === 'Profil' ? (

          <div
            className="page-content profile-page"
            key="profile"
          >

            {/* Profile Banner */}

            <section className="panel profile-hero">

              <div
                className="profile-decoration"
                aria-hidden="true"
              >
                <UserRound
                  size={150}
                  strokeWidth={0.6}
                />
              </div>

              <div className="profile-hero-content">

                <span className="profile-avatar">
                  {accountInitial}
                </span>

                <div className="profile-identity">

                  <h2>{displayName}</h2>

                  <p>
                    {user?.email ||
                      'Akun demo lokal'}
                  </p>

                  <span className="profile-status">

                    {user?.email_confirmed_at ? (
                      <>
                        <ShieldCheck size={14} />
                        Email terverifikasi
                      </>
                    ) : (
                      <>
                        <UserRound size={14} />
                        {isDemo
                          ? 'Akun demo'
                          : 'Akun pribadi'}
                      </>
                    )}

                  </span>

                </div>

              </div>

            </section>

            {/* Account Summary */}

            <div className="profile-summary">

              <section className="panel profile-mini-card">

                <span className="profile-mini-icon">
                  <CalendarDays size={20} />
                </span>

                <div>

                  <small>Bergabung sejak</small>

                  <strong>
                    {user
                      ? formatDate(user.created_at)
                      : 'Mode demo'}
                  </strong>

                </div>

              </section>

              <section className="panel profile-mini-card">

                <span className="profile-mini-icon">
                  <Receipt size={20} />
                </span>

                <div>

                  <small>Total transaksi</small>

                  <strong>
                    {loadingData || dataFailed
                      ? '—'
                      : `${rows.length} transaksi`}
                  </strong>

                </div>

              </section>

              <section className="panel profile-mini-card">

                <span className="profile-mini-icon">
                  <CreditCard size={20} />
                </span>

                <div>

                  <small>Mata uang</small>

                  <strong>IDR · Rupiah</strong>

                </div>

              </section>

            </div>

            <div className="profile-grid">

              {/* Personal Information */}

              <section className="panel profile-card">

                <div className="profile-section-header">

                  <span className="profile-section-icon">
                    <UserRound size={21} />
                  </span>

                  <div>

                    <h3>Informasi pribadi</h3>

                    <p>
                      Perbarui identitas akunmu.
                    </p>

                  </div>

                </div>

                {profileError && (
                  <div
                    className="error"
                    role="alert"
                  >
                    <AlertCircle size={18} />

                    <span>{profileError}</span>
                  </div>
                )}

                <form
                  className="profile-form"
                  onSubmit={updateProfile}
                >

                  <label>

                    Nama lengkap

                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      autoComplete="name"
                      value={profileName}
                      disabled={profileBusy}
                      placeholder="Nama lengkap"
                      onChange={(event) =>
                        setProfileName(
                          event.target.value
                        )
                      }
                    />

                  </label>

                  <label>

                    Alamat email

                    <div className="profile-email-field">

                      <Mail size={18} />

                      <input
                        type="email"
                        value={user?.email || ''}
                        readOnly
                        placeholder="Akun demo"
                      />

                      <LockKeyhole size={15} />

                    </div>

                    <small>
                      Email digunakan sebagai
                      identitas login.
                    </small>

                  </label>

                  <div className="profile-form-actions">

                    <button
                      type="button"
                      className="cancel-button"
                      disabled={profileBusy}
                      onClick={() => {
                        setProfileName(
                          displayName
                        );

                        setProfileError('');
                      }}
                    >
                      Reset
                    </button>

                    <button
                      type="submit"
                      className="primary"
                      disabled={
                        profileBusy ||
                        passwordBusy ||
                        profileName.trim() === displayName
                      }
                    >
                      {profileBusy ? (
                        <LoaderCircle
                          size={17}
                          className="spinner"
                        />
                      ) : (
                        <Check size={17} />
                      )}

                      Simpan perubahan
                    </button>

                  </div>

                </form>

              </section>

              {/* Account Preferences */}

              <section className="panel profile-card">

                <div className="profile-section-header">

                  <span className="profile-section-icon">
                    <Settings size={21} />
                  </span>

                  <div>

                    <h3>Preferensi aplikasi</h3>

                    <p>
                      Sesuaikan pengalaman penggunaan.
                    </p>

                  </div>

                </div>

                <div className="preference-list">

                  <div className="preference-row">

                    <span className="preference-icon">
                      {dark ? (
                        <Moon size={19} />
                      ) : (
                        <Sun size={19} />
                      )}
                    </span>

                    <div className="preference-info">

                      <strong>Mode gelap</strong>

                      <small>
                        Gunakan tampilan bernuansa gelap.
                      </small>

                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={dark}
                      aria-label="Mode gelap"
                      className={`switch-control ${
                        dark ? 'on' : ''
                      }`}
                      onClick={toggleTheme}
                    >
                      <span />
                    </button>

                  </div>

                  <div className="preference-row">

                    <span className="preference-icon">
                      <EyeOff size={19} />
                    </span>

                    <div className="preference-info">

                      <strong>
                        Sembunyikan total saldo
                      </strong>

                      <small>
                        Sembunyikan nominal kartu saldo.
                      </small>

                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={hideBalance}
                      aria-label="Sembunyikan total saldo"
                      className={`switch-control ${
                        hideBalance ? 'on' : ''
                      }`}
                      onClick={() =>
                        setHideBalance(
                          (previous) => !previous
                        )
                      }
                    >
                      <span />
                    </button>

                  </div>

                  <div className="preference-row">

                    <span className="preference-icon">
                      <CreditCard size={19} />
                    </span>

                    <div className="preference-info">

                      <strong>Mata uang</strong>

                      <small>
                        Format nominal transaksi.
                      </small>

                    </div>

                    <span className="preference-value">
                      IDR
                    </span>

                  </div>

                </div>

              </section>

              {/* Password Settings */}

              {supabase && (
                <section className="panel profile-card">

                  <div className="profile-section-header">

                    <span className="profile-section-icon">
                      <LockKeyhole size={21} />
                    </span>

                    <div>

                      <h3>Ubah password</h3>

                      <p>
                        Perbarui keamanan akunmu.
                      </p>

                    </div>

                  </div>

                  {passwordError && (
                    <div
                      className="error"
                      role="alert"
                    >
                      <AlertCircle size={18} />

                      <span>{passwordError}</span>
                    </div>
                  )}

                  <form
                    className="profile-form"
                    onSubmit={updatePassword}
                  >

                    <label>

                      Password baru

                      <div className="auth-input">

                        <LockKeyhole size={18} />

                        <input
                          type={
                            showNewPassword
                              ? 'text'
                              : 'password'
                          }
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={newPassword}
                          disabled={passwordBusy}
                          placeholder="Minimal 8 karakter"
                          onChange={(event) =>
                            setNewPassword(
                              event.target.value
                            )
                          }
                        />

                        <button
                          type="button"
                          className="password-toggle"
                          aria-label={
                            showNewPassword
                              ? 'Sembunyikan password'
                              : 'Tampilkan password'
                          }
                          onClick={() =>
                            setShowNewPassword(
                              (previous) => !previous
                            )
                          }
                        >
                          {showNewPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>

                      </div>

                    </label>

                    <label>

                      Konfirmasi password baru

                      <div className="auth-input">

                        <LockKeyhole size={18} />

                        <input
                          type={
                            showNewPassword
                              ? 'text'
                              : 'password'
                          }
                          required
                          minLength={8}
                          autoComplete="new-password"
                          value={repeatNewPassword}
                          disabled={passwordBusy}
                          placeholder="Ulangi password baru"
                          onChange={(event) =>
                            setRepeatNewPassword(
                              event.target.value
                            )
                          }
                        />

                      </div>

                    </label>

                    <small>
                      Supabase dapat meminta autentikasi
                      ulang sebelum perubahan password.
                    </small>

                    <div className="profile-form-actions">

                      <button
                        type="submit"
                        className="primary"
                        disabled={
                          passwordBusy ||
                          profileBusy ||
                          !newPassword ||
                          !repeatNewPassword
                        }
                      >
                        {passwordBusy ? (
                          <LoaderCircle
                            size={17}
                            className="spinner"
                          />
                        ) : (
                          <LockKeyhole size={17} />
                        )}

                        Perbarui password
                      </button>

                    </div>

                  </form>

                </section>
              )}

              {/* Privacy */}

              <section className="panel profile-card">

                <div className="profile-section-header">

                  <span className="profile-section-icon">
                    <ShieldCheck size={21} />
                  </span>

                  <div>

                    <h3>Privasi & keamanan</h3>

                    <p>
                      Informasi mengenai akses akun.
                    </p>

                  </div>

                </div>

                <div className="privacy-list">

                  <div className="privacy-item">

                    <span className="privacy-icon">
                      <CheckCircle2 size={19} />
                    </span>

                    <div>

                      <strong>Transaksi pribadi</strong>

                      <p>
                        Transaksi dikaitkan dengan
                        identitas akun masing-masing.
                      </p>

                    </div>

                  </div>

                  <div className="privacy-item">

                    <span className="privacy-icon">
                      <LockKeyhole size={19} />
                    </span>

                    <div>

                      <strong>Akses berdasarkan akun</strong>

                      <p>
                        Aplikasi menggunakan autentikasi
                        dan aturan akses database.
                      </p>

                    </div>

                  </div>

                  <div className="privacy-item">

                    <span className="privacy-icon">
                      <Clock size={19} />
                    </span>

                    <div>

                      <strong>Terakhir masuk</strong>

                      <p>
                        {user?.last_sign_in_at
                          ? formatDate(
                              user.last_sign_in_at
                            )
                          : 'Tidak tersedia'}
                      </p>

                    </div>

                  </div>

                </div>

                {supabase && (
                  <button
                    type="button"
                    className="profile-logout-button"
                    disabled={
                      busy ||
                      profileBusy ||
                      passwordBusy
                    }
                    onClick={logout}
                  >
                    <LogOut size={18} />

                    Keluar dari akun

                    <ChevronRight size={16} />
                  </button>
                )}

              </section>

            </div>

          </div>

        ) : (

          <>

            {/* ==================================
               38. PERIOD TOOLBAR
            ================================== */}

            {view !== 'Riwayat Transaksi' && <div className="toolbar">

              <div className="period-info">

                <span className="period-icon">
                  <CalendarDays size={20} />
                </span>

                <div>

                  <small>Periode laporan</small>

                  <strong>
                    {formatPeriod(month)}
                  </strong>

                </div>

              </div>

              <div className="period-controls">

                <input
                  type="month"
                  aria-label="Pilih periode laporan"
                  value={month}
                  onChange={(event) =>
                    setMonth(
                      event.target.value
                    )
                  }
                />

                <button
                  type="button"
                  className={`period-button ${
                    !month ? 'selected' : ''
                  }`}
                  aria-pressed={!month}
                  onClick={() =>
                    setMonth('')
                  }
                >
                  Semua waktu
                </button>

              </div>

            </div>

            }

            {/* ==================================
               39. DATA LOADING
            ================================== */}

            {loadingData ? (

              <section
                className="panel data-loading"
                role="status"
              >

                <LoaderCircle
                  size={26}
                  className="spinner"
                />

                <strong>Memuat transaksi...</strong>

                <p>
                  Mengambil data dari database.
                </p>

              </section>

            ) : dataFailed ? (

              <section className="panel">

                <EmptyState
                  title="Data belum dapat dimuat"
                  description="Periksa koneksi internet dan coba muat ulang transaksi."
                  actionLabel="Coba lagi"
                  action={refreshTransactions}
                />

              </section>

            ) : (

              <div
                className="page-content"
                key={view}
              >

                {view === 'Dashboard' && (
                  <>

                    {/* ==========================
                       40. STATISTIC CARDS
                    ========================== */}

                    <div className="stats">

                      {/* Balance */}

                      <section className="panel stat hero stat-balance">

                        <div className="stathead">

                          <span>Total saldo</span>

                          <button
                            type="button"
                            className="balance-visibility"
                            aria-label={
                              hideBalance
                                ? 'Tampilkan total saldo'
                                : 'Sembunyikan total saldo'
                            }
                            onClick={() =>
                              setHideBalance(
                                (previous) => !previous
                              )
                            }
                          >
                            {hideBalance ? (
                              <EyeOff size={19} />
                            ) : (
                              <Eye size={19} />
                            )}
                          </button>

                        </div>

                        <h2 className="balance-value">
                          {hideBalance
                            ? 'Rp ••••••••'
                            : money(totals.balance)}
                        </h2>

                        <small>
                          Saldo dari seluruh transaksi
                        </small>

                        <div className="balance-footer">

                          <span className="balance-dot" />

                          <span>Saldo keseluruhan</span>

                          <Wallet size={21} />

                        </div>

                      </section>

                      {/* Income */}

                      <section className="panel stat stat-income">

                        <div className="stathead">

                          <span>Pemasukan</span>

                          <span className="stat-icon income">
                            <ArrowDownLeft size={20} />
                          </span>

                        </div>

                        <h2>{money(totals.income)}</h2>

                        <small>
                          {totals.incomeCount}
                          {' '}transaksi masuk
                        </small>

                        <button
                          type="button"
                          className="text-button stat-action"
                          disabled={busy}
                          onClick={() =>
                            openTransaction('income')
                          }
                        >
                          <Plus size={15} />
                          Catat pemasukan
                        </button>

                      </section>

                      {/* Expense */}

                      <section className="panel stat stat-expense">

                        <div className="stathead">

                          <span>Pengeluaran</span>

                          <span className="stat-icon expense">
                            <ArrowUpRight size={20} />
                          </span>

                        </div>

                        <h2>{money(totals.expense)}</h2>

                        <small>
                          {totals.expenseCount}
                          {' '}transaksi keluar
                        </small>

                        <button
                          type="button"
                          className="text-button stat-action"
                          disabled={busy}
                          onClick={() =>
                            openTransaction('expense')
                          }
                        >
                          <Plus size={15} />
                          Catat pengeluaran
                        </button>

                      </section>

                      {/* Saving Rate */}

                      <section className="panel stat stat-saving">

                        <div className="stathead">

                          <span>Tingkat tabungan</span>

                          <span className="stat-icon saving">
                            <TrendingUp size={20} />
                          </span>

                        </div>

                        <h2>
                          {totals.savingRate === null
                            ? '—'
                            : `${totals.savingRate}%`}
                        </h2>

                        <small>
                          Dari pemasukan periode ini
                        </small>

                        {totals.savingRate !== null && (
                          <div
                            className="saving-track"
                            role="progressbar"
                            aria-label="Tingkat tabungan"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={
                              Math.max(
                                0,
                                Math.min(
                                  100,
                                  totals.savingRate
                                )
                              )
                            }
                          >
                            <span
                              style={{
                                width: `${Math.max(
                                  0,
                                  Math.min(
                                    100,
                                    totals.savingRate
                                  )
                                )}%`,
                              }}
                            />
                          </div>
                        )}

                      </section>

                    </div>

                    {/* ==========================
                       41. CHARTS
                    ========================== */}

                    <div className="charts">

                      {/* Cash Flow */}

                      <section className="panel cashflow-panel">

                        <div className="sectionhead">

                          <div>

                            <h3>Arus kas</h3>

                            <p>
                              Pemasukan dan pengeluaran
                            </p>

                          </div>

                          <span className="chart-period">
                            6 bulan
                          </span>

                        </div>

                        <div className="cashflow-summary">

                          <div>

                            <small>
                              Selisih periode terpilih
                            </small>

                            <strong
                              className={
                                totals.netIncome >= 0
                                  ? 'green'
                                  : 'out'
                              }
                            >
                              {totals.netIncome > 0
                                ? '+'
                                : ''}

                              {money(totals.netIncome)}
                            </strong>

                          </div>

                          <div className="legend">

                            <span>
                              <i className="legend-income" />
                              Pemasukan
                            </span>

                            <span>
                              <i className="legend-expense" />
                              Pengeluaran
                            </span>

                          </div>

                        </div>

                        {hasChartData ? (

                          <div className="chart">

                            <ResponsiveContainer
                              width="100%"
                              height="100%"
                            >

                              <BarChart
                                data={bars}
                                barGap={5}
                                margin={{
                                  top: 12,
                                  right: 4,
                                  left: -8,
                                  bottom: 0,
                                }}
                              >

                                <CartesianGrid
                                  vertical={false}
                                  stroke="var(--line)"
                                  strokeDasharray="4 4"
                                />

                                <XAxis
                                  dataKey="name"
                                  axisLine={false}
                                  tickLine={false}
                                  tickMargin={12}
                                  tick={{
                                    fill: 'var(--muted)',
                                    fontSize: 11,
                                  }}
                                />

                                <YAxis
                                  tickFormatter={compactMoney}
                                  axisLine={false}
                                  tickLine={false}
                                  allowDecimals={false}
                                  tick={{
                                    fill: 'var(--muted)',
                                    fontSize: 11,
                                  }}
                                />

                                <Tooltip
                                  formatter={(value) =>
                                    money(Number(value))
                                  }
                                  cursor={{
                                    fill: 'var(--hover)',
                                  }}
                                  contentStyle={{
                                    background: 'var(--panel)',
                                    border: '1px solid var(--line)',
                                    borderRadius: 12,
                                    color: 'var(--ink)',
                                  }}
                                  labelStyle={{
                                    color: 'var(--ink)',
                                  }}
                                />

                                <Bar
                                  dataKey="Masuk"
                                  cursor="pointer"
                                  onClick={(_, index) => openCashflowDetail(index, 'income')}
                                  name="Pemasukan"
                                  fill={
                                    dark
                                      ? '#a9df9b'
                                      : '#287b55'
                                  }
                                  radius={[5, 5, 0, 0]}
                                  maxBarSize={28}
                                  isAnimationActive={
                                    !reducedMotion
                                  }
                                  animationDuration={650}
                                />

                                <Bar
                                  dataKey="Keluar"
                                  cursor="pointer"
                                  onClick={(_, index) => openCashflowDetail(index, 'expense')}
                                  name="Pengeluaran"
                                  fill={
                                    dark
                                      ? '#d49a87'
                                      : '#d18b72'
                                  }
                                  radius={[5, 5, 0, 0]}
                                  maxBarSize={28}
                                  isAnimationActive={
                                    !reducedMotion
                                  }
                                  animationDuration={750}
                                />

                              </BarChart>

                            </ResponsiveContainer>

                          </div>

                        ) : (

                          <div className="chart-empty-state">

                            <div
                              className="empty-chart-bars"
                              aria-hidden="true"
                            >
                              {[25, 42, 34, 65, 52, 80]
                                .map((height, index) => (
                                  <span
                                    key={index}
                                    style={{
                                      height: `${height}%`,
                                    }}
                                  />
                                ))}
                            </div>

                            <strong>
                              Belum ada aktivitas arus kas
                            </strong>

                            <p>
                              Grafik akan muncul setelah
                              transaksi pertama dicatat.
                            </p>

                            <button
                              type="button"
                              className="text-button"
                              onClick={() =>
                                openTransaction('income')
                              }
                            >
                              Catat pemasukan

                              <ArrowRight size={16} />
                            </button>

                          </div>

                        )}

                      </section>

                      {/* Expense Allocation */}

                      <section className="panel allocation-panel">

                        <div className="sectionhead">

                          <div>

                            <h3>Alokasi pengeluaran</h3>

                            <p>
                              Berdasarkan kategori transaksi
                            </p>

                          </div>

                        </div>

                        {pie.length ? (
                          <>

                            <div className="donut-wrapper">

                              <div className="chart donut">

                                <ResponsiveContainer
                                  width="100%"
                                  height="100%"
                                >

                                  <PieChart>

                                    <Pie
                                      data={pie}
                                      dataKey="value"
                                      nameKey="name"
                                      cursor="pointer"
                                      onClick={(_, index) => openAllocationDetail(index)}
                                      innerRadius={60}
                                      outerRadius={85}
                                      paddingAngle={3}
                                      stroke="none"
                                      isAnimationActive={
                                        !reducedMotion
                                      }
                                      animationDuration={700}
                                    >

                                      {pie.map((item) => (
                                        <Cell
                                          key={item.name}
                                          fill={item.color}
                                        />
                                      ))}

                                    </Pie>

                                    <Tooltip
                                      wrapperStyle={{
                                        pointerEvents: 'none',
                                        zIndex: 2,
                                      }}
                                      content={({ active, payload }) => {
                                        const entry = payload?.[0];
                                        if (!active || typeof entry?.value !== 'number') {
                                          return null;
                                        }

                                        return (
                                          <div
                                            className="expense-chart-tooltip"
                                            style={{
                                              display: 'grid',
                                              gap: 4,
                                              padding: '9px 12px',
                                              border: '1px solid #435247',
                                              borderRadius: 10,
                                              backgroundColor: '#1d2720',
                                              color: '#f5faf6',
                                              fontFamily: 'system-ui, "Segoe UI", sans-serif',
                                              fontSize: 13,
                                              lineHeight: 1.35,
                                              boxShadow: '0 6px 18px #0004',
                                            }}
                                          >
                                            <span style={{ color: '#e0ebe2', fontWeight: 600 }}>
                                              {entry.name ?? 'Pengeluaran'}
                                            </span>
                                            <strong style={{ color: '#fff', fontSize: 15 }}>
                                              {money(entry.value)}
                                            </strong>
                                          </div>
                                        );
                                      }}
                                    />

                                  </PieChart>

                                </ResponsiveContainer>

                              </div>

                              <div className="donut-center" style={{ pointerEvents: 'none' }}>

                                <small>
                                  Total pengeluaran
                                </small>

                                <strong>
                                  {money(totals.expense)}
                                </strong>

                              </div>

                            </div>

                            <div className="categories">

                              {pie.map((item) => {
                                const percentage =
                                  totals.expense
                                    ? (
                                        item.value /
                                        totals.expense
                                      ) * 100
                                    : 0;

                                return (
                                  <div
                                    key={item.name}
                                    className="category-item"
                                  >

                                    <div className="category-top">

                                      <span className="category-name">

                                        <i
                                          style={{
                                            background: item.color,
                                          }}
                                        />

                                        {item.name}

                                      </span>

                                      <span className="category-amount">

                                        <strong>
                                          {money(item.value)}
                                        </strong>

                                        <small>
                                          {percentage.toFixed(1)}%
                                        </small>

                                      </span>

                                    </div>

                                    <div className="category-track">

                                      <span
                                        style={{
                                          width: `${percentage}%`,
                                          background: item.color,
                                        }}
                                      />

                                    </div>

                                  </div>
                                );
                              })}

                            </div>

                          </>
                        ) : (

                          <div className="allocation-empty">

                            <div
                              className="empty-donut"
                              aria-hidden="true"
                            >
                              <span>
                                <Wallet size={27} />
                              </span>
                            </div>

                            <strong>
                              Belum ada pengeluaran
                            </strong>

                            <p>
                              Catat pengeluaran untuk
                              melihat alokasi keuanganmu.
                            </p>

                            <button
                              type="button"
                              className="text-button"
                              onClick={() =>
                                openTransaction('expense')
                              }
                            >
                              Catat pengeluaran

                              <ArrowRight size={16} />
                            </button>

                          </div>

                        )}

                      </section>

                    </div>

                  </>
                )}

                {/* ==============================
                   42. TRANSACTION SECTION
                ============================== */}

                {view === 'Riwayat Transaksi' && (
                  <div className="history-page">
                    <div className="history-summary">
                      {[
                        { label: 'Pemasukan', value: historyIncome, icon: ArrowDownLeft, expense: false },
                        { label: 'Pengeluaran', value: historyExpense, icon: ArrowUpRight, expense: true },
                        { label: 'Selisih', value: historyIncome - historyExpense, icon: Wallet, expense: false },
                      ].map(({label, value, icon: Icon, expense}) => (
                        <section className="history-summary-card" key={label}>
                          <span className={`history-summary-icon ${expense ? 'expense' : ''}`}><Icon size={21} /></span>
                          <div className="history-summary-content"><small>{label}</small><strong>{money(value)}</strong></div>
                        </section>
                      ))}
                    </div>
                    <div className="history-filters">
                      <div className="history-filter-group">
                        <label className="history-filter-label" htmlFor="history-from">Dari</label>
                        <input id="history-from" type="date" value={dateFrom} max={dateTo || undefined} onChange={e => setDateFrom(e.target.value)} />
                        <label className="history-filter-label" htmlFor="history-to">Sampai</label>
                        <input id="history-to" type="date" value={dateTo} min={dateFrom || undefined} onChange={e => setDateTo(e.target.value)} />
                      </div>
                      <button type="button" onClick={() => {setDateFrom(''); setDateTo(''); setQuery(''); setFilter('all');}}>Reset filter</button>
                    </div>
                  </div>
                )}

                <section className="panel transactions">

                  <div className="sectionhead transaction-heading">

                    <div>

                      <h3>
                        {view === 'Dashboard'
                          ? 'Transaksi terbaru'
                          : 'Semua transaksi'}
                      </h3>

                      <p>
                        {shown.length}
                        {' '}transaksi ditemukan
                      </p>

                    </div>

                    <div className="transaction-header-actions">

                      <button
                        type="button"
                        className="export-button"
                        disabled={!shown.length}
                        onClick={downloadCSV}
                      >
                        <Download size={17} />

                        <span>Export CSV</span>
                      </button>

                    </div>

                  </div>

                  {/* Search & Filter */}

                  <div className="filters">

                    <div className="search">

                      <Search size={18} />

                      <input
                        type="search"
                        aria-label="Cari transaksi"
                        placeholder="Cari transaksi..."
                        value={query}
                        onChange={(event) =>
                          setQuery(
                            event.target.value
                          )
                        }
                      />

                      {query && (
                        <button
                          type="button"
                          className="search-clear"
                          aria-label="Hapus pencarian"
                          onClick={() =>
                            setQuery('')
                          }
                        >
                          <X size={16} />
                        </button>
                      )}

                    </div>

                    <select
                      aria-label="Filter jenis transaksi"
                      value={filter}
                      onChange={(event) =>
                        setFilter(
                          event.target.value as TransactionFilter
                        )
                      }
                    >
                      <option value="all">
                        Semua jenis
                      </option>

                      <option value="income">
                        Pemasukan
                      </option>

                      <option value="expense">
                        Pengeluaran
                      </option>
                    </select>

                  </div>

                  {/* ============================
                     43. DESKTOP TABLE
                  ============================ */}

                  {shown.length > 0 && (
                    <div className="tablewrap desktop-transactions">

                      <table>

                        <thead>

                          <tr>
                            <th>Transaksi</th>
                            <th>Kategori</th>
                            <th>Tanggal</th>

                            <th className="amount-column">
                              Nominal
                            </th>

                            <th className="action-column">
                              Aksi
                            </th>
                          </tr>

                        </thead>

                        <tbody>

                          {displayedTransactions.map(
                            (row) => (
                              <tr key={row.id}>

                                <td>

                                  <div className="txname">

                                    <TransactionIcon
                                      type={row.type}
                                    />

                                    <div className="txname-info">

                                      <strong title={row.title}>
                                        {row.title}
                                      </strong>

                                      <small>
                                        {row.type === 'income'
                                          ? 'Pemasukan'
                                          : 'Pengeluaran'}
                                      </small>

                                    </div>

                                  </div>

                                </td>

                                <td>
                                  <span className="tag">
                                    {row.category}
                                  </span>
                                </td>

                                <td className="date-column">
                                  {formatDate(row.date)}
                                </td>

                                <td
                                  className={`amount-column ${
                                    row.type === 'income'
                                      ? 'green'
                                      : 'out'
                                  }`}
                                >
                                  {row.type === 'income'
                                    ? '+'
                                    : '−'}

                                  {money(row.amount)}
                                </td>

                                <td>

                                  <div className="actions">

                                    <button
                                      type="button"
                                      className="edit-button"
                                      title="Edit transaksi"
                                      aria-label={`Edit ${row.title}`}
                                      disabled={busy}
                                      onClick={() =>
                                        editTransaction(row)
                                      }
                                    >
                                      <Pencil size={16} />
                                    </button>

                                    <button
                                      type="button"
                                      className="delete-button"
                                      title="Hapus transaksi"
                                      aria-label={`Hapus ${row.title}`}
                                      disabled={busy}
                                      onClick={() =>
                                        requestDelete(row)
                                      }
                                    >
                                      <Trash2 size={16} />
                                    </button>

                                  </div>

                                </td>

                              </tr>
                            )
                          )}

                        </tbody>

                      </table>

                    </div>
                  )}

                  {/* ============================
                     44. MOBILE TRANSACTION LIST
                     Dipertahankan
                  ============================ */}

                  {shown.length > 0 && (
                    <div className="mobile-transactions">

                      {displayedTransactions.map(
                        (row) => (
                          <article
                            key={row.id}
                            className="mobile-transaction"
                          >

                            <div className="mobile-tx-main">

                              <TransactionIcon
                                type={row.type}
                              />

                              <div className="mobile-tx-info">

                                <strong>
                                  {row.title}
                                </strong>

                                <small>
                                  {row.category}
                                </small>

                              </div>

                              <div className="mobile-tx-value">

                                <strong
                                  className={
                                    row.type === 'income'
                                      ? 'green'
                                      : 'out'
                                  }
                                >
                                  {row.type === 'income'
                                    ? '+'
                                    : '−'}

                                  {money(row.amount)}
                                </strong>

                                <small>
                                  {formatDate(row.date)}
                                </small>

                              </div>

                            </div>

                            <div className="mobile-tx-actions">

                              <button
                                type="button"
                                className="edit-button"
                                disabled={busy}
                                aria-label={`Edit ${row.title}`}
                                onClick={() =>
                                  editTransaction(row)
                                }
                              >
                                <Pencil size={14} />
                                Edit
                              </button>

                              <button
                                type="button"
                                className="delete-button"
                                disabled={busy}
                                aria-label={`Hapus ${row.title}`}
                                onClick={() =>
                                  requestDelete(row)
                                }
                              >
                                <Trash2 size={14} />
                                Hapus
                              </button>

                            </div>

                          </article>
                        )
                      )}

                    </div>
                  )}

                  {/* Empty State */}

                  {!shown.length && (
                    <EmptyState
                      title={
                        query || filter !== 'all' || (view === 'Riwayat Transaksi' && (dateFrom || dateTo))
                          ? 'Transaksi tidak ditemukan'
                          : 'Belum ada transaksi'
                      }
                      description={
                        query || filter !== 'all' || (view === 'Riwayat Transaksi' && (dateFrom || dateTo))
                          ? 'Coba kata kunci atau filter yang berbeda.'
                          : 'Mulai catat pemasukan dan pengeluaranmu.'
                      }
                      actionLabel={
                        query || filter !== 'all' || (view === 'Riwayat Transaksi' && (dateFrom || dateTo))
                          ? 'Reset filter'
                          : 'Tambah transaksi'
                      }
                      action={() => {
                        if (
                          query ||
                          filter !== 'all' || (view === 'Riwayat Transaksi' && (dateFrom || dateTo))
                        ) {
                          setQuery('');
                          setFilter('all');
                          setDateFrom('');
                          setDateTo('');
                        } else {
                          openTransaction();
                        }
                      }}
                    />
                  )}

                  {view === 'Riwayat Transaksi' && shown.length > 0 && (
                    <div className="history-pagination">
                      <span className="history-pagination-info">Halaman {currentPage} dari {pageCount}</span>
                      <div className="pagination-buttons">
                        <button type="button" disabled={currentPage <= 1} onClick={() => setHistoryPage(currentPage - 1)}><ArrowLeft size={16} /> Sebelumnya</button>
                        <button type="button" disabled={currentPage >= pageCount} onClick={() => setHistoryPage(currentPage + 1)}>Berikutnya <ArrowRight size={16} /></button>
                      </div>
                    </div>
                  )}
                  {shown.length > 0 && (
                    <div className="transaction-footer">

                      <small>
                        Menampilkan{' '}
                        {displayedTransactions.length}
                        {' '}dari{' '}
                        {shown.length} transaksi
                      </small>

                      {view === 'Dashboard' && (
                        <button
                          type="button"
                          className="text-button"
                          onClick={() =>
                            changeView('Transaksi')
                          }
                        >
                          Lihat semua

                          <ArrowRight size={16} />
                        </button>
                      )}

                    </div>
                  )}

                </section>

              </div>

            )}

          </>

        )}

        {/* ======================================
           45. FOOTER
        ====================================== */}

        <footer className="app-footer">

          <span>
            © {new Date().getFullYear()} Rupiah.
          </span>

          <span>Personal finance tracker</span>

        </footer>

      </main>

      {/* ======================================
         46. MOBILE BOTTOM NAVIGATION
         Layout tetap dipertahankan
      ====================================== */}

      <nav
        className="bottom-nav"
        aria-label="Navigasi mobile"
      >

        <button
          type="button"
          className={`bottom-item ${
            view === 'Dashboard'
              ? 'active'
              : ''
          }`}
          aria-current={
            view === 'Dashboard'
              ? 'page'
              : undefined
          }
          onClick={() =>
            changeView('Dashboard')
          }
        >

          <span className="bottom-icon">
            <LayoutDashboard
              size={23}
              strokeWidth={1.8}
            />
          </span>

          <span>Beranda</span>

        </button>

        <button
          type="button"
          className="bottom-item bottom-add"
          aria-label="Tambah transaksi"
          disabled={
            busy ||
            loadingData ||
            dataFailed
          }
          onClick={() =>
            openTransaction()
          }
        >

          <span className="bottom-add-icon">
            <Plus size={27} />
          </span>

          <span>Tambah</span>

        </button>

        <button
          type="button"
          className={`bottom-item ${
            view === 'Transaksi'
              ? 'active'
              : ''
          }`}
          aria-current={
            view === 'Transaksi'
              ? 'page'
              : undefined
          }
          onClick={() =>
            changeView('Transaksi')
          }
        >

          <span className="bottom-icon">
            <Receipt
              size={23}
              strokeWidth={1.8}
            />
          </span>

          <span>Transaksi</span>

        </button>

      </nav>

      {/* ======================================
         47. SUCCESS TOAST
      ====================================== */}

      {success && (
        <div
          className="toast success-toast"
          role="status"
        >

          <span className="toast-icon">
            <CheckCircle2 size={22} />
          </span>

          <div className="toast-content">

            <strong>Berhasil</strong>

            <p>{success}</p>

          </div>

          <button
            type="button"
            className="toast-close"
            aria-label="Tutup notifikasi"
            onClick={() =>
              setSuccess('')
            }
          >
            <X size={18} />
          </button>

        </div>
      )}

      {/* ======================================
         48. TRANSACTION MODAL
      ====================================== */}

      {chartDetail && (
        <ChartDetailDialog
          detail={chartDetail}
          dark={dark}
          onClose={() => setChartDetail(null)}
        />
      )}

      {draft && (
        <div
          className="overlay"
          onClick={closeModal}
        >

          <section
            className="panel modal transaction-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="transaction-modal-title"
            tabIndex={-1}
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="sheet-handle" />

            <div className="sectionhead modal-heading">

              <div>

                <span className="eyebrow">
                  TRANSAKSI
                </span>

                <h2 id="transaction-modal-title">
                  {draft.id
                    ? 'Edit transaksi'
                    : 'Tambah transaksi'}
                </h2>

                <p>
                  {draft.id
                    ? 'Perbarui informasi transaksi.'
                    : 'Catat aktivitas keuangan terbaru.'}
                </p>

              </div>

              <button
                type="button"
                className="icon-button modal-close"
                aria-label="Tutup form"
                disabled={busy}
                onClick={closeModal}
              >
                <X size={21} />
              </button>

            </div>

            {error && (
              <div
                className="error"
                role="alert"
              >
                <AlertCircle size={18} />

                <span>{error}</span>
              </div>
            )}

            <form onSubmit={save}>

              <fieldset disabled={busy}>

                <div className="form-field">

                  <label>Jenis transaksi</label>

                  <div
                    className="type-selector"
                    role="group"
                    aria-label="Jenis transaksi"
                  >

                    <button
                      type="button"
                      className={`type-option expense-option ${
                        draft.type === 'expense'
                          ? 'active'
                          : ''
                      }`}
                      aria-pressed={
                        draft.type === 'expense'
                      }
                      onClick={() =>
                        setDraft({
                          ...draft,
                          type: 'expense',

                          category:
                            draft.type === 'expense'
                              ? draft.category
                              : categories.expense[0],
                        })
                      }
                    >
                      <ArrowUpRight size={20} />
                      Pengeluaran
                    </button>

                    <button
                      type="button"
                      className={`type-option income-option ${
                        draft.type === 'income'
                          ? 'active'
                          : ''
                      }`}
                      aria-pressed={
                        draft.type === 'income'
                      }
                      onClick={() =>
                        setDraft({
                          ...draft,
                          type: 'income',

                          category:
                            draft.type === 'income'
                              ? draft.category
                              : categories.income[0],
                        })
                      }
                    >
                      <ArrowDownLeft size={20} />
                      Pemasukan
                    </button>

                  </div>

                </div>

                {/* Amount */}

                <label>

                  Nominal transaksi

                  <div className="amount-input">

                    <span>Rp</span>

                    <input
                      required
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      value={
                        draft.amount
                          ? new Intl.NumberFormat(
                              'id-ID'
                            ).format(draft.amount)
                          : ''
                      }
                      onChange={(event) => {
                        const value =
                          event.target.value.replace(
                            /\D/g,
                            ''
                          );

                        const amount =
                          Number(value);

                        if (
                          Number.isSafeInteger(amount)
                        ) {
                          setDraft({
                            ...draft,
                            amount,
                          });
                        }
                      }}
                    />

                  </div>

                  {draft.amount > 0 && (
                    <small className="amount-preview">
                      {money(draft.amount)}
                    </small>
                  )}

                </label>

                {/* Description */}

                <label>

                  Deskripsi

                  <input
                    required
                    maxLength={120}
                    placeholder="Contoh: Makan siang"
                    value={draft.title}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        title: event.target.value,
                      })
                    }
                  />

                </label>

                <div className="form-grid">

                  <label>

                    Kategori

                    <select
                      value={draft.category}
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          category:
                            event.target.value,
                        })
                      }
                    >

                      {Array.from(
                        new Set([
                          ...categories[draft.type],
                          draft.category,
                        ])
                      ).map((category) => (
                        <option
                          key={category}
                          value={category}
                        >
                          {category}
                        </option>
                      ))}

                    </select>

                  </label>

                  <label>

                    Tanggal

                    <input
                      type="date"
                      required
                      value={draft.date}
                      onChange={(event) =>
                        setDraft({
                          ...draft,
                          date: event.target.value,
                        })
                      }
                    />

                  </label>

                </div>

              </fieldset>

              <div className="modal-actions">

                <button
                  type="button"
                  className="cancel-button"
                  disabled={busy}
                  onClick={closeModal}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="primary save-button"
                  disabled={busy}
                >
                  {busy ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="spinner"
                      />

                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={18} />

                      {draft.id
                        ? 'Simpan perubahan'
                        : 'Simpan transaksi'}
                    </>
                  )}
                </button>

              </div>

            </form>

          </section>

        </div>
      )}

      {/* ======================================
         49. DELETE CONFIRMATION
      ====================================== */}

      {deleteTarget && (
        <div
          className="overlay delete-overlay"
          onClick={closeModal}
        >

          <section
            className="panel modal delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            tabIndex={-1}
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <span className="delete-modal-icon">
              <Trash2 size={27} />
            </span>

            <h2 id="delete-modal-title">
              Hapus transaksi?
            </h2>

            <p>
              Transaksi ini akan dihapus secara
              permanen dan saldo akan dihitung ulang.
            </p>

            <div className="delete-preview">

              <TransactionIcon
                type={deleteTarget.type}
              />

              <div>

                <strong>
                  {deleteTarget.title}
                </strong>

                <small>
                  {formatDate(deleteTarget.date)}
                </small>

              </div>

              <strong
                className={
                  deleteTarget.type === 'income'
                    ? 'green'
                    : 'out'
                }
              >
                {money(deleteTarget.amount)}
              </strong>

            </div>

            {error && (
              <div
                className="error"
                role="alert"
              >
                <AlertCircle size={18} />

                <span>{error}</span>
              </div>
            )}

            <div className="modal-actions">

              <button
                type="button"
                className="cancel-button"
                disabled={busy}
                onClick={closeModal}
              >
                <ArrowLeft size={16} />
                Batal
              </button>

              <button
                type="button"
                className="danger-button"
                disabled={busy}
                onClick={removeTransaction}
              >
                {busy ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="spinner"
                    />

                    Menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 size={17} />
                    Hapus transaksi
                  </>
                )}
              </button>

            </div>

          </section>

        </div>
      )}

    </div>
  );
}
