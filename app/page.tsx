
'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import {
  Wallet,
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

/* ========================================
   01. TYPES
======================================== */

type Tx = {
  id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string;
};

type View = 'Dashboard' | 'Transaksi';

/* ========================================
   02. HELPER FUNCTIONS
======================================== */

const today = () => {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
};

const money = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString(
    'id-ID',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }
  );

const formatPeriod = (month: string) => {
  if (!month) return 'Semua waktu';

  return new Date(
    `${month}-01T12:00:00`
  ).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
};

const compactMoney = (value: number) => {
  if (Math.abs(value) >= 1000000) {
    return `${Number(
      (value / 1000000).toFixed(1)
    )}jt`;
  }

  if (Math.abs(value) >= 1000) {
    return `${Number(
      (value / 1000).toFixed(1)
    )}rb`;
  }

  return String(value);
};

/* ========================================
   03. TRANSACTION CATEGORIES
======================================== */

const cats = {
  income: [
    'Gaji',
    'Freelance',
    'Bonus',
    'Lainnya',
  ],

  expense: [
    'Makanan',
    'Transportasi',
    'Tagihan',
    'Belanja',
    'Hiburan',
    'Kesehatan',
    'Lainnya',
  ],
};

const blank = (): Tx => ({
  id: '',
  title: '',
  amount: 0,
  type: 'expense',
  category: 'Makanan',
  date: today(),
});

/* ========================================
   04. DEMO DATA
======================================== */

const demo: Tx[] = [
  {
    id: '1',
    title: 'Gaji bulanan',
    amount: 8500000,
    type: 'income',
    category: 'Gaji',
    date: today(),
  },
  {
    id: '2',
    title: 'Belanja kebutuhan',
    amount: 450000,
    type: 'expense',
    category: 'Belanja',
    date: today(),
  },
  {
    id: '3',
    title: 'Internet rumah',
    amount: 240000,
    type: 'expense',
    category: 'Tagihan',
    date: today(),
  },
  {
    id: '4',
    title: 'Makan siang',
    amount: 85000,
    type: 'expense',
    category: 'Makanan',
    date: today(),
  },
];

/* ========================================
   05. CHART COLORS
======================================== */

const colors = [
  '#278568',
  '#7696ad',
  '#d6a365',
  '#8d9b75',
  '#b58279',
  '#9386ad',
  '#94a3b8',
];

/* ========================================
   06. NAVIGATION
======================================== */

const navigation = [
  {
    name: 'Dashboard' as View,
    icon: LayoutDashboard,
  },
  {
    name: 'Transaksi' as View,
    icon: Receipt,
  },
];

/* ========================================
   07. MAIN COMPONENT
======================================== */

