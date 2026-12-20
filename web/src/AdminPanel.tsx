import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Undo2,
  Utensils
} from 'lucide-react';
import {
  adminFetchData,
  adminLogin,
  adminLogout,
  adminSaveAll,
  getConfiguredApiUrl,
  hasBuiltInApiUrl,
  isValidAppsScriptUrl,
  loadStoredSessionToken,
  saveCustomApiUrl,
  saveSessionToken,
  syncPublicLiveCache,
  type AdminCmsPayload,
  type AdminMenuItem,
  type AdminOfferItem
} from './adminApi';
import {
  MENU_CATEGORY_LABELS,
  type BuffetPackage,
  type MenuCategoryKey
} from './types';
import './admin.css';

type AdminTab = 'menu' | 'signatures' | 'buffets' | 'offers' | 'info';

const CATEGORY_KEYS = Object.keys(MENU_CATEGORY_LABELS) as MenuCategoryKey[];

const INFO_FIELDS: Array<{
  key: keyof NonNullable<AdminCmsPayload['restaurant']>;
  label: string;
  placeholder: string;
  multiline?: boolean;
}> = [
  { key: 'dailyHours', label: 'Daily Opening Hours', placeholder: '10:00 AM – 11:30 PM' },
  { key: 'costForTwo', label: 'Approx. Cost for Two', placeholder: '₹1,200 – ₹1,500' },
  { key: 'phoneDisplay', label: 'Phone Number (Displayed)', placeholder: '+91 92979 99905' },
  { key: 'phoneRaw', label: 'Phone Number (Dial Link)', placeholder: '+919297999905' },
  { key: 'whatsappNumber', label: 'WhatsApp Number (digits only)', placeholder: '919297999905' },
  { key: 'rating', label: 'Google Rating', placeholder: '4.7' },
  { key: 'reviewCount', label: 'Google Review Count', placeholder: '867' },
  { key: 'instagramUrl', label: 'Instagram Profile URL', placeholder: 'https://www.instagram.com/paradisebarbeque/' },
  { key: 'facebookUrl', label: 'Facebook Page URL', placeholder: 'https://www.facebook.com/p/Paradise-The-Barbeque-61580145231130/' },
  { key: 'zomatoUrl', label: 'Zomato Listing URL', placeholder: 'https://www.zomato.com/patna/paradise-the-barbeque-kankarbagh' },
  { key: 'eazyDinerUrl', label: 'EazyDiner Listing URL', placeholder: 'https://www.eazydiner.com/patna/paradise-the-barbeque-kankarbagh-patna-708908' },
  { key: 'googleMapsUrl', label: 'Direct Google Maps Listing URL', placeholder: 'https://www.google.com/maps/place/...' },
  { key: 'googleReviewsUrl', label: 'Direct Google Reviews URL', placeholder: 'https://www.google.com/maps/place/...' },
  { key: 'serviceOptions', label: 'Service Highlights', placeholder: 'All you can eat · Happy-hour food · Fireplace' },
  { key: 'tagline', label: 'Hero Tagline', placeholder: 'Short welcome tagline', multiline: true },
  { key: 'address', label: 'Full Address', placeholder: 'Full restaurant address', multiline: true }
];

function normalizeAdminCategory(cat: unknown): MenuCategoryKey {
  const key = String(cat || '').trim().toUpperCase();
  if (key in MENU_CATEGORY_LABELS) return key as MenuCategoryKey;
  return 'STARTERS';
}

function clonePayload(data: AdminCmsPayload): AdminCmsPayload {
  const copy = JSON.parse(JSON.stringify(data)) as AdminCmsPayload;
  copy.fullMenu = (copy.fullMenu || []).map((item) => ({
    ...item,
    category: normalizeAdminCategory(item.category)
  }));
  copy.signatureDishes = (copy.signatureDishes || []).map((item) => ({
    ...item,
    category: normalizeAdminCategory(item.category)
  }));
  return copy;
}

