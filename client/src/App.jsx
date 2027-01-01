import { useCallback, useEffect, useRef, useState } from 'react';
import AboutModal from './components/AboutModal.jsx';
import AuthPage from './components/AuthPage.jsx';
import DeviceDetail from './components/DeviceDetail.jsx';
import DeviceModal from './components/DeviceModal.jsx';
import {
  ArrowRightIcon,
  BatteryIcon,
  BudsIcon,
  CalendarIcon,
  DeviceIcon,
  LogOutIcon,
  PlusIcon,
  WatchIcon,
  ZapIcon,
} from './components/Icons.jsx';
import { getDeviceTypeMeta } from './utils/deviceTypes.js';
import { formatDateLong } from './utils/formatters.js';

const TOKEN_STORAGE_KEY = 'melody_plus_token';

function parseDeviceIdFromHash() {
  const match = window.location.hash.match(/^#device-(\d+)$/);
  return match ? Number(match[1]) : null;
}

export default function App() {
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [dbMode, setDbMode] = useState('');

  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState(parseDeviceIdFromHash);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const profileRef = useRef(null);

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId) || null;

  const authHeaders = useCallback(
    (extra = {}) => ({
      ...extra,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }),
    [token]
  );

  const handleLogout = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setToken('');
    setUser(null);
    setDevices([]);
    setSelectedDeviceId(null);
    setModalOpen(false);
    setProfileOpen(false);
    setError('');
    if (window.location.hash) {
      window.history.replaceState(
        { deviceId: null },
        '',
        window.location.pathname + window.location.search
      );
    }
  }, []);

  function handleAuthSuccess(nextToken, nextUser, nextDbMode) {
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } catch {
      // Ignore storage errors
    }
    setToken(nextToken);
    setUser(nextUser);
    if (nextDbMode) setDbMode(nextDbMode);
    setError('');
    setSelectedDeviceId(null);
    window.history.replaceState(
      { deviceId: null },
      '',
      window.location.pathname + window.location.search
    );
  }

  function navigateToDevice(id, { replace = false } = {}) {
    setSelectedDeviceId(id);
    const nextUrl = id
      ? `#device-${id}`
      : window.location.pathname + window.location.search;
    const state = { deviceId: id };
    if (replace) {
      window.history.replaceState(state, '', nextUrl);
    } else if (window.location.hash !== (id ? `#device-${id}` : '')) {
      window.history.pushState(state, '', nextUrl);
    }
  }

  function handleBackToDevices() {
    if (window.history.state && window.history.state.deviceId) {
      window.history.back();
    } else {
      navigateToDevice(null, { replace: true });
    }
  }

  useEffect(() => {
    if (window.history.state === null) {
      window.history.replaceState(
        { deviceId: parseDeviceIdFromHash() },
        '',
        window.location.href
      );
    }

    function handlePopState(event) {
      const state = event.state;
      if (state && typeof state === 'object') {
        setModalOpen(Boolean(state.modal));
        setSelectedDeviceId(state.deviceId ?? null);
      } else {
        setModalOpen(false);
        setSelectedDeviceId(parseDeviceIdFromHash());
      }
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    function handleClickOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') setProfileOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileOpen]);

  useEffect(() => {
    let active = true;
    async function verifySession() {
      try {
        const healthRes = await fetch('/api/health');
        if (healthRes.ok && active) {
          const healthData = await healthRes.json();
          setDbMode(healthData.dbMode || '');
        }
      } catch {
        // Ignore health probe error
      }

      if (!token) {
        if (active) {
          setUser(null);
          setAuthChecking(false);
        }
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (active) handleLogout();
          return;
        }
        const data = await res.json();
        if (active) {
          setUser(data.user);
          if (data.dbMode) setDbMode(data.dbMode);
        }
      } catch {
        if (active) setError('Could not connect to the backend API.');
      } finally {
        if (active) setAuthChecking(false);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [token, handleLogout]);

  const loadDevices = useCallback(async () => {
    if (!token || !user) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/devices', { headers: authHeaders() });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok) throw new Error('Could not load devices from server.');
      const data = await res.json();
      setDevices(data);
    } catch (err) {
      setError(err.message || 'Failed to connect to the backend API.');
    } finally {
      setLoading(false);
    }
  }, [token, user, authHeaders, handleLogout]);

  useEffect(() => {
    if (user && token) {
      loadDevices();
    }
  }, [user, token, loadDevices]);

  function openAddModal() {
    setEditingDevice(null);
    setModalOpen(true);
    window.history.pushState(
      { deviceId: selectedDeviceId, modal: true },
      '',
      window.location.href
    );
  }

  function openEditModal(device) {
    setEditingDevice(device);
    setModalOpen(true);
    window.history.pushState(
      { deviceId: selectedDeviceId, modal: true },
      '',
      window.location.href
    );
  }

  function closeModal() {
    if (window.history.state?.modal) {
      window.history.back();
    } else {
      setModalOpen(false);
    }
  }

  async function handleSaveDevice(payload) {
    if (editingDevice) {
      const res = await fetch(`/api/devices/${editingDevice.id}`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to update device.');
      }
      const updated = await res.json();
      setDevices((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    } else {
      const res = await fetch('/api/devices', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        handleLogout();
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to add device.');
      }
      const created = await res.json();
      setDevices((prev) => [...prev, created]);
      setModalOpen(false);
      navigateToDevice(created.id, { replace: Boolean(window.history.state?.modal) });
    }
  }

  async function handleDeleteDevice(device) {
    setError('');
    const res = await fetch(`/api/devices/${device.id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.status === 401) {
      handleLogout();
      return;
    }
    if (!res.ok) {
      setError('Failed to delete device.');
      return;
    }
    setDevices((prev) => prev.filter((d) => d.id !== device.id));
    if (selectedDeviceId === device.id) {
      navigateToDevice(null, { replace: true });
    }
  }

  async function handleAddCharge(deviceId, payload) {
    const res = await fetch(`/api/devices/${deviceId}/charges`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
      handleLogout();
      return;
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Failed to add charge entry.');
    }
    const updated = await res.json();
    setDevices((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
  }

  async function handleUpdateCharge(deviceId, chargeId, payload) {
    const res = await fetch(`/api/devices/${deviceId}/charges/${chargeId}`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });
    if (res.status === 401) {
      handleLogout();
      return;
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Failed to update charge entry.');
    }
    const updated = await res.json();
    setDevices((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
  }

  async function handleDeleteCharge(deviceId, chargeId) {
    const res = await fetch(`/api/devices/${deviceId}/charges/${chargeId}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.status === 401) {
      handleLogout();
      return;
    }
    if (!res.ok) {
      setError('Failed to delete charge entry.');
      return;
    }
    const updated = await res.json();
    setDevices((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="flex items-center gap-3 rounded-2xl border border-sky-200/70 bg-white/90 px-6 py-4 text-sm font-semibold text-slate-600 shadow-lg shadow-sky-200/30 backdrop-blur-xl">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-sky-200 border-t-sky-500" />
          <span>Checking session...</span>
        </div>
      </div>
    );
  }

  if (!user || !token) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} dbMode={dbMode} />;
  }

  return (
    <div className="min-h-screen text-slate-900">
      {/* Sticky Translucent Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3.5 py-3 sm:gap-3 sm:px-6 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              title="About VOLTORA"
              aria-label="Open About VOLTORA"
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm transition hover:scale-105 hover:border-sky-300 hover:shadow active:scale-[0.96] sm:h-10 sm:w-10"
            >
              <img
                src="/VOLTORA.png"
                alt="VOLTORA logo"
                className="h-full w-full object-cover"
              />
            </button>
            <button
              type="button"
              onClick={handleBackToDevices}
              className="min-w-0 text-left transition hover:opacity-80"
            >
              <h1 className="truncate text-base font-bold leading-tight tracking-tight text-slate-800 sm:text-lg">
                VOLTORA
              </h1>
              <p className="hidden truncate text-xs text-slate-500 sm:block">
                Device Battery &amp; Durability Tracker
              </p>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            {!selectedDevice && (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-3.5 text-sm font-semibold leading-none text-white shadow-md shadow-sky-300/45 transition hover:-translate-y-0.5 hover:from-sky-400 hover:to-indigo-400 hover:shadow-lg hover:shadow-sky-300/60 active:scale-[0.98] sm:gap-2 sm:px-4"
              >
                <PlusIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Add Device</span>
                <span className="sm:hidden">Add</span>
              </button>
            )}

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                aria-label="Open profile menu"
                title={user.name || user.username}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border bg-white text-sm font-bold shadow-sm transition hover:-translate-y-0.5 hover:shadow active:scale-[0.96] ${
                  profileOpen
                    ? 'border-sky-300 bg-sky-50 text-sky-700 ring-4 ring-sky-100'
                    : 'border-slate-200 text-sky-700 hover:border-sky-300 hover:bg-sky-50/70'
                }`}
              >
                {(user.name || user.username || 'U').charAt(0).toUpperCase()}
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2.5 w-60 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-2xl shadow-slate-900/10 backdrop-blur-xl"
                >
                  <div className="flex items-center gap-3 rounded-xl border border-sky-100/80 bg-gradient-to-br from-sky-50/80 to-indigo-50/50 px-3 py-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-sky-700 shadow-sm ring-1 ring-sky-200/70">
                      {(user.name || user.username || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {user.name || user.username}
                      </p>
                      {user.email && (
                        <p className="truncate text-xs text-slate-500">
                          {user.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="mt-1.5 flex h-10 w-full items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-semibold leading-none text-rose-600 transition hover:bg-rose-50 active:scale-[0.98]"
                  >
                    <LogOutIcon className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-3.5 py-5 sm:px-6 sm:py-10">
        {error && (
          <div className="mb-6 flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm font-medium text-rose-700 shadow-sm backdrop-blur-sm">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadDevices}
              className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100"
            >
              Retry
            </button>
          </div>
        )}

        {selectedDevice ? (
          <DeviceDetail
            device={selectedDevice}
            onBack={handleBackToDevices}
            onEditDevice={openEditModal}
            onDeleteDevice={handleDeleteDevice}
            onAddCharge={handleAddCharge}
            onUpdateCharge={handleUpdateCharge}
            onDeleteCharge={handleDeleteCharge}
          />
        ) : loading ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/70 bg-white/85 px-6 py-20 text-center shadow-lg shadow-slate-200/30 backdrop-blur-xl">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-sky-200 border-t-sky-500" />
            <p className="mt-3 text-sm font-medium text-slate-500">
              Loading your devices...
            </p>
          </div>
        ) : devices.length === 0 ? (
          <section className="relative overflow-hidden rounded-3xl border border-sky-200/70 bg-white/90 px-5 py-12 text-center shadow-xl shadow-sky-200/30 backdrop-blur-xl sm:px-6 sm:py-20">
            <div className="pointer-events-none absolute -left-20 -top-20 h-60 w-60 rounded-full bg-sky-200/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -right-20 h-60 w-60 rounded-full bg-indigo-200/35 blur-3xl" />

            <div className="relative mx-auto flex items-center justify-center gap-3">
              <div className="flex h-12 w-12 -rotate-6 items-center justify-center rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50 to-teal-50 text-emerald-500 shadow-sm">
                <WatchIcon className="h-6 w-6" />
              </div>
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-100 to-sky-50 text-indigo-600 shadow-md shadow-indigo-200/50">
                <BudsIcon className="h-8 w-8" />
              </div>
              <div className="flex h-12 w-12 rotate-6 items-center justify-center rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50 to-orange-50 text-amber-500 shadow-sm">
                <DeviceIcon className="h-6 w-6" />
              </div>
            </div>

            <h2 className="relative mt-7 text-xl font-bold tracking-tight text-slate-800">
              No devices in list
            </h2>
            <p className="relative mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              Add your Buds, Watch, Neckband, Headphones, or other connected
              devices to track charge dates, battery percentages, and average
              single-charge durability.
            </p>

            <button
              type="button"
              onClick={openAddModal}
              className="relative mt-7 inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-6 text-sm font-semibold leading-none text-white shadow-lg shadow-sky-300/50 transition hover:-translate-y-0.5 hover:from-sky-400 hover:to-indigo-400 hover:shadow-xl hover:shadow-sky-300/60 active:scale-[0.98]"
            >
              <PlusIcon className="h-4 w-4" />
              <span>Add Device</span>
            </button>
          </section>
        ) : (
          <div className="space-y-6">
            {/* Overview Header */}
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">
                  Your Devices
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Welcome back,{' '}
                  <span className="font-semibold text-slate-700">
                    {user.name || user.username}
                  </span>{' '}
                  — select any card to open its durability log
                </p>
              </div>
              <span className="inline-flex h-7 items-center rounded-full border border-slate-200/80 bg-white/90 px-3 text-xs font-semibold leading-none text-slate-600 shadow-sm">
                {devices.length} {devices.length === 1 ? 'device' : 'devices'}
              </span>
            </div>

            {/* Upgraded Pastel Device Cards */}
            <section className="grid gap-4 sm:grid-cols-2">
              {devices.map((device) => {
                const typeMeta = getDeviceTypeMeta(device.type);
                const DeviceTypeIcon = typeMeta.icon;
                return (
                  <div
                    key={device.id}
                    onClick={() => navigateToDevice(device.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigateToDevice(device.id);
                      }
                    }}
                    className={`group overflow-hidden rounded-2xl border bg-white/90 shadow-md shadow-slate-200/35 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-200/60 ${typeMeta.cardBorderClass}`}
                  >
                    {/* Per-type soft pastel top bar */}
                    <div
                      className={`h-1 w-full bg-gradient-to-r ${typeMeta.accentBarClass}`}
                    />

                    <div className="p-4 sm:p-5">
                      <div className="flex items-start gap-3.5 sm:gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm transition duration-300 group-hover:scale-[1.03] sm:h-16 sm:w-16">
                          {device.image ? (
                            <img
                              src={device.image}
                              alt={device.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div
                              className={`flex h-full w-full items-center justify-center bg-gradient-to-br ring-1 ring-inset ${typeMeta.iconBgClass}`}
                            >
                              <DeviceTypeIcon className="h-7 w-7 sm:h-8 sm:w-8" />
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                            <h3 className="truncate text-base font-bold text-slate-900 transition group-hover:text-slate-950">
                              {device.name}
                            </h3>
                            <span
                              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-none ring-1 ${typeMeta.badgeClass}`}
                            >
                              <DeviceTypeIcon className="h-3 w-3" />
                              <span>{typeMeta.label}</span>
                            </span>
                          </div>
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-500">
                            <CalendarIcon className="h-3.5 w-3.5 text-slate-400" />
                            <span>
                              Purchased {formatDateLong(device.purchaseDate)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs sm:mt-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 font-semibold leading-none text-emerald-700 ring-1 ring-emerald-200/70">
                            <ZapIcon className="h-3 w-3" />
                            <span>
                              {device.averageDurability
                                ? device.averageDurability.label
                                : 'No avg yet'}
                            </span>
                          </span>
                          <span className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full bg-slate-100/90 px-2.5 font-medium leading-none text-slate-600 ring-1 ring-slate-200/60">
                            <BatteryIcon className="h-3 w-3 text-slate-400" />
                            <span>
                              {device.chargeCount}{' '}
                              {device.chargeCount === 1 ? 'cycle' : 'cycles'}
                            </span>
                          </span>
                        </div>

                        <span
                          className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 font-semibold leading-none transition-all duration-200 ${typeMeta.openBtnClass}`}
                        >
                          <span>Open</span>
                          <ArrowRightIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        )}
      </main>

      <DeviceModal
        isOpen={modalOpen}
        initialDevice={editingDevice}
        onClose={closeModal}
        onSave={handleSaveDevice}
      />

      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}