export default function Page() {
  const [rows, setRows] = useState<Tx[]>([]);

  const [user, setUser] = useState<string | null>(
    null
  );

  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [dark, setDark] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const [view, setView] = useState<View>(
    'Dashboard'
  );

  const [month, setMonth] = useState(
    today().slice(0, 7)
  );

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');

  const [draft, setDraft] = useState<Tx | null>(
    null
  );

  const [busy, setBusy] = useState(false);

  const [reducedMotion, setReducedMotion] =
    useState(false);

  /* ========================================
     08. INITIALIZATION
  ======================================== */

  useEffect(() => {
    setDark(
      localStorage.getItem('rupiah-theme') === 'dark'
    );

    setCollapsed(
      localStorage.getItem('rupiah-sidebar') ===
        'collapsed'
    );

    if (!supabase) {
      try {
        const saved =
          localStorage.getItem('rupiah-demo');

        setRows(
          JSON.parse(saved || 'null') || demo
        );
      } catch {
        setRows(demo);
      }

      setReady(true);
      return;
    }

    const client = supabase;

    client.auth.getSession().then(
      ({ data, error }) => {
        if (error) {
          setError(error.message);
        }

        setUser(data.session?.user.id || null);
        setReady(true);
      }
    );

    const { data } = client.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user.id || null);
        setReady(true);
      }
    );

    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  /* ========================================
     09. FETCH TRANSACTIONS
  ======================================== */

  useEffect(() => {
    if (!supabase || !user) return;

    let active = true;

    setRows([]);

    supabase
      .from('transactions')
      .select('id,title,amount,type,category,date')
      .eq('user_id', user)
      .order('date', {
        ascending: false,
      })
      .then(({ data, error }) => {
        if (!active) return;

        if (error) {
          setError(error.message);
        } else {
          setRows(data as Tx[]);
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  /* ========================================
     10. LOCAL STORAGE
  ======================================== */

  useEffect(() => {
    if (ready && !supabase) {
      localStorage.setItem(
        'rupiah-demo',
        JSON.stringify(rows)
      );
    }
  }, [rows, ready]);

  /* ========================================
     11. THEME PREFERENCES
  ======================================== */

  useEffect(() => {
    if (!ready) return;

    document.documentElement.dataset.theme =
      dark ? 'dark' : 'light';

    localStorage.setItem(
      'rupiah-theme',
      dark ? 'dark' : 'light'
    );
  }, [dark, ready]);

  /* ========================================
     12. SIDEBAR PREFERENCES
  ======================================== */

  useEffect(() => {
    if (!ready) return;

    localStorage.setItem(
      'rupiah-sidebar',
      collapsed ? 'collapsed' : 'expanded'
    );
  }, [collapsed, ready]);

  /* ========================================
     13. REDUCED MOTION
  ======================================== */

  useEffect(() => {
    const media = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    );

    const update = () =>
      setReducedMotion(media.matches);

    update();

    media.addEventListener('change', update);

    return () => {
      media.removeEventListener('change', update);
    };
  }, []);

  /* ========================================
     14. SUCCESS NOTIFICATION
  ======================================== */

  useEffect(() => {
    if (!success) return;

    const timer = window.setTimeout(() => {
      setSuccess('');
    }, 3500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [success]);

  /* ========================================
     15. ACCOUNT MENU
  ======================================== */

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

  /* ========================================
     16. MODAL SCROLL LOCK
  ======================================== */

  const modalOpen = Boolean(draft);

  useEffect(() => {
    if (!modalOpen) return;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) {
        setDraft(null);
      }
    }

    window.addEventListener(
      'keydown',
      handleEscape
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        'keydown',
        handleEscape
      );
    };
  }, [modalOpen, busy]);

  /* ========================================
     17. NAVIGATION HANDLERS
  ======================================== */

  function changeView(nextView: View) {
    setAccountOpen(false);

    if (nextView === view) return;

    setView(nextView);

    window.scrollTo({
      top: 0,
      behavior: 'auto',
    });
  }

  function toggleTheme() {
    setDark((previous) => !previous);
  }

  function openTransaction() {
    setError('');
    setAccountOpen(false);
    setDraft(blank());
  }

  function editTransaction(transaction: Tx) {
    setError('');
    setDraft({ ...transaction });
  }

  function closeTransaction() {
    if (busy) return;

    setDraft(null);
    setError('');
  }

  /* ========================================
     18. FINANCIAL CALCULATIONS
  ======================================== */

  const scoped = rows.filter(
    (r) => !month || r.date.startsWith(month)
  );

  const income = scoped.reduce(
    (sum, r) =>
      sum +
      (r.type === 'income'
        ? Number(r.amount)
        : 0),
    0
  );

  const expense = scoped.reduce(
    (sum, r) =>
      sum +
      (r.type === 'expense'
        ? Number(r.amount)
        : 0),
    0
  );

  const balance = rows.reduce(
    (sum, r) =>
      sum +
      (r.type === 'income'
        ? Number(r.amount)
        : -Number(r.amount)),
    0
  );

  const netIncome = income - expense;

  const savingRate = income
    ? Math.round(
        ((income - expense) / income) * 100
      )
    : null;

  const incomeCount = scoped.filter(
    (r) => r.type === 'income'
  ).length;

  const expenseCount = scoped.filter(
    (r) => r.type === 'expense'
  ).length;

  /* ========================================
     19. SEARCH AND FILTER
  ======================================== */

  const shown = scoped
    .filter(
      (r) =>
        (filter === 'all' || r.type === filter) &&
        `${r.title} ${r.category}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())
    )
    .sort(
      (a, b) => b.date.localeCompare(a.date)
    );

  const displayedTransactions =
    view === 'Dashboard'
      ? shown.slice(0, 8)
      : shown;

  /* ========================================
     20. EXPENSE CHART DATA
  ======================================== */

  const pie = cats.expense
    .map((name, index) => ({
      name,

      color: colors[index % colors.length],

      value: scoped
        .filter(
          (r) =>
            r.type === 'expense' &&
            r.category === name
        )
        .reduce(
          (sum, r) => sum + Number(r.amount),
          0
        ),
    }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value);

  /* ========================================
     21. CASH FLOW CHART DATA
  ======================================== */

  const bars = Array.from(
    { length: 6 },
    (_, i) => {
      const date = new Date(
        `${month || today().slice(0, 7)}-01T12:00:00`
      );

      date.setMonth(
        date.getMonth() - 5 + i
      );

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`;

      const transactions = rows.filter(
        (r) => r.date.startsWith(key)
      );

      return {
        name: date.toLocaleDateString('id-ID', {
          month: 'short',
        }),

        Masuk: transactions
          .filter((r) => r.type === 'income')
          .reduce(
            (sum, r) => sum + Number(r.amount),
            0
          ),

        Keluar: transactions
          .filter((r) => r.type === 'expense')
          .reduce(
            (sum, r) => sum + Number(r.amount),
            0
          ),
      };
    }
  );

  /* ========================================
     22. STATISTIC CARDS
  ======================================== */

  const statistics = [
    {
      label: 'Total saldo',
      value: money(balance),
      sub: 'Saldo seluruh transaksi',
      icon: Wallet,
      cls: 'hero',
      tone: 'balance',
    },
    {
      label: 'Pemasukan',
      value: money(income),
      sub: `${incomeCount} transaksi masuk`,
      icon: ArrowDownLeft,
      cls: '',
      tone: 'income',
    },
    {
      label: 'Pengeluaran',
      value: money(expense),
      sub: `${expenseCount} transaksi keluar`,
      icon: ArrowUpRight,
      cls: '',
      tone: 'expense',
    },
    {
      label: 'Tingkat tabungan',
      value:
        savingRate !== null
          ? `${savingRate}%`
          : '—',
      sub: 'Dari pemasukan periode ini',
      icon: TrendingUp,
      cls: '',
      tone: 'saving',
    },
  ];

  /* ========================================
     23. SAVE TRANSACTION
  ======================================== */

  async function save(e: FormEvent) {
    e.preventDefault();

    if (!draft || busy) return;

    setBusy(true);
    setError('');

    try {
      const { id, ...payload } = draft;

      if (
        !payload.title.trim() ||
        !Number.isSafeInteger(payload.amount) ||
        payload.amount <= 0
      ) {
        throw Error(
          'Masukkan judul dan nominal rupiah yang valid.'
        );
      }

      let saved = {
        ...payload,
        id: id || crypto.randomUUID(),
      };

      if (supabase) {
        if (!user) {
          throw Error('Silakan login.');
        }

        const result = id
          ? await supabase
              .from('transactions')
              .update(payload)
              .eq('id', id)
              .eq('user_id', user)
              .select()
              .single()
          : await supabase
              .from('transactions')
              .insert({
                ...payload,
                user_id: user,
              })
              .select()
              .single();

        if (result.error) {
          throw result.error;
        }

        saved = result.data;
      }

      setRows((old) =>
        id
          ? old.map((r) =>
              r.id === id ? saved : r
            )
          : [saved, ...old]
      );

      setDraft(null);

      setSuccess(
        id
          ? 'Transaksi berhasil diperbarui.'
          : 'Transaksi berhasil ditambahkan.'
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  /* ========================================
     24. DELETE TRANSACTION
  ======================================== */

  async function remove(id: string) {
    if (!confirm('Hapus transaksi ini?')) {
      return;
    }

    setError('');

    if (supabase) {
      const { error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id)
        .eq('user_id', user!);

      if (error) {
        setError(error.message);
        return;
      }
    }

    setRows((old) =>
      old.filter((r) => r.id !== id)
    );

    setSuccess('Transaksi berhasil dihapus.');
  }

  /* ========================================
     25. AUTHENTICATION
  ======================================== */

  async function auth(signup: boolean) {
    if (!supabase || busy) return;

    setBusy(true);
    setError('');

    try {
      const result = signup
        ? await supabase.auth.signUp({
            email,
            password,
          })
        : await supabase.auth.signInWithPassword({
            email,
            password,
          });

      if (result.error) {
        throw result.error;
      }

      if (signup && !result.data.session) {
        setError(
          'Periksa email untuk konfirmasi akun.'
        );
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  /* ========================================
     26. LOGOUT
  ======================================== */

  async function logout() {
    if (!supabase) return;

    setError('');
    setAccountOpen(false);

    const { error } =
      await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      return;
    }

    setRows([]);
  }

  /* ========================================
     27. EXPORT CSV
  ======================================== */

  function download() {
    const quote = (value: unknown) =>
      '"' +
      String(value)
        .replace(/^[=+\-@\t\r]/, "'$&")
        .replaceAll('"', '""') +
      '"';

    const csv = [
      'Tanggal,Deskripsi,Kategori,Jenis,Nominal',

      ...shown.map((r) =>
        [
          r.date,
          r.title,
          r.category,
          r.type,
          r.amount,
        ]
          .map(quote)
          .join(',')
      ),
    ].join('\r\n');

    const url = URL.createObjectURL(
      new Blob(['\uFEFF' + csv], {
        type: 'text/csv;charset=utf-8',
      })
    );

    const a = document.createElement('a');

    a.href = url;
    a.download = 'rupiah-transaksi.csv';

    document.body.appendChild(a);

    a.click();
    a.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    setSuccess('File CSV telah disiapkan.');
  }

  /* ========================================
     28. LOADING SCREEN
  ======================================== */

  if (!ready) {
    return (
      <main className="login">
        <div
          className="loading-screen"
          role="status"
        >
          <span className="logo loading-logo">
            <Wallet size={26} />
          </span>

          <strong>rupiah.</strong>

          <p>Menyiapkan ruang keuangan kamu.</p>

          <LoaderCircle
            size={22}
            className="spinner"
          />
        </div>
      </main>
    );
  }

  /* ========================================
     29. LOGIN PAGE
  ======================================== */

  if (supabase && !user) {
    return (
      <main className="login">
        <button
          type="button"
          className="login-theme icon-button"
          aria-label={
            dark ? 'Mode terang' : 'Mode gelap'
          }
          onClick={toggleTheme}
        >
          {dark ? (
            <Sun size={20} />
          ) : (
            <Moon size={20} />
          )}
        </button>

        <section className="panel auth">
          <div className="brand">
            <span className="logo">
              <Wallet size={22} />
            </span>

            <span className="brand-text">
              rupiah<span className="green">.</span>
            </span>
          </div>

          <div className="auth-heading">
            <span className="eyebrow">
              PERSONAL FINANCE
            </span>

            <h1>Selamat datang.</h1>

            <p>
              Kelola keuangan pribadi dengan lebih
              mudah dan terarah.
            </p>
          </div>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              auth(false);
            }}
          >
            <label>
              Email

              <input
                type="email"
                required
                autoComplete="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
              />
            </label>

            <label>
              Password

              <input
                type="password"
                required
                minLength={6}
                autoComplete="current-password"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
              />
            </label>

            <button
              type="submit"
              className="primary"
              disabled={busy}
            >
              {busy ? (
                <>
                  <LoaderCircle
                    size={17}
                    className="spinner"
                  />
                  Memproses...
                </>
              ) : (
                <>
                  Masuk
                  <ArrowRight size={17} />
                </>
              )}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => auth(true)}
            >
              Daftar akun
            </button>
          </form>

          <div className="auth-footer">
            Rupiah · Personal finance tracker
          </div>
        </section>
      </main>
    );
  }

  /* ========================================
     30. APPLICATION LAYOUT
  ======================================== */

  return (
    <div
      className={`shell ${
        collapsed ? 'collapsed' : ''
      }`}
    >
      {/* ========================================
          31. DESKTOP SIDEBAR
      ======================================== */}

      <aside
        className="sidebar"
        id="desktop-sidebar"
        aria-label="Navigasi desktop"
      >
        {/* Sidebar Header */}

        <div className="sidebar-header">
          <div className="brand">
            <span className="logo">
              <Wallet size={22} />
            </span>

            <span className="brand-text">
              rupiah<span className="green">.</span>
            </span>
          </div>

          {/* Hamburger Inside Sidebar */}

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

        {/* Navigation */}

        <div className="sidebar-navigation">
          <small className="workspace-label">
            WORKSPACE PRIBADI
          </small>

          {navigation.map(({ name, icon: Icon }) => (
            <button
              type="button"
              key={name}
              className={`nav ${
                view === name ? 'active' : ''
              }`}
              title={name}
              aria-label={name}
              aria-current={
                view === name ? 'page' : undefined
              }
              onClick={() => changeView(name)}
            >
              <Icon size={20} />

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
          ))}
        </div>

        {/* Sidebar Bottom */}

        <div className="sidebottom">
          <div className="sidebar-status">
            <span className="status-dot" />

            <div className="sidebar-status-text">
              <strong>Ruang pribadi</strong>

              <small>
                {supabase
                  ? 'Penyimpanan akun'
                  : 'Penyimpanan lokal'}
              </small>
            </div>
          </div>

          <small className="sidebar-version">
            Rupiah · v1.0
          </small>
        </div>
      </aside>

      {/* ========================================
          32. MAIN CONTENT
      ======================================== */}

      <main className="main">
        {/* ========================================
            33. TOPBAR
        ======================================== */}

        <div className="topbar">
          {/* Desktop Breadcrumb */}

          <div className="breadcrumb">
            <span>Workspace</span>

            <ChevronRight size={14} />

            <strong>{view}</strong>
          </div>

          {/* Mobile Brand */}

          <div className="mobile-brand">
            <span className="logo">
              <Wallet size={20} />
            </span>

            <span className="brand-text">
              rupiah<span className="green">.</span>
            </span>
          </div>

          {/* Header Actions */}

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-button theme-toggle"
              title={
                dark ? 'Mode terang' : 'Mode gelap'
              }
              aria-label={
                dark ? 'Mode terang' : 'Mode gelap'
              }
              aria-pressed={dark}
              onClick={toggleTheme}
            >
              {dark ? (
                <Sun size={19} />
              ) : (
                <Moon size={19} />
              )}
            </button>

            <span className="topbar-divider" />

            {/* Account Menu */}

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
                  <User size={18} />
                </span>

                <span className="account-info">
                  <strong>Akun pribadi</strong>

                  <small>
                    {supabase
                      ? 'Personal account'
                      : 'Mode demo'}
                  </small>
                </span>
              </button>

              {accountOpen && (
                <div
                  className="account-dropdown"
                  id="account-dropdown"
                >
                  <div className="dropdown-heading">
                    <strong>Akun pribadi</strong>

                    <small>
                      {supabase
                        ? 'Akun Rupiah'
                        : 'Workspace demo'}
                    </small>
                  </div>

                  <div className="dropdown-divider" />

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

                  {supabase && (
                    <button
                      type="button"
                      className="dropdown-item danger"
                      onClick={logout}
                    >
                      <LogOut size={17} />

                      Keluar dari akun
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ========================================
            34. PAGE HEADER
        ======================================== */}

        <header className="page-header">
          <div
            className="page-heading"
            key={view}
          >
            <div className="eyebrow">
              PERSONAL FINANCE
            </div>

            <h1>
              {view === 'Dashboard'
                ? 'Ringkasan keuangan'
                : 'Riwayat transaksi'}
            </h1>

            <p>
              {view === 'Dashboard'
                ? 'Pantau pemasukan, pengeluaran, dan saldo dalam satu tempat.'
                : 'Lihat dan kelola seluruh aktivitas keuangan kamu.'}
            </p>
          </div>

          <button
            type="button"
            className="primary desktop-add"
            onClick={openTransaction}
          >
            <Plus size={19} />

            Tambah transaksi
          </button>
        </header>

        {/* ========================================
            35. NOTIFICATIONS
        ======================================== */}

        {!supabase && (
          <div className="notice demo-notice">
            <span className="notice-dot" />

            <div>
              <strong>Mode demo</strong>

              <span>
                {' '}
                · Data tersimpan di browser perangkat
                ini.
              </span>
            </div>
          </div>
        )}

        {error && !draft && (
          <div className="error" role="alert">
            <span>{error}</span>

            <button
              type="button"
              className="icon-button"
              aria-label="Tutup pesan"
              onClick={() => setError('')}
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* ========================================
            36. PERIOD FILTER
        ======================================== */}

        <div className="toolbar">
          <div className="period-info">
            <span className="period-icon">
              <CalendarDays size={19} />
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
              onChange={(e) =>
                setMonth(e.target.value)
              }
            />

            <button
              type="button"
              className={`period-button ${
                !month ? 'selected' : ''
              }`}
              aria-pressed={!month}
              onClick={() => setMonth('')}
            >
              Semua waktu
            </button>
          </div>
        </div>

        {/* ========================================
            37. PAGE TRANSITION
        ======================================== */}

        <div
          className="page-content"
          key={view}
        >
          {view === 'Dashboard' && (
            <>
              {/* ========================================
                  38. STATISTIC CARDS
              ======================================== */}

              <div className="stats">
                {statistics.map((stat) => {
                  const Icon = stat.icon;

                  return (
                    <section
                      key={stat.label}
                      className={`panel stat ${stat.cls} stat-${stat.tone}`}
                    >
                      <div className="stathead">
                        <span>{stat.label}</span>

                        <span
                          className={`stat-icon ${stat.tone}`}
                        >
                          <Icon size={19} />
                        </span>
                      </div>

                      <h2>{stat.value}</h2>

                      <small>{stat.sub}</small>

                      {stat.tone === 'balance' && (
                        <div className="balance-footer">
                          <span className="balance-dot" />

                          <span>Saldo keseluruhan</span>
                        </div>
                      )}

                      {stat.tone === 'saving' &&
                        savingRate !== null && (
                          <div
                            className="saving-track"
                            role="progressbar"
                            aria-label="Tingkat tabungan"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.min(
                              100,
                              Math.max(0, savingRate)
                            )}
                          >
                            <span
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, savingRate)
                                )}%`,
                              }}
                            />
                          </div>
                        )}
                    </section>
                  );
                })}
              </div>

              {/* ========================================
                  39. FINANCIAL CHARTS
              ======================================== */}

              <div className="charts">
                {/* Cash Flow */}

                <section className="panel cashflow-panel">
                  <div className="sectionhead">
                    <div>
                      <h3>Arus kas</h3>

                      <p>
                        Pemasukan dan pengeluaran
                        enam bulan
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
                          netIncome >= 0
                            ? 'green'
                            : 'out'
                        }
                      >
                        {netIncome > 0 ? '+' : ''}
                        {money(netIncome)}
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

                  <div className="chart">
                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >
                      <BarChart
                        data={bars}
                        barGap={5}
                        margin={{
                          top: 10,
                          right: 5,
                          left: -10,
                          bottom: 0,
                        }}
                      >
                        <CartesianGrid
                          vertical={false}
                          strokeDasharray="4 4"
                          stroke="var(--line)"
                        />

                        <XAxis
                          dataKey="name"
                          tickLine={false}
                          axisLine={false}
                          tickMargin={12}
                          tick={{
                            fontSize: 11,
                            fill: 'var(--muted)',
                          }}
                        />

                        <YAxis
                          tickFormatter={compactMoney}
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fontSize: 11,
                            fill: 'var(--muted)',
                          }}
                        />

                        <Tooltip
                          formatter={(value) =>
                            money(Number(value))
                          }
                          cursor={{
                            fill: 'var(--hover, var(--bg))',
                          }}
                          contentStyle={{
                            background: 'var(--panel)',
                            borderColor: 'var(--line)',
                            borderRadius: 12,
                            color: 'var(--ink)',
                          }}
                          labelStyle={{
                            color: 'var(--ink)',
                          }}
                        />

                        <Bar
                          dataKey="Masuk"
                          name="Pemasukan"
                          fill={
                            dark
                              ? '#65b894'
                              : '#278568'
                          }
                          radius={[5, 5, 0, 0]}
                          maxBarSize={30}
                          isAnimationActive={
                            !reducedMotion
                          }
                          animationDuration={650}
                          animationEasing="ease-out"
                        />

                        <Bar
                          dataKey="Keluar"
                          name="Pengeluaran"
                          fill="#d6a365"
                          radius={[5, 5, 0, 0]}
                          maxBarSize={30}
                          isAnimationActive={
                            !reducedMotion
                          }
                          animationDuration={750}
                          animationEasing="ease-out"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Expense Allocation */}

                <section className="panel allocation-panel">
                  <div className="sectionhead">
                    <div>
                      <h3>Alokasi pengeluaran</h3>

                      <p>
                        Distribusi berdasarkan kategori
                      </p>
                    </div>
                  </div>

                  {pie.length > 0 ? (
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
                                innerRadius={59}
                                outerRadius={82}
                                paddingAngle={3}
                                stroke="none"
                                isAnimationActive={
                                  !reducedMotion
                                }
                                animationDuration={750}
                                animationEasing="ease-out"
                              >
                                {pie.map((item) => (
                                  <Cell
                                    key={item.name}
                                    fill={item.color}
                                  />
                                ))}
                              </Pie>

                              <Tooltip
                                formatter={(value) =>
                                  money(Number(value))
                                }
                                contentStyle={{
                                  background: 'var(--panel)',
                                  borderColor: 'var(--line)',
                                  borderRadius: 12,
                                  color: 'var(--ink)',
                                }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                        </div>

                        <div className="donut-center">
                          <small>Total pengeluaran</small>

                          <strong>
                            {money(expense)}
                          </strong>
                        </div>
                      </div>

                      {/* Category Details */}

                      <div className="categories">
                        {pie.map((item) => {
                          const percentage = expense
                            ? (item.value / expense) * 100
                            : 0;

                          return (
                            <div
                              className="category-item"
                              key={item.name}
                            >
                              <div className="category-top">
                                <span className="category-name">
                                  <i
                                    style={{
                                      background:
                                        item.color,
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
                    <div className="empty chart-empty">
                      <span className="empty-icon">
                        <Receipt size={25} />
                      </span>

                      <strong>
                        Belum ada pengeluaran
                      </strong>

                      <p>
                        Grafik akan muncul setelah
                        kamu mencatat pengeluaran.
                      </p>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          {/* ========================================
              40. TRANSACTION SECTION
          ======================================== */}

          <section className="panel transactions">
            <div className="sectionhead transaction-heading">
              <div>
                <h3>
                  {view === 'Dashboard'
                    ? 'Transaksi terbaru'
                    : 'Semua transaksi'}
                </h3>

                <p>
                  {shown.length} transaksi ditemukan
                </p>
              </div>

              <div className="transaction-header-actions">
                <button
                  type="button"
                  className="export-button"
                  onClick={download}
                >
                  <Download size={16} />

                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {/* Search and Filter */}

            <div className="filters">
              <div className="search">
                <Search size={18} />

                <input
                  type="search"
                  aria-label="Cari transaksi"
                  placeholder="Cari transaksi..."
                  value={query}
                  onChange={(e) =>
                    setQuery(e.target.value)
                  }
                />

                {query && (
                  <button
                    type="button"
                    className="search-clear"
                    aria-label="Hapus pencarian"
                    onClick={() => setQuery('')}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <select
                aria-label="Filter jenis transaksi"
                value={filter}
                onChange={(e) =>
                  setFilter(e.target.value)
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

            {/* ========================================
                41. DESKTOP TRANSACTION TABLE
            ======================================== */}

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
                    {displayedTransactions.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <div className="txname">
                            <span
                              className={`txicon ${r.type}`}
                            >
                              {r.type === 'income' ? (
                                <ArrowDownLeft size={18} />
                              ) : (
                                <ArrowUpRight size={18} />
                              )}
                            </span>

                            <strong title={r.title}>
                              {r.title}
                            </strong>
                          </div>
                        </td>

                        <td>
                          <span className="tag">
                            {r.category}
                          </span>
                        </td>

                        <td className="date-column">
                          {formatDate(r.date)}
                        </td>

                        <td
                          className={`amount-column ${
                            r.type === 'income'
                              ? 'green'
                              : 'out'
                          }`}
                        >
                          {r.type === 'income'
                            ? '+'
                            : '−'}

                          {money(r.amount)}
                        </td>

                        <td>
                          <div className="actions">
                            <button
                              type="button"
                              className="edit-button"
                              aria-label={`Edit ${r.title}`}
                              title="Edit transaksi"
                              onClick={() =>
                                editTransaction(r)
                              }
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              className="delete-button"
                              aria-label={`Hapus ${r.title}`}
                              title="Hapus transaksi"
                              onClick={() =>
                                remove(r.id)
                              }
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* ========================================
                42. MOBILE TRANSACTION LIST
            ======================================== */}

            {shown.length > 0 && (
              <div className="mobile-transactions">
                {displayedTransactions.map((r) => (
                  <article
                    className="mobile-transaction"
                    key={r.id}
                  >
                    <div className="mobile-tx-main">
                      <span
                        className={`txicon ${r.type}`}
                      >
                        {r.type === 'income' ? (
                          <ArrowDownLeft size={19} />
                        ) : (
                          <ArrowUpRight size={19} />
                        )}
                      </span>

                      <div className="mobile-tx-info">
                        <strong>{r.title}</strong>

                        <small>{r.category}</small>
                      </div>

                      <div className="mobile-tx-value">
                        <strong
                          className={
                            r.type === 'income'
                              ? 'green'
                              : 'out'
                          }
                        >
                          {r.type === 'income'
                            ? '+'
                            : '−'}

                          {money(r.amount)}
                        </strong>

                        <small>
                          {formatDate(r.date)}
                        </small>
                      </div>
                    </div>

                    <div className="mobile-tx-actions">
                      <button
                        type="button"
                        className="edit-button"
                        aria-label={`Edit ${r.title}`}
                        onClick={() =>
                          editTransaction(r)
                        }
                      >
                        <Pencil size={14} />

                        Edit
                      </button>

                      <button
                        type="button"
                        className="delete-button"
                        aria-label={`Hapus ${r.title}`}
                        onClick={() => remove(r.id)}
                      >
                        <Trash2 size={14} />

                        Hapus
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Empty State */}

            {!shown.length && (
              <div className="empty transaction-empty">
                <span className="empty-icon">
                  <Inbox size={28} />
                </span>

                <strong>
                  {query || filter !== 'all'
                    ? 'Transaksi tidak ditemukan'
                    : 'Belum ada transaksi'}
                </strong>

                <p>
                  {query || filter !== 'all'
                    ? 'Coba gunakan kata kunci atau filter yang berbeda.'
                    : 'Mulai catat pemasukan dan pengeluaran kamu.'}
                </p>

                {query || filter !== 'all' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setFilter('all');
                    }}
                  >
                    Reset filter
                  </button>
                ) : (
                  <button
                    type="button"
                    className="primary"
                    onClick={openTransaction}
                  >
                    <Plus size={17} />

                    Tambah transaksi
                  </button>
                )}
              </div>
            )}

            {/* Transaction Footer */}

            {shown.length > 0 && (
              <div className="transaction-footer">
                <small>
                  Menampilkan{' '}
                  {displayedTransactions.length} dari{' '}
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

        {/* ========================================
            43. FOOTER
        ======================================== */}

        <footer className="app-footer">
          <span>
            Rupiah © {new Date().getFullYear()}
          </span>

          <span>Personal finance tracker</span>
        </footer>
      </main>

      {/* ========================================
          44. MOBILE BOTTOM NAVIGATION
      ======================================== */}

      <nav
        className="bottom-nav"
        aria-label="Navigasi mobile"
      >
        {/* Home */}

        <button
          type="button"
          className={`bottom-item ${
            view === 'Dashboard' ? 'active' : ''
          }`}
          aria-label="Beranda"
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
            <LayoutDashboard size={22} />
          </span>

          <span>Beranda</span>
        </button>

        {/* Center Add Button */}

        <button
          type="button"
          className="bottom-item bottom-add"
          aria-label="Tambah transaksi"
          onClick={openTransaction}
        >
          <span className="bottom-add-icon">
            <Plus size={25} />
          </span>

          <span>Tambah</span>
        </button>

        {/* Transactions */}

        <button
          type="button"
          className={`bottom-item ${
            view === 'Transaksi' ? 'active' : ''
          }`}
          aria-label="Transaksi"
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
            <Receipt size={22} />
          </span>

          <span>Transaksi</span>
        </button>
      </nav>

      {/* ========================================
          45. SUCCESS TOAST
      ======================================== */}

      {success && (
        <div
          className="toast success-toast"
          role="status"
        >
          <span className="toast-icon">
            <CheckCircle2 size={21} />
          </span>

          <div className="toast-content">
            <strong>Berhasil</strong>

            <p>{success}</p>
          </div>

          <button
            type="button"
            className="toast-close"
            aria-label="Tutup notifikasi"
            onClick={() => setSuccess('')}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* ========================================
          46. TRANSACTION MODAL
      ======================================== */}

      {draft && (
        <div
          className="overlay"
          onClick={closeTransaction}
        >
          <section
            className="panel modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="transaction-modal-title"
            onClick={(e) =>
              e.stopPropagation()
            }
          >
            <div className="sheet-handle" />

            {/* Modal Header */}

            <div className="sectionhead modal-heading">
              <div>
                <span className="eyebrow">
                  TRANSAKSI
                </span>

                <h2 id="transaction-modal-title">
                  {draft.id ? 'Edit' : 'Tambah'} transaksi
                </h2>

                <p>
                  {draft.id
                    ? 'Perbarui informasi transaksi kamu.'
                    : 'Catat aktivitas keuangan terbaru.'}
                </p>
              </div>

              <button
                type="button"
                className="icon-button modal-close"
                aria-label="Tutup form"
                title="Tutup"
                onClick={closeTransaction}
                disabled={busy}
              >
                <X size={21} />
              </button>
            </div>

            {/* Modal Error */}

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            {/* ========================================
                47. TRANSACTION FORM
            ======================================== */}

            <form onSubmit={save}>
              {/* Transaction Type */}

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
                            : cats.expense[0],
                      })
                    }
                  >
                    <ArrowUpRight size={19} />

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
                            : cats.income[0],
                      })
                    }
                  >
                    <ArrowDownLeft size={19} />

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
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    placeholder="0"
                    value={draft.amount || ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        amount: Number(e.target.value),
                      })
                    }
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
                  value={draft.title}
                  placeholder="Contoh: Makan siang"
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      title: e.target.value,
                    })
                  }
                />
              </label>

              <div className="form-grid">
                {/* Category */}

                <label>
                  Kategori

                  <select
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        category: e.target.value,
                      })
                    }
                  >
                    {cats[draft.type].map(
                      (category) => (
                        <option
                          key={category}
                          value={category}
                        >
                          {category}
                        </option>
                      )
                    )}
                  </select>
                </label>

                {/* Date */}

                <label>
                  Tanggal

                  <input
                    required
                    type="date"
                    value={draft.date}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        date: e.target.value,
                      })
                    }
                  />
                </label>
              </div>

              {/* Form Actions */}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeTransaction}
                  disabled={busy}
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
    </div>
  );
}