function makeTempId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export default function AdminPanel() {
  const [endpoint, setEndpoint] = useState<string>(() => getConfiguredApiUrl());
  const [customUrlInput, setCustomUrlInput] = useState<string>(() => getConfiguredApiUrl());
  const [showUrlConfig, setShowUrlConfig] = useState<boolean>(() => !getConfiguredApiUrl());

  const [token, setToken] = useState<string>(() => loadStoredSessionToken());
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);

  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(loadStoredSessionToken()));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState('');

  const [savedSnapshot, setSavedSnapshot] = useState<AdminCmsPayload | null>(null);
  const [draft, setDraft] = useState<AdminCmsPayload | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | MenuCategoryKey>('ALL');
  const [soldOutOnly, setSoldOutOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const isDirty = useMemo(() => {
    if (!draft || !savedSnapshot) return false;
    return JSON.stringify(draft) !== JSON.stringify(savedSnapshot);
  }, [draft, savedSnapshot]);

  // Warn before closing tab if there are unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  // Restore existing 6-hour session on reload
  useEffect(() => {
    if (!token || !endpoint) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;
    setAuthLoading(true);
    adminFetchData(endpoint, token).then((res) => {
      if (cancelled) return;
      if (res.ok && res.adminData) {
        const cloned = clonePayload(res.adminData);
        setSavedSnapshot(cloned);
        setDraft(clonePayload(cloned));
        syncPublicLiveCache(res.publicData);
        setErrorMsg('');
      } else {
        saveSessionToken('');
        setToken('');
        if (res.error) setErrorMsg(res.error);
      }
      setAuthLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [endpoint, token]);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const targetUrl = hasBuiltInApiUrl() ? endpoint : customUrlInput.trim();
    if (!targetUrl) {
      setErrorMsg('Please connect your Google Apps Script Web App URL first.');
      setShowUrlConfig(true);
      return;
    }
    if (!hasBuiltInApiUrl() && !isValidAppsScriptUrl(targetUrl)) {
      setErrorMsg(
        'URL must start with https://script.google.com/macros/s/ (your deployed Google Apps Script Web App URL).'
      );
      return;
    }
    if (!pin.trim()) {
      setErrorMsg('Please enter your Owner PIN.');
      return;
    }

    setAuthLoading(true);
    const res = await adminLogin(targetUrl, pin.trim());
    setAuthLoading(false);

    if (res.ok && res.token && res.adminData) {
      if (!hasBuiltInApiUrl()) {
        saveCustomApiUrl(targetUrl);
        setEndpoint(targetUrl);
      }
      saveSessionToken(res.token);
      setToken(res.token);
      setPin('');
      const cloned = clonePayload(res.adminData);
      setSavedSnapshot(cloned);
      setDraft(clonePayload(cloned));
      syncPublicLiveCache(res.publicData);
      setSuccessMsg('Signed in! Edit any price or toggle Sold Out, then tap Save & Publish.');
    } else {
      setErrorMsg(res.error || 'Unable to sign in. Please check your PIN.');
    }
  }

  async function handleSave() {
    if (!draft || !token || !endpoint) return;
    setSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    const res = await adminSaveAll(endpoint, token, draft);
    setSaving(false);

    if (res.ok && res.adminData) {
      const fresh = clonePayload(res.adminData);
      setSavedSnapshot(fresh);
      setDraft(clonePayload(fresh));
      syncPublicLiveCache(res.publicData);
      setLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
      setSuccessMsg('Saved! Your website & Android app now show the updated menu and prices.');
    } else if (res.code === 'UNAUTHORIZED') {
      saveSessionToken('');
      setToken('');
      setErrorMsg(res.error || 'Session expired. Please sign in again.');
    } else {
      setErrorMsg(res.error || 'Save failed. Please try again.');
    }
  }

  async function handleRefresh() {
    if (!token || !endpoint) return;
    if (isDirty && !window.confirm('Discard your unsaved changes and reload latest data?')) {
      return;
    }
    setAuthLoading(true);
    setErrorMsg('');
    const res = await adminFetchData(endpoint, token);
    setAuthLoading(false);

    if (res.ok && res.adminData) {
      const fresh = clonePayload(res.adminData);
      setSavedSnapshot(fresh);
      setDraft(clonePayload(fresh));
      syncPublicLiveCache(res.publicData);
      setSuccessMsg('Reloaded latest menu from Google Sheets.');
    } else if (res.code === 'UNAUTHORIZED') {
      saveSessionToken('');
      setToken('');
      setErrorMsg(res.error || 'Session expired.');
    } else {
      setErrorMsg(res.error || 'Could not reload data.');
    }
  }

  async function handleLogout() {
    if (isDirty && !window.confirm('You have unsaved changes. Sign out anyway?')) {
      return;
    }
    if (token && endpoint) {
      await adminLogout(endpoint, token).catch(() => {});
    }
    saveSessionToken('');
    setToken('');
    setDraft(null);
    setSavedSnapshot(null);
    setSuccessMsg('');
    setErrorMsg('');
  }

  function handleDiscard() {
    if (!savedSnapshot) return;
    setDraft(clonePayload(savedSnapshot));
    setErrorMsg('');
    setSuccessMsg('Unsaved edits discarded.');
  }

  // ---- Dish helpers (used by both Menu & Signatures tabs) ----
  function updateDish(
    listKey: 'fullMenu' | 'signatureDishes',
    id: string,
    patch: Partial<AdminMenuItem>
  ) {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [listKey]: prev[listKey].map((item) =>
          item.id === id ? { ...item, ...patch } : item
        )
      };
    });
  }

  function addDish(listKey: 'fullMenu' | 'signatureDishes') {
    const newId = makeTempId(listKey === 'fullMenu' ? 'menu' : 'sig');
    const newItem: AdminMenuItem = {
      id: newId,
      name: '',
      description: '',
      category: categoryFilter === 'ALL' ? 'STARTERS' : categoryFilter,
      isVeg: true,
      priceInr: 0,
      includedInBuffet: true,
      badge: '',
      active: true
    };
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, [listKey]: [newItem, ...prev[listKey]] };
    });
    setSoldOutOnly(false);
    setSearchQuery('');
    setExpandedId(newId);
  }

  function deleteDish(listKey: 'fullMenu' | 'signatureDishes', item: AdminMenuItem) {
    const label = item.name.trim() || 'this dish';
    if (!window.confirm(`Remove "${label}" permanently? (Tip: use Sold Out to hide temporarily.)`)) {
      return;
    }
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [listKey]: prev[listKey].filter((d) => d.id !== item.id)
      };
    });
    if (expandedId === item.id) setExpandedId(null);
  }

  function syncSignaturePricesFromMenu() {
    if (!draft) return;
    const priceByName = new Map<string, number>();
    draft.fullMenu.forEach((m) => {
      const k = m.name.trim().toLowerCase();
      if (k) priceByName.set(k, m.priceInr);
    });

    let updatedCount = 0;
    const nextSigs = draft.signatureDishes.map((s) => {
      const matchPrice = priceByName.get(s.name.trim().toLowerCase());
      if (matchPrice !== undefined && matchPrice !== s.priceInr) {
        updatedCount += 1;
        return { ...s, priceInr: matchPrice };
      }
      return s;
    });

    if (updatedCount > 0) {
      setDraft({ ...draft, signatureDishes: nextSigs });
      setSuccessMsg(
        `Synced ${updatedCount} signature dish price${updatedCount === 1 ? '' : 's'} from Menu. Tap Save & Publish to apply.`
      );
    } else {
      setSuccessMsg('All matching Signature Dish prices already match the Menu.');
    }
  }

  // ---- Buffet helpers ----
  function updateBuffet(id: string, patch: Partial<BuffetPackage>) {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        buffetPackages: prev.buffetPackages.map((b) =>
          b.id === id ? { ...b, ...patch } : b
        )
      };
    });
  }

  // ---- Offer helpers ----
  function updateOffer(id: string, patch: Partial<AdminOfferItem>) {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        offers: prev.offers.map((o) => (o.id === id ? { ...o, ...patch } : o))
      };
    });
  }

  function addOffer() {
    const newOffer: AdminOfferItem = {
      id: makeTempId('offer'),
      badge: 'SPECIAL OFFER',
      title: '',
      description: '',
      validity: 'Valid daily',
      active: true
    };
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, offers: [newOffer, ...prev.offers] };
    });
  }

  function deleteOffer(offer: AdminOfferItem) {
    if (!window.confirm(`Delete offer "${offer.title || 'Untitled'}"?`)) return;
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, offers: prev.offers.filter((o) => o.id !== offer.id) };
    });
  }

  // ---- Info helper ----
  function updateInfoField(key: string, value: string) {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        restaurant: { ...prev.restaurant, [key]: value }
      };
    });
  }

  // Filtered dishes for current tab
  const visibleDishes = useMemo(() => {
    if (!draft) return [];
    const list = activeTab === 'signatures' ? draft.signatureDishes : draft.fullMenu;
    const q = searchQuery.trim().toLowerCase();
    return list.filter((item) => {
      if (soldOutOnly && item.active) return false;
      if (activeTab === 'menu' && categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.badge || '').toLowerCase().includes(q)
      );
    });
  }, [draft, activeTab, searchQuery, categoryFilter, soldOutOnly]);

  // =========================================================================
  // 1. LOGIN SCREEN
  // =========================================================================
  if (!token || !draft) {
    return (
      <div className="admin-shell">
        <div className="admin-login-wrap">
          <form className="admin-login-card" onSubmit={handleLoginSubmit}>
            <div className="admin-login-badge">
              <Flame size={14} />
              <span>Owner Menu Console</span>
            </div>
            <h1 className="admin-login-title display-font">
              Paradise — The Barbeque
            </h1>
            <p className="admin-login-sub">
              Update menu prices, mark dishes sold out, or edit offers live on your website and Android app.
            </p>

            {errorMsg && (
              <div className="admin-alert error" role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            {!hasBuiltInApiUrl() && (
              <div style={{ marginBottom: 14 }}>
                {showUrlConfig ? (
                  <div className="admin-field">
                    <label className="admin-label" htmlFor="script-url">
                      Google Apps Script Web App URL
                    </label>
                    <input
                      id="script-url"
                      type="url"
                      className="admin-input"
                      placeholder="https://script.google.com/macros/s/.../exec"
                      value={customUrlInput}
                      onChange={(e) => setCustomUrlInput(e.target.value)}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="admin-muted-link"
                    onClick={() => setShowUrlConfig(true)}
                  >
                    Change connected Google Apps Script URL
                  </button>
                )}
              </div>
            )}

            <div className="admin-field">
              <label className="admin-label" htmlFor="owner-pin">
                Owner PIN / Passcode
              </label>
              <div className="admin-pin-row">
                <input
                  id="owner-pin"
                  type={showPin ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="admin-input"
                  placeholder="Enter your secret PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  disabled={authLoading}
                />
                <button
                  type="button"
                  className="admin-pin-toggle"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                >
                  {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="admin-btn primary full"
              disabled={authLoading}
            >
              <Lock size={16} />
              <span>{authLoading ? 'Verifying...' : 'Unlock Menu Manager'}</span>
            </button>

            <div
              style={{
                marginTop: 18,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 12.5,
                color: 'var(--text-muted)'
              }}
            >
              <span>Secured by server-side PIN</span>
              <a href="/" style={{ color: 'var(--gold)', fontWeight: 600 }}>
                ← Back to Live Menu
              </a>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. AUTHENTICATED ADMIN DASHBOARD
  // =========================================================================
  const liveMenuCount = draft.fullMenu.filter((i) => i.active).length;
  const soldOutMenuCount = draft.fullMenu.length - liveMenuCount;

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="admin-brand">
            <div className="admin-brand-icon">
              <Flame size={20} />
            </div>
            <div>
              <div className="admin-brand-title">PARADISE OWNER CONSOLE</div>
              <div className="admin-brand-sub">
                {lastSavedAt ? `Last published at ${lastSavedAt}` : 'Connected to Live Google Sheet'}
              </div>
            </div>
          </div>

          <div className="admin-top-actions">
            <a href="/" className="admin-btn ghost small" target="_blank" rel="noreferrer">
              <ExternalLink size={14} />
              <span>Live Site</span>
            </a>
            <button
              type="button"
              className="admin-btn ghost small"
              onClick={handleRefresh}
              disabled={authLoading || saving}
              title="Reload latest data from Google Sheets"
            >
              <RefreshCw size={14} />
              <span>Reload</span>
            </button>
            <button
              type="button"
              className="admin-btn primary small"
              onClick={handleSave}
              disabled={!isDirty || saving}
            >
              <Save size={14} />
              <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
            </button>
            <button
              type="button"
              className="admin-btn ghost small"
              onClick={handleLogout}
              title="Lock & Sign Out"
            >
              <LogOut size={14} />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </header>

      <main className="admin-main">
        {errorMsg && (
          <div className="admin-alert error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="admin-alert success" role="status">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Section Tabs */}
        <nav className="admin-tabs" aria-label="Menu sections">
          <button
            type="button"
            className={`admin-tab ${activeTab === 'menu' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('menu');
              setExpandedId(null);
            }}
          >
            <Utensils size={15} />
            <span>Menu & Prices</span>
            <span className="admin-tab-count">{draft.fullMenu.length}</span>
          </button>
          <button
            type="button"
            className={`admin-tab ${activeTab === 'signatures' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('signatures');
              setExpandedId(null);
            }}
          >
            <Sparkles size={15} />
            <span>Signatures</span>
            <span className="admin-tab-count">{draft.signatureDishes.length}</span>
          </button>
          <button
            type="button"
            className={`admin-tab ${activeTab === 'buffets' ? 'active' : ''}`}
            onClick={() => setActiveTab('buffets')}
          >
            <Flame size={15} />
            <span>Buffets</span>
            <span className="admin-tab-count">{draft.buffetPackages.length}</span>
          </button>
          <button
            type="button"
            className={`admin-tab ${activeTab === 'offers' ? 'active' : ''}`}
            onClick={() => setActiveTab('offers')}
          >
            <Tag size={15} />
            <span>Offers</span>
            <span className="admin-tab-count">{draft.offers.length}</span>
          </button>
          <button
            type="button"
            className={`admin-tab ${activeTab === 'info' ? 'active' : ''}`}
            onClick={() => setActiveTab('info')}
          >
            <Clock size={15} />
            <span>Hours & Info</span>
          </button>
        </nav>

        {/* ---------------- MENU & SIGNATURES TABS ---------------- */}
        {(activeTab === 'menu' || activeTab === 'signatures') && (
          <>
            <div className="admin-toolbar">
              <div className="admin-search-box">
                <Search size={16} className="admin-search-icon" />
                <input
                  type="search"
                  className="admin-input"
                  placeholder={
                    activeTab === 'menu'
                      ? 'Search dish name to edit price...'
                      : 'Search signature dishes...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {activeTab === 'signatures' && (
                  <button
                    type="button"
                    className="admin-btn small"
                    onClick={syncSignaturePricesFromMenu}
                  >
                    <RefreshCw size={14} />
                    <span>Sync Prices from Menu</span>
                  </button>
                )}
                <button
                  type="button"
                  className={`admin-btn small ${soldOutOnly ? 'danger' : 'ghost'}`}
                  onClick={() => setSoldOutOnly((v) => !v)}
                >
                  <span>{soldOutOnly ? 'Showing Sold Out' : 'Sold Out Only'}</span>
                </button>
                <button
                  type="button"
                  className="admin-btn primary small"
                  onClick={() =>
                    addDish(activeTab === 'signatures' ? 'signatureDishes' : 'fullMenu')
                  }
                >
                  <Plus size={15} />
                  <span>Add Dish</span>
                </button>
              </div>
            </div>

            {activeTab === 'menu' && (
              <div className="admin-pills">
                <button
                  type="button"
                  className={`admin-pill ${categoryFilter === 'ALL' ? 'active' : ''}`}
                  onClick={() => setCategoryFilter('ALL')}
                >
                  All Categories
                </button>
                {CATEGORY_KEYS.map((catKey) => (
                  <button
                    key={catKey}
                    type="button"
                    className={`admin-pill ${categoryFilter === catKey ? 'active' : ''}`}
                    onClick={() => setCategoryFilter(catKey)}
                  >
                    {MENU_CATEGORY_LABELS[catKey]}
                  </button>
                ))}
              </div>
            )}

            <div className="admin-stats">
              <span>
                Showing <strong>{visibleDishes.length}</strong> dish
                {visibleDishes.length === 1 ? '' : 'es'}
                {activeTab === 'menu' &&
                  ` · ${liveMenuCount} Live, ${soldOutMenuCount} Sold Out`}
              </span>
              <span>Tip: Edit ₹ price or tap Live/Sold Out directly on any row</span>
            </div>

            <div className="admin-list">
              {visibleDishes.map((item) => {
                const listKey =
                  activeTab === 'signatures' ? 'signatureDishes' : 'fullMenu';
                const isExpanded = expandedId === item.id;

                return (
                  <div
                    key={item.id}
                    className={`admin-dish-card ${item.active ? '' : 'sold-out'} ${
                      isExpanded ? 'expanded' : ''
                    }`}
                  >
                    <div className="admin-dish-summary">
                      <div className="admin-dish-left">
                        <div className="admin-dish-title-row">
                          <span
                            className={`admin-veg-dot ${item.isVeg ? '' : 'nonveg'}`}
                            title={item.isVeg ? 'Veg' : 'Non-Veg'}
                          />
                          <span className="admin-dish-name">
                            {item.name.trim() || 'New Dish (tap arrow to name)'}
                          </span>
                        </div>
                        <div className="admin-dish-meta">
                          <span>{MENU_CATEGORY_LABELS[item.category] || item.category}</span>
                          {item.includedInBuffet && <span>· In Buffet</span>}
                          {item.badge && <span>· {item.badge}</span>}
                        </div>
                      </div>

                      <div className="admin-dish-controls">
                        <label className="admin-price-box" aria-label={`Price for ${item.name}`}>
                          <span className="admin-price-prefix">₹</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            step={5}
                            className="admin-price-input"
                            value={item.priceInr === 0 ? '' : item.priceInr}
                            placeholder="0"
                            onChange={(e) =>
                              updateDish(listKey, item.id, {
                                priceInr: Math.max(0, Math.round(Number(e.target.value) || 0))
                              })
                            }
                          />
                        </label>

                        <button
                          type="button"
                          className={`admin-status-btn ${item.active ? 'live' : 'soldout'}`}
                          onClick={() =>
                            updateDish(listKey, item.id, { active: !item.active })
                          }
                        >
                          {item.active ? 'Live' : 'Sold Out'}
                        </button>

                        <button
                          type="button"
                          className="admin-expand-btn"
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          aria-label={isExpanded ? 'Collapse details' : 'Edit dish details'}
                        >
                          {isExpanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="admin-dish-details">
                        <div className="admin-grid-2">
                          <div className="admin-field">
                            <label className="admin-label">Dish Name</label>
                            <input
                              type="text"
                              className="admin-input"
                              placeholder="e.g. Paneer Tikka Angara"
                              value={item.name}
                              onChange={(e) =>
                                updateDish(listKey, item.id, { name: e.target.value })
                              }
                            />
                          </div>

                          <div className="admin-field">
                            <label className="admin-label">Category</label>
                            <select
                              className="admin-select"
                              value={item.category}
                              onChange={(e) =>
                                updateDish(listKey, item.id, {
                                  category: e.target.value as MenuCategoryKey
                                })
                              }
                            >
                              {CATEGORY_KEYS.map((catKey) => (
                                <option key={catKey} value={catKey}>
                                  {MENU_CATEGORY_LABELS[catKey]}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="admin-field">
                          <label className="admin-label">Short Description</label>
                          <textarea
                            className="admin-textarea"
                            placeholder="Ingredients or taste highlight shown under the dish name"
                            value={item.description}
                            onChange={(e) =>
                              updateDish(listKey, item.id, { description: e.target.value })
                            }
                          />
                        </div>

                        <div className="admin-grid-2">
                          <div className="admin-field">
                            <label className="admin-label">Badge (Optional)</label>
                            <input
                              type="text"
                              className="admin-input"
                              placeholder="e.g. MOST LOVED, CHEF'S PICK"
                              value={item.badge || ''}
                              onChange={(e) =>
                                updateDish(listKey, item.id, { badge: e.target.value })
                              }
                            />
                          </div>

                          <div className="admin-field">
                            <label className="admin-label">Options</label>
                            <div className="admin-check-row" style={{ marginTop: 10 }}>
                              <label className="admin-check">
                                <input
                                  type="checkbox"
                                  checked={item.isVeg}
                                  onChange={(e) =>
                                    updateDish(listKey, item.id, { isVeg: e.target.checked })
                                  }
                                />
                                <span>Pure Veg</span>
                              </label>
                              <label className="admin-check">
                                <input
                                  type="checkbox"
                                  checked={item.includedInBuffet}
                                  onChange={(e) =>
                                    updateDish(listKey, item.id, {
                                      includedInBuffet: e.target.checked
                                    })
                                  }
                                />
                                <span>Included in Buffet</span>
                              </label>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="admin-btn danger small"
                            onClick={() => deleteDish(listKey, item)}
                          >
                            <Trash2 size={14} />
                            <span>Delete Dish</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {visibleDishes.length === 0 && (
                <div className="admin-card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  No dishes match your filter.
                </div>
              )}
            </div>
          </>
        )}

        {/* ---------------- BUFFETS TAB ---------------- */}
        {activeTab === 'buffets' && (
          <div>
            {draft.buffetPackages.map((b) => (
              <div key={b.id} className="admin-card">
                <div className="admin-grid-2">
                  <div className="admin-field">
                    <label className="admin-label">Buffet Title</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={b.title}
                      onChange={(e) => updateBuffet(b.id, { title: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Price Range (per person)</label>
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="e.g. ₹600–800"
                      value={b.priceRange}
                      onChange={(e) => updateBuffet(b.id, { priceRange: e.target.value })}
                    />
                  </div>
                </div>

                <div className="admin-grid-2">
                  <div className="admin-field">
                    <label className="admin-label">Tag</label>
                    <input
                      type="text"
                      className="admin-input"
                      value={b.tag}
                      onChange={(e) => updateBuffet(b.id, { tag: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Type</label>
                    <div className="admin-check-row" style={{ marginTop: 10 }}>
                      <label className="admin-check">
                        <input
                          type="checkbox"
                          checked={b.isVeg}
                          onChange={(e) => updateBuffet(b.id, { isVeg: e.target.checked })}
                        />
                        <span>Pure Veg Spread</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="admin-field" style={{ marginBottom: 0 }}>
                  <label className="admin-label">Highlights (one bullet per line)</label>
                  <textarea
                    className="admin-textarea"
                    style={{ minHeight: 115 }}
                    value={b.highlights.join('\n')}
                    onChange={(e) =>
                      updateBuffet(b.id, {
                        highlights: e.target.value.split('\n')
                      })
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ---------------- OFFERS TAB ---------------- */}
        {activeTab === 'offers' && (
          <div>
            <div className="admin-toolbar">
              <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                Toggle offers Live/Sold Out or add seasonal promotions.
              </span>
              <button type="button" className="admin-btn primary small" onClick={addOffer}>
                <Plus size={15} />
                <span>Add Offer</span>
              </button>
            </div>

            {draft.offers.map((offer) => (
              <div
                key={offer.id}
                className={`admin-card ${offer.active ? '' : 'sold-out'}`}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 12
                  }}
                >
                  <button
                    type="button"
                    className={`admin-status-btn ${offer.active ? 'live' : 'soldout'}`}
                    onClick={() => updateOffer(offer.id, { active: !offer.active })}
                  >
                    {offer.active ? 'Live' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    className="admin-btn danger small"
                    onClick={() => deleteOffer(offer)}
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>

                <div className="admin-grid-2">
                  <div className="admin-field">
                    <label className="admin-label">Offer Title</label>
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="e.g. Birthday & Group Celebrations"
                      value={offer.title}
                      onChange={(e) => updateOffer(offer.id, { title: e.target.value })}
                    />
                  </div>
                  <div className="admin-field">
                    <label className="admin-label">Badge</label>
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="e.g. HAPPY HOURS"
                      value={offer.badge}
                      onChange={(e) => updateOffer(offer.id, { badge: e.target.value })}
                    />
                  </div>
                </div>

                <div className="admin-field">
                  <label className="admin-label">Description</label>
                  <textarea
                    className="admin-textarea"
                    value={offer.description}
                    onChange={(e) => updateOffer(offer.id, { description: e.target.value })}
                  />
                </div>

                <div className="admin-field" style={{ marginBottom: 0 }}>
                  <label className="admin-label">Validity</label>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="e.g. Mon – Fri · 12 PM – 4 PM"
                    value={offer.validity}
                    onChange={(e) => updateOffer(offer.id, { validity: e.target.value })}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ---------------- HOURS & INFO TAB ---------------- */}
        {activeTab === 'info' && (
          <div className="admin-card">
            <div className="admin-grid-2">
              {INFO_FIELDS.map((f) => (
                <div
                  key={f.key}
                  className="admin-field"
                  style={f.multiline ? { gridColumn: '1 / -1' } : undefined}
                >
                  <label className="admin-label">{f.label}</label>
                  {f.multiline ? (
                    <textarea
                      className="admin-textarea"
                      placeholder={f.placeholder}
                      value={String(draft.restaurant[f.key] ?? '')}
                      onChange={(e) => updateInfoField(f.key, e.target.value)}
                    />
                  ) : (
                    <input
                      type="text"
                      className="admin-input"
                      placeholder={f.placeholder}
                      value={String(draft.restaurant[f.key] ?? '')}
                      onChange={(e) => updateInfoField(f.key, e.target.value)}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Sticky Bottom Save Bar whenever there are unsaved changes */}
      {isDirty && (
        <div className="admin-savebar">
          <div className="admin-savebar-inner">
            <span className="admin-savebar-text">
              You have unsaved menu / price changes
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="admin-btn ghost small"
                onClick={handleDiscard}
                disabled={saving}
              >
                <Undo2 size={14} />
                <span>Discard</span>
              </button>
              <button
                type="button"
                className="admin-btn success small"
                onClick={handleSave}
                disabled={saving}
              >
                <Save size={14} />
                <span>{saving ? 'Publishing...' : 'Save & Publish Live'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
