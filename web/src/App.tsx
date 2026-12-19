import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flame,
  MapPin,
  Minus,
  Phone,
  Plus,
  Share2,
  ShoppingBag,
  Star,
  Trash2,
  Utensils,
  X
} from 'lucide-react';
import {
  buildDirectionsUrl,
  buildMapEmbedUrl,
  buildWhatsAppUrl,
  fetchLiveRestaurantEntity,
  imagePath,
  loadInitialRestaurantEntity
} from './data';
import {
  MENU_CATEGORY_LABELS,
  type GalleryPhoto,
  type MenuCategoryKey,
  type SavedBooking
} from './types';

const SAVED_KEY = 'paradise_bbq_saved';
const BOOKINGS_KEY = 'paradise_bbq_bookings';

function loadSavedFlag(): boolean {
  try {
    return localStorage.getItem(SAVED_KEY) === 'true';
  } catch {
    return false;
  }
}

function loadBookings(): SavedBooking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_KEY);
    return raw ? (JSON.parse(raw) as SavedBooking[]) : [];
  } catch {
    return [];
  }
}

function formatBookingMessage(b: SavedBooking): string {
  return [
    "Hello Paradise - The Barbeque! I'd like to reserve a table:",
    '',
    `• Name: ${b.guestName}`,
    b.mobile ? `• Mobile: ${b.mobile}` : null,
    `• Date: ${b.date}`,
    `• Time: ${b.time}`,
    `• Guests: ${b.guests}`,
    `• Dining: ${b.buffetPreference}`,
    `• Occasion: ${b.occasion}`,
    b.notes ? `• Notes: ${b.notes}` : null,
    '',
    'Please confirm availability. Thank you!'
  ]
    .filter((line): line is string => line !== null)
    .join('\n');
}

export default function App() {
  const [entity, setEntity] = useState(loadInitialRestaurantEntity);

  useEffect(() => {
    let active = true;
    fetchLiveRestaurantEntity().then((live) => {
      if (active && live) {
        setEntity(live);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const {
    restaurant,
    weeklyHours,
    buffetPackages,
    signatureDishes,
    fullMenu,
    galleryPhotos,
    reviewHighlights,
    offers,
    bookingOptions
  } = entity;

  const [selectedCategory, setSelectedCategory] =
    useState<MenuCategoryKey>('FROM_THE_GRILL');
  const [vegOnly, setVegOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [orderType, setOrderType] = useState<'Delivery' | 'Takeaway / Pickup'>(
    'Delivery'
  );
  const [orderName, setOrderName] = useState('');
  const [orderAddress, setOrderAddress] = useState('');

  const [isSaved, setIsSaved] = useState<boolean>(loadSavedFlag);
  const [shareToast, setShareToast] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const clearAllLocalData = () => {
    setSavedBookings([]);
    setIsSaved(false);
    setCart({});
    try {
      localStorage.removeItem(BOOKINGS_KEY);
      localStorage.removeItem(SAVED_KEY);
    } catch {
      // ignore
    }
    setShareToast('Saved local bookings & preferences cleared from this device.');
    window.setTimeout(() => setShareToast(''), 2600);
  };

  const stepLightbox = (delta: number) => {
    if (!lightboxPhoto || galleryPhotos.length === 0) return;
    const idx = galleryPhotos.findIndex((p) => p.id === lightboxPhoto.id);
    const nextIdx = (idx + delta + galleryPhotos.length) % galleryPhotos.length;
    setLightboxPhoto(galleryPhotos[nextIdx]);
  };

  useEffect(() => {
    if (!lightboxPhoto && !cartOpen && !privacyOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (privacyOpen) setPrivacyOpen(false);
        else if (lightboxPhoto) setLightboxPhoto(null);
        else if (cartOpen) setCartOpen(false);
      } else if (lightboxPhoto && e.key === 'ArrowLeft') {
        stepLightbox(-1);
      } else if (lightboxPhoto && e.key === 'ArrowRight') {
        stepLightbox(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPhoto, cartOpen, privacyOpen, galleryPhotos]);

  // Reservation form state
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [guestName, setGuestName] = useState('');
  const [mobile, setMobile] = useState('');
  const [date, setDate] = useState(todayIso);
  const [time, setTime] = useState(bookingOptions.timeSlots[4] ?? '7:30 PM (Dinner)');
  const [guests, setGuests] = useState(bookingOptions.guestOptions[1] ?? '4 guests');
  const [buffetPref, setBuffetPref] = useState(
    bookingOptions.buffetPreferences[0] ?? 'Mixed (Veg & Non-Veg)'
  );
  const [occasion, setOccasion] = useState(
    bookingOptions.occasionOptions[0] ?? 'Just dinner'
  );
  const [notes, setNotes] = useState('');
  const [savedBookings, setSavedBookings] = useState<SavedBooking[]>(loadBookings);

  // JS getDay(): 0=Sun..6=Sat -> Java Calendar: 1=Sun..7=Sat
  const todayCalendarDay = new Date().getDay() + 1;

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fullMenu.filter((item) => {
      const matchCat = q.length > 0 || item.category === selectedCategory;
      const matchVeg = !vegOnly || item.isVeg;
      const matchSearch =
        q.length === 0 ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchCat && matchVeg && matchSearch;
    });
  }, [fullMenu, selectedCategory, vegOnly, searchQuery]);

  const allItemsById = useMemo(() => {
    const map = new Map<string, (typeof fullMenu)[number]>();
    signatureDishes.forEach((d) => map.set(d.id, d));
    fullMenu.forEach((d) => map.set(d.id, d));
    return map;
  }, [fullMenu, signatureDishes]);

  const cartEntries = useMemo(
    () =>
      Object.entries(cart)
        .filter(([, qty]) => qty > 0)
        .map(([id, qty]) => ({ item: allItemsById.get(id), qty }))
        .filter((e): e is { item: (typeof fullMenu)[number]; qty: number } =>
          Boolean(e.item)
        ),
    [cart, allItemsById]
  );

  const totalCartItems = cartEntries.reduce((sum, e) => sum + e.qty, 0);
  const cartSubtotal = cartEntries.reduce(
    (sum, e) => sum + e.item.priceInr * e.qty,
    0
  );

  const addToCart = (id: string) =>
    setCart((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));

  const decrementCart = (id: string) =>
    setCart((prev) => {
      const next = (prev[id] ?? 0) - 1;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });

  const toggleSave = () => {
    const next = !isSaved;
    setIsSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, String(next));
    } catch {
      // ignore storage quota issues
    }
  };

  const handleShare = async () => {
    const shareText = `${restaurant.name} (${restaurant.rating}★ · ${restaurant.reviewCount} Google reviews)\n${restaurant.serviceOptions}\n${restaurant.address}\nPhone: ${restaurant.phoneDisplay}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: restaurant.name,
          text: shareText,
          url: window.location.href
        });
        return;
      } catch {
        // user cancelled share
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setShareToast('Restaurant details copied to clipboard');
      setTimeout(() => setShareToast(''), 2600);
    } catch {
      setShareToast(restaurant.phoneDisplay);
      setTimeout(() => setShareToast(''), 2600);
    }
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    const booking: SavedBooking = {
      id: `${Date.now()}`,
      guestName: guestName.trim(),
      mobile: mobile.trim(),
      date,
      time,
      guests,
      occasion,
      buffetPreference: buffetPref,
      notes: notes.trim()
    };
    const nextBookings = [booking, ...savedBookings].slice(0, 10);
    setSavedBookings(nextBookings);
    try {
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(nextBookings));
    } catch {
      // ignore
    }
    window.open(
      buildWhatsAppUrl(formatBookingMessage(booking), restaurant.whatsappNumber),
      '_blank',
      'noopener,noreferrer'
    );
  };

  const deleteBooking = (id: string) => {
    const next = savedBookings.filter((b) => b.id !== id);
    setSavedBookings(next);
    try {
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleWhatsAppOrder = () => {
    const lines = [
      `Hello ${restaurant.name}! I'd like to place a *${orderType}* order:`,
      '',
      ...cartEntries.map(
        ({ item, qty }) => `• ${item.name} × ${qty} (₹${item.priceInr * qty})`
      ),
      '',
      `Estimated Subtotal: ₹${cartSubtotal}`,
      orderName.trim() ? `Name: ${orderName.trim()}` : null,
      orderAddress.trim() ? `Details: ${orderAddress.trim()}` : null
    ].filter((l): l is string => l !== null);
    window.open(
      buildWhatsAppUrl(lines.join('\n'), restaurant.whatsappNumber),
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <>
      {/* TOP NAV */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-mark">
            <span>{restaurant.shortBrandLeft}</span>
            <span className="brand-gold">· {restaurant.shortBrandRight}</span>
          </a>

          <nav className="nav-links" aria-label="Main navigation">
            <a href="#experience">Experience</a>
            <a href="#menu">Menu</a>
            <a href="#gallery">Gallery</a>
            <a href="#reviews">Reviews</a>
            <a href="#reserve">Reserve</a>
            <a href="#visit">Visit Us</a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className={`icon-btn ${isSaved ? 'active' : ''}`}
              onClick={toggleSave}
              title={isSaved ? 'Saved' : 'Save restaurant'}
              aria-label="Save restaurant"
            >
              <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={handleShare}
              title="Share restaurant"
              aria-label="Share restaurant"
            >
              <Share2 size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setCartOpen(true)}
              title="View order cart"
              aria-label="View order cart"
            >
              <ShoppingBag size={16} />
              {totalCartItems > 0 && (
                <span className="cart-badge">{totalCartItems}</span>
              )}
            </button>
            <a
              href={`tel:${restaurant.phoneRaw}`}
              className="btn btn-ember header-call-btn"
              aria-label={`Call ${restaurant.phoneDisplay}`}
              title={`Call ${restaurant.phoneDisplay}`}
            >
              <Phone size={15} />
              <span className="header-call-label">{restaurant.phoneDisplay}</span>
            </a>
          </div>
        </div>
      </header>

      {shareToast && (
        <div
          style={{
            position: 'fixed',
            top: 76,
            right: 20,
            zIndex: 70,
            background: '#2c1f15',
            border: '1px solid #ea7426',
            color: '#f6f0ea',
            padding: '10px 16px',
            borderRadius: 10,
            fontSize: 13
          }}
        >
          {shareToast}
        </div>
      )}

      {/* 1. HERO */}
      <section id="top" className="hero">
        <img
          src={imagePath('hero_grill')}
          alt="Skewers sizzling over glowing charcoal embers"
          className="hero-bg"
        />
        <div className="hero-scrim" />
        <div className="container">
          <div className="hero-content">
            <div className="rating-pill">
              <span className="rating-score">{restaurant.rating}</span>
              <span style={{ display: 'inline-flex', gap: 2, color: '#e5a93c' }}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} size={13} fill="#e5a93c" />
                ))}
              </span>
              <span>{restaurant.reviewCount} Google reviews</span>
            </div>

            <h1 className="display-font hero-title">
              KEBABS GRILLED LIVE,{' '}
              <span className="accent">RIGHT AT YOUR TABLE</span>
            </h1>

            <p className="hero-sub">{restaurant.tagline}</p>

            <div className="status-line">
              <span className="status-dot" />
              <span>
                Open daily · {restaurant.dailyHours} · Kitchen &amp; buffet all day
              </span>
            </div>

            <div className="hero-cta-row">
              <a href="#reserve" className="btn btn-ember">
                Reserve a Table
              </a>
              <a href="#menu" className="btn btn-outline">
                See the Menu
              </a>
              <a
                href={buildDirectionsUrl(restaurant.googleMapsUrl, restaurant.mapQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
              >
                Get Directions
              </a>
            </div>

            <div className="hero-meta">
              <div>
                <div className="hero-meta-label">Buffet</div>
                <div className="hero-meta-val">All you can eat</div>
              </div>
              <div>
                <div className="hero-meta-label">For Two</div>
                <div className="hero-meta-val">{restaurant.costForTwo}</div>
              </div>
              <div>
                <div className="hero-meta-label">Also Here</div>
                <div className="hero-meta-val">Happy-hour food · Fireplace</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE LIVE-GRILL EXPERIENCE */}
      <section id="experience" className="section section-alt">
        <div className="container two-col">
          <img
            src={imagePath('dining_interior')}
            alt="Paradise - The Barbeque dining room in Kankarbagh"
            className="experience-photo"
          />
          <div>
            <div className="section-bar" />
            <h2 className="display-font section-title">
              THE LIVE-GRILL EXPERIENCE
            </h2>
            <p className="section-sub">
              Every table gets its own grill. Skewers arrive half-cooked from the
              tandoor — you finish them over the coals exactly how you like them,
              while the buffet keeps the rest coming.
            </p>

            <div className="feature-item">
              <div className="feature-icon">
                <Flame size={20} />
              </div>
              <div>
                <strong>Grill it yourself</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
                  Paneer, chicken, fish and veg skewers on a live charcoal grill set
                  into your table — baste, turn and char them your way.
                </p>
              </div>
            </div>

            <div className="feature-item">
              <div className="feature-icon">
                <Utensils size={20} />
              </div>
              <div>
                <strong>Unlimited buffet</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
                  Starters, mains, biryani, Chinese, salads, breads and desserts —
                  separate veg and non-veg spreads, refilled through the evening.
                </p>
              </div>
            </div>

            <div className="feature-item" style={{ marginBottom: 0 }}>
              <div className="feature-icon">
                <Flame size={20} />
              </div>
              <div>
                <strong>Fireplace corner</strong>
                <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
                  A cosy fireplace seating area for family dinners, birthdays and
                  long, slow evenings in Kankarbagh.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ALL-YOU-CAN-EAT BUFFET */}
      <section id="buffet" className="section">
        <div className="container">
          <div className="section-bar" />
          <h2 className="display-font section-title">ALL-YOU-CAN-EAT BUFFET</h2>
          <p className="section-sub">
            One price, the whole spread — live-grill starters served at your table,
            then the buffet counters for mains and desserts.
          </p>

          <div className="two-col">
            {buffetPackages.map((pkg) => (
              <div key={pkg.id} className="card buffet-card">
                <span className={`pill ${pkg.isVeg ? 'pill-veg' : 'pill-nonveg'}`}>
                  {pkg.tag}
                </span>
                <h3
                  className="display-font"
                  style={{ fontSize: 24, margin: '12px 0 4px' }}
                >
                  {pkg.title}
                </h3>
                <div className="buffet-price">
                  {pkg.priceRange}
                  <span>per person, approx.</span>
                </div>
                <ul className="buffet-list">
                  {pkg.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
                <a href="#reserve" className="btn btn-outline-ember">
                  Reserve for {pkg.tag}
                </a>
              </div>
            ))}
          </div>

          <p style={{ marginTop: 18, color: 'var(--text-muted)', fontSize: 13 }}>
            Buffet pricing is indicative ({restaurant.costForTwo} for two). Kids'
            pricing, happy-hour offers and the day's exact spread — call{' '}
            <a href={`tel:${restaurant.phoneRaw}`} style={{ color: 'var(--ember)', textDecoration: 'underline' }}>
              {restaurant.phoneDisplay}
            </a>{' '}
            to confirm before you come.
          </p>
        </div>
      </section>

      {/* 4. SIGNATURES FROM THE GRILL */}
      <section id="signatures" className="section section-alt">
        <div className="container">
          <div className="section-bar" />
          <h2 className="display-font section-title">SIGNATURES FROM THE GRILL</h2>
          <p className="section-sub">
            The plates Kankarbagh keeps coming back for — all part of the buffet,
            and on the à la carte menu too.
          </p>

          <div className="three-col">
            {signatureDishes.map((dish) => {
              const qty = cart[dish.id] ?? 0;
              return (
                <article key={dish.id} className="card sig-card">
                  <img
                    src={imagePath(dish.imageKey)}
                    alt={dish.name}
                    className="sig-img"
                  />
                  <div className="sig-body">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        flexWrap: 'wrap',
                        marginBottom: 8
                      }}
                    >
                      <span className={`diet-box ${dish.isVeg ? '' : 'nonveg'}`}>
                        <span className="diet-dot" />
                      </span>
                      <strong className="display-font" style={{ fontSize: 18 }}>
                        {dish.name}
                      </strong>
                      {dish.badge && (
                        <span className="pill pill-gold">{dish.badge}</span>
                      )}
                    </div>
                    <p
                      style={{
                        margin: '0 0 14px',
                        color: 'var(--text-secondary)',
                        fontSize: 13.5,
                        flex: 1
                      }}
                    >
                      {dish.description}
                    </p>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      <strong style={{ color: 'var(--gold)', fontSize: 16 }}>
                        ₹{dish.priceInr}
                      </strong>
                      <button
                        type="button"
                        className="btn btn-ember"
                        style={{ padding: '7px 14px', fontSize: 12.5 }}
                        onClick={() => addToCart(dish.id)}
                      >
                        <Plus size={14} />
                        {qty > 0 ? `Added (${qty})` : 'Add to Order'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. THE FULL MENU & ONLINE ORDER */}
      <section id="menu" className="section">
        <div className="container">
          <div className="section-bar" />
          <h2 className="display-font section-title">THE FULL MENU</h2>
          <p className="section-sub">
            Grill, tandoor, North Indian, Chinese and biryani — most of this is
            included in the buffet; everything is also available à la carte for
            takeaway &amp; WhatsApp ordering.
          </p>

          <div className="menu-controls">
            <input
              type="search"
              className="search-input"
              placeholder="Search kebabs, biryani, paneer, noodles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="button"
              className={`tab-pill ${vegOnly ? 'active' : ''}`}
              style={
                vegOnly
                  ? { background: '#193d26', borderColor: '#4ade80', color: '#4ade80' }
                  : undefined
              }
              onClick={() => setVegOnly((v) => !v)}
            >
              Veg Only
            </button>
          </div>

          <div className="tabs-row">
            {(Object.keys(MENU_CATEGORY_LABELS) as MenuCategoryKey[]).map((key) => {
              const active = selectedCategory === key && !searchQuery.trim();
              return (
                <button
                  key={key}
                  type="button"
                  className={`tab-pill ${active ? 'active' : ''}`}
                  onClick={() => {
                    if (searchQuery) setSearchQuery('');
                    setSelectedCategory(key);
                  }}
                >
                  {MENU_CATEGORY_LABELS[key]}
                </button>
              );
            })}
          </div>

          <div className="menu-grid">
            {filteredMenu.map((item) => {
              const qty = cart[item.id] ?? 0;
              return (
                <div key={item.id} className="card menu-row">
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`diet-box ${item.isVeg ? '' : 'nonveg'}`}>
                        <span className="diet-dot" />
                      </span>
                      <strong style={{ fontSize: 15.5 }}>{item.name}</strong>
                      {item.includedInBuffet && (
                        <span className="pill pill-gold">In Buffet</span>
                      )}
                    </div>
                    <p style={{ margin: '5px 0 8px', fontSize: 13, color: 'var(--text-secondary)' }}>
                      {item.description}
                    </p>
                    <strong style={{ color: 'var(--gold)', fontSize: 14.5 }}>
                      ₹{item.priceInr}
                    </strong>
                  </div>

                  {qty === 0 ? (
                    <button
                      type="button"
                      className="btn btn-outline-ember"
                      style={{ padding: '7px 14px', fontSize: 12.5 }}
                      onClick={() => addToCart(item.id)}
                    >
                      <Plus size={14} /> Add
                    </button>
                  ) : (
                    <div className="qty-stepper">
                      <button
                        type="button"
                        onClick={() => decrementCart(item.id)}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <strong style={{ fontSize: 13 }}>{qty}</strong>
                      <button
                        type="button"
                        onClick={() => addToCart(item.id)}
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <p style={{ marginTop: 18, color: 'var(--text-muted)', fontSize: 13 }}>
            The buffet spread rotates daily, so a dish or two may differ on the day.
            For today's spread, à la carte prices or allergen questions, call{' '}
            <a href={`tel:${restaurant.phoneRaw}`} style={{ color: 'var(--ember)', textDecoration: 'underline' }}>
              {restaurant.phoneDisplay}
            </a>
            .
          </p>
        </div>
      </section>

      {/* 6. INSIDE PARADISE GALLERY */}
      <section id="gallery" className="section section-alt">
        <div className="container">
          <div className="section-bar" />
          <h2 className="display-font section-title">INSIDE PARADISE</h2>
          <p className="section-sub">
            The dining room, the buffet counters and the grill on Kankarbagh Colony
            More — tap any photo to view it larger.
          </p>

          <div className="four-col">
            {galleryPhotos.map((photo) => (
              <div
                key={photo.id}
                className="gallery-tile"
                role="button"
                tabIndex={0}
                onClick={() => setLightboxPhoto(photo)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setLightboxPhoto(photo);
                }}
              >
                <img src={imagePath(photo.imageKey)} alt={photo.caption} />
                <div className="gallery-caption">{photo.caption}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. WHAT PATNA SAYS (REVIEWS) */}
      <section id="reviews" className="section">
        <div className="container">
          <div className="section-bar" />
          <h2 className="display-font section-title">WHAT PATNA SAYS</h2>

          <div className="reviews-layout" style={{ marginTop: 22 }}>
            <div className="card score-card">
              <div className="score-big">{restaurant.rating}</div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 4,
                  margin: '10px 0 6px',
                  color: '#e5a93c'
                }}
              >
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} size={17} fill="#e5a93c" />
                ))}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
                {restaurant.reviewCount} reviews on Google
              </div>
              <a
                href={restaurant.googleReviewsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-ember"
              >
                Read them on Google <ExternalLink size={14} />
              </a>
              {(restaurant.zomatoUrl || restaurant.eazyDinerUrl) && (
                <div className="review-platform-links">
                  {restaurant.zomatoUrl && (
                    <a
                      href={restaurant.zomatoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-chip social-zomato"
                    >
                      Zomato <ExternalLink size={12} />
                    </a>
                  )}
                  {restaurant.eazyDinerUrl && (
                    <a
                      href={restaurant.eazyDinerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="social-chip social-eazydiner"
                    >
                      EazyDiner <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="two-col" style={{ gap: 14 }}>
              {reviewHighlights.map((r) => (
                <div key={r.title} className="card" style={{ padding: 18 }}>
                  <strong style={{ display: 'block', marginBottom: 6, fontSize: 15.5 }}>
                    {r.title}
                  </strong>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 13.5 }}>
                    {r.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. RESERVE A TABLE */}
      <section id="reserve" className="section section-alt">
        <div className="container">
          <div className="section-bar" />
          <h2 className="display-font section-title">RESERVE A TABLE</h2>
          <p className="section-sub">
            Tell us when, and we'll keep the grill warm. Weekends and birthday
            dinners fill up fast — booking a day ahead helps.
          </p>

          <div className="two-col">
            <div>
              <h3 className="display-font" style={{ marginTop: 0, fontSize: 22 }}>
                HOW BOOKING WORKS
              </h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14.5, maxWidth: 440 }}>
                Fill the form and it opens WhatsApp with your booking written out —
                just press send there, and the restaurant confirms on the same
                thread. Prefer to talk or book via Google?
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 280, margin: '20px 0' }}>
                <a href={`tel:${restaurant.phoneRaw}`} className="btn btn-ember">
                  <Phone size={15} /> Call {restaurant.phoneDisplay}
                </a>
                <a
                  href={buildWhatsAppUrl(
                    `Hi ${restaurant.name}, I'd like to enquire about a table reservation.`,
                    restaurant.whatsappNumber
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                >
                  WhatsApp the restaurant
                </a>
                <a
                  href={restaurant.googleReserveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline-gold"
                >
                  Reserve via Google <ExternalLink size={14} />
                </a>
                {restaurant.eazyDinerUrl && (
                  <a
                    href={restaurant.eazyDinerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                  >
                    Book on EazyDiner <ExternalLink size={14} />
                  </a>
                )}
                {restaurant.zomatoUrl && (
                  <a
                    href={restaurant.zomatoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                  >
                    View on Zomato <ExternalLink size={14} />
                  </a>
                )}
              </div>

              <div style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
                <div>Open daily {restaurant.dailyHours}</div>
                <div>{restaurant.shortAddress}</div>
              </div>

              {savedBookings.length > 0 && (
                <div style={{ marginTop: 26 }}>
                  <h4 className="display-font" style={{ margin: '0 0 10px', fontSize: 16 }}>
                    YOUR SAVED BOOKINGS
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {savedBookings.map((b) => (
                      <div key={b.id} className="card" style={{ padding: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong>
                            {b.guestName} · <span style={{ color: 'var(--gold)' }}>{b.guests}</span>
                          </strong>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            onClick={() => deleteBooking(b.id)}
                            aria-label="Delete booking"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <div style={{ color: 'var(--ember)', fontSize: 13, fontWeight: 600, marginTop: 3 }}>
                          {b.date} · {b.time}
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>
                          {b.buffetPreference} · {b.occasion}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <form className="card" style={{ padding: 24 }} onSubmit={handleBookingSubmit}>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="guestName">Your name</label>
                  <input
                    id="guestName"
                    required
                    placeholder="e.g. Priya Sharma"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="mobile">Mobile number</label>
                  <input
                    id="mobile"
                    type="tel"
                    placeholder="10-digit mobile"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="date">Date</label>
                  <input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="time">Time</label>
                  <select id="time" value={time} onChange={(e) => setTime(e.target.value)}>
                    {bookingOptions.timeSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="guests">Guests</label>
                  <select id="guests" value={guests} onChange={(e) => setGuests(e.target.value)}>
                    {bookingOptions.guestOptions.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="buffetPref">Dining preference</label>
                  <select
                    id="buffetPref"
                    value={buffetPref}
                    onChange={(e) => setBuffetPref(e.target.value)}
                  >
                    {bookingOptions.buffetPreferences.map((pref) => (
                      <option key={pref} value={pref}>
                        {pref}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field full">
                  <label htmlFor="occasion">Occasion (optional)</label>
                  <select
                    id="occasion"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                  >
                    {bookingOptions.occasionOptions.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field full">
                  <label htmlFor="notes">Anything we should know? (optional)</label>
                  <textarea
                    id="notes"
                    rows={3}
                    placeholder="Fireplace corner, high chair, cake, veg-only table..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-whatsapp"
                style={{ width: '100%', marginTop: 18, padding: '13px 18px', fontSize: 15 }}
              >
                Send booking on WhatsApp
              </button>
              <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, margin: '10px 0 0' }}>
                Opens WhatsApp with the details filled in — nothing is sent until you tap send there.
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* 9. VISIT US & OFFERS */}
      <section id="visit" className="section">
        <div className="container">
          <div className="section-bar" />
          <h2 className="display-font section-title">VISIT US</h2>
          <p className="section-sub">
            Fourth floor of Maheshwari Complex, right at Kankarbagh Colony More —
            look for the Paradise signboard above the building.
          </p>

          <div className="two-col">
            <div className="card" style={{ padding: 24 }}>
              <h3 className="display-font" style={{ margin: '0 0 16px', fontSize: 22 }}>
                {restaurant.name}
              </h3>

              <div className="hero-meta-label">Address</div>
              <p style={{ margin: '4px 0 16px', fontSize: 14.5 }}>{restaurant.address}</p>

              <div className="hero-meta-label">Phone</div>
              <p style={{ margin: '4px 0 16px' }}>
                <a
                  href={`tel:${restaurant.phoneRaw}`}
                  style={{ color: 'var(--ember)', fontWeight: 700, fontSize: 16 }}
                >
                  {restaurant.phoneDisplay}
                </a>
              </p>

              <div className="hero-meta-label">Good to Know</div>
              <p style={{ margin: '4px 0 18px', fontSize: 14 }}>
                {restaurant.serviceOptions} · {restaurant.costForTwo} for two
              </p>

              <div className="hero-meta-label" style={{ marginBottom: 6 }}>
                Hours
              </div>
              <div>
                {weeklyHours.map((d) => {
                  const isToday = d.dayOfWeek === todayCalendarDay;
                  return (
                    <div key={d.dayName} className={`hours-row ${isToday ? 'today' : ''}`}>
                      <span>{isToday ? `${d.dayName} · today` : d.dayName}</span>
                      <span>{d.hours}</span>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
                <a
                  href={buildDirectionsUrl(restaurant.googleMapsUrl, restaurant.mapQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ember"
                >
                  <MapPin size={15} /> Directions
                </a>
                <a href={`tel:${restaurant.phoneRaw}`} className="btn btn-outline-ember">
                  <Phone size={15} /> Call us
                </a>
                <a
                  href={restaurant.googleReviewsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                >
                  Google Reviews <ExternalLink size={14} />
                </a>
              </div>

              {(restaurant.instagramUrl ||
                restaurant.facebookUrl ||
                restaurant.zomatoUrl ||
                restaurant.eazyDinerUrl) && (
                <div style={{ marginTop: 18 }}>
                  <div className="hero-meta-label" style={{ marginBottom: 8 }}>
                    Follow &amp; Find Us Online
                  </div>
                  <div className="social-links-row">
                    {restaurant.instagramUrl && (
                      <a
                        href={restaurant.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip social-instagram"
                      >
                        Instagram <ExternalLink size={12} />
                      </a>
                    )}
                    {restaurant.facebookUrl && (
                      <a
                        href={restaurant.facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip social-facebook"
                      >
                        Facebook <ExternalLink size={12} />
                      </a>
                    )}
                    {restaurant.zomatoUrl && (
                      <a
                        href={restaurant.zomatoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip social-zomato"
                      >
                        Zomato <ExternalLink size={12} />
                      </a>
                    )}
                    {restaurant.eazyDinerUrl && (
                      <a
                        href={restaurant.eazyDinerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="social-chip social-eazydiner"
                      >
                        EazyDiner <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            <iframe
              title="Paradise - The Barbeque Location Map"
              className="map-frame"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              src={buildMapEmbedUrl(restaurant.googleCid, restaurant.mapQuery)}
            />
          </div>

          {/* Offers & Happy Hour */}
          <div style={{ marginTop: 52 }}>
            <div className="section-bar" />
            <h3 className="display-font section-title" style={{ fontSize: 30 }}>
              OFFERS &amp; HAPPY HOUR
            </h3>
            <div className="three-col" style={{ marginTop: 18 }}>
              {offers.map((offer) => (
                <div key={offer.id} className="card" style={{ padding: 20 }}>
                  <span className="pill pill-gold">{offer.badge}</span>
                  <h4 style={{ margin: '12px 0 6px', fontSize: 17 }}>{offer.title}</h4>
                  <p style={{ margin: '0 0 12px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    {offer.description}
                  </p>
                  <div style={{ fontSize: 12.5, color: 'var(--gold)', fontWeight: 600 }}>
                    {offer.validity}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <span>
              © {new Date().getFullYear()} {restaurant.name} · Kankarbagh, Patna
            </span>
            <div className="footer-social-links">
              {restaurant.instagramUrl && (
                <a href={restaurant.instagramUrl} target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
              )}
              {restaurant.facebookUrl && (
                <a href={restaurant.facebookUrl} target="_blank" rel="noopener noreferrer">
                  Facebook
                </a>
              )}
              {restaurant.zomatoUrl && (
                <a href={restaurant.zomatoUrl} target="_blank" rel="noopener noreferrer">
                  Zomato
                </a>
              )}
              {restaurant.eazyDinerUrl && (
                <a href={restaurant.eazyDinerUrl} target="_blank" rel="noopener noreferrer">
                  EazyDiner
                </a>
              )}
              <a
                href={buildDirectionsUrl(restaurant.googleMapsUrl, restaurant.mapQuery)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Maps
              </a>
            </div>
          </div>

          <div className="footer-legal">
            <p className="footer-disclaimer">
              <strong>Data Privacy &amp; Disclaimer (India — DPDP Act, 2023):</strong> Booking and
              order details entered here are stored only on your own device for convenience and
              sent directly via WhatsApp or Google only when you choose to proceed. We do not sell
              personal data or run third-party ad trackers. Menu items, buffet pricing, and offers
              are indicative and subject to availability and applicable GST/taxes.
            </p>
            <div className="footer-legal-links">
              <button
                type="button"
                className="footer-link-btn"
                onClick={() => setPrivacyOpen(true)}
              >
                Privacy Policy &amp; Grievance Notice (DPDP Act)
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                className="footer-link-btn"
                onClick={clearAllLocalData}
              >
                Clear My Saved Device Data
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* FLOATING CART BUTTON */}
      {totalCartItems > 0 && !cartOpen && (
        <button
          type="button"
          className="btn btn-ember floating-cart"
          style={{ padding: '13px 20px', fontSize: 14 }}
          onClick={() => setCartOpen(true)}
        >
          <ShoppingBag size={17} />
          <span>
            {totalCartItems} item{totalCartItems > 1 ? 's' : ''} · ₹{cartSubtotal} · View Cart
          </span>
        </button>
      )}

      {/* CART DRAWER */}
      {cartOpen && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="display-font" style={{ margin: 0, fontSize: 22 }}>
                YOUR ORDER
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
              >
                <X size={16} />
              </button>
            </div>

            {cartEntries.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                Your cart is empty. Add kebabs, biryani, or mains from the menu to
                order via WhatsApp.
              </p>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 8 }}>
                  {(['Delivery', 'Takeaway / Pickup'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={`tab-pill ${orderType === mode ? 'active' : ''}`}
                      onClick={() => setOrderType(mode)}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {cartEntries.map(({ item, qty }) => (
                    <div
                      key={item.id}
                      className="card"
                      style={{
                        padding: 12,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>
                          ₹{item.priceInr} × {qty} = ₹{item.priceInr * qty}
                        </div>
                      </div>
                      <div className="qty-stepper">
                        <button type="button" onClick={() => decrementCart(item.id)}>
                          <Minus size={13} />
                        </button>
                        <strong style={{ fontSize: 13 }}>{qty}</strong>
                        <button type="button" onClick={() => addToCart(item.id)}>
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    borderTop: '1px solid var(--border-warm)',
                    paddingTop: 12
                  }}
                >
                  <span style={{ color: 'var(--text-secondary)' }}>Estimated Subtotal</span>
                  <strong style={{ color: 'var(--gold)', fontSize: 20 }}>₹{cartSubtotal}</strong>
                </div>

                <div className="field">
                  <label htmlFor="orderName">Your name</label>
                  <input
                    id="orderName"
                    placeholder="e.g. Priya Sharma"
                    value={orderName}
                    onChange={(e) => setOrderName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="orderAddress">
                    {orderType === 'Delivery'
                      ? 'Delivery address (Kankarbagh / Patna)'
                      : 'Pickup time or spice notes'}
                  </label>
                  <input
                    id="orderAddress"
                    placeholder={
                      orderType === 'Delivery'
                        ? 'Flat / House no, landmark...'
                        : 'e.g. Pickup at 8:00 PM, medium spice'
                    }
                    value={orderAddress}
                    onChange={(e) => setOrderAddress(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-whatsapp"
                  style={{ width: '100%', padding: '12px 16px' }}
                  onClick={handleWhatsAppOrder}
                >
                  Send Order on WhatsApp
                </button>
                <a
                  href={`tel:${restaurant.phoneRaw}`}
                  className="btn btn-outline-ember"
                  style={{ width: '100%' }}
                >
                  <Phone size={15} /> Call {restaurant.phoneDisplay}
                </a>
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    fontSize: 12.5
                  }}
                  onClick={() => setCart({})}
                >
                  Clear Cart
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* GALLERY LIGHTBOX */}
      {lightboxPhoto && (
        <div className="modal-backdrop" onClick={() => setLightboxPhoto(null)}>
          <div
            style={{ maxWidth: 780, width: '100%', textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => stepLightbox(-1)}
                  aria-label="Previous photo"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => stepLightbox(1)}
                  aria-label="Next photo"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Close lightbox"
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={imagePath(lightboxPhoto.imageKey)}
              alt={lightboxPhoto.caption}
              style={{
                width: '100%',
                maxHeight: '72vh',
                objectFit: 'cover',
                borderRadius: 16,
                border: '1px solid var(--border-warm)'
              }}
            />
            <h3 className="display-font" style={{ margin: '14px 0 6px', fontSize: 22 }}>
              {lightboxPhoto.caption}
            </h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
              {lightboxPhoto.subtitle}
            </p>
          </div>
        </div>
      )}

      {/* INDIA DPDP PRIVACY & LEGAL DISCLAIMER MODAL */}
      {privacyOpen && (
        <div className="modal-backdrop" onClick={() => setPrivacyOpen(false)}>
          <div
            className="card privacy-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="privacy-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <h3 id="privacy-modal-title" className="display-font" style={{ margin: 0, fontSize: 20 }}>
                Privacy Policy &amp; Legal Notice (India)
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPrivacyOpen(false)}
                aria-label="Close privacy notice"
              >
                <X size={16} />
              </button>
            </div>

            <div className="privacy-body">
              <p>
                This notice is provided in accordance with India&apos;s{' '}
                <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> and the{' '}
                <strong>Information Technology Act, 2000</strong> for users of{' '}
                <strong>{restaurant.name}</strong> (Web &amp; Android App).
              </p>
              <h4>1. Information You Provide &amp; Purpose</h4>
              <p>
                Details you voluntarily enter in the Reservation or Order Cart forms (name, mobile
                number, party size, occasion, delivery/pickup notes) are used strictly to compose
                your WhatsApp message to the restaurant and to display your recent bookings locally
                on your device.
              </p>
              <h4>2. On-Device Storage &amp; Zero Tracking</h4>
              <p>
                Saved bookings, cart items, and bookmarks are stored solely in your own browser or
                app storage (<code>localStorage</code> / <code>SharedPreferences</code>). This app
                does not maintain a remote user database, does not run advertising trackers, and
                never sells or rents your personal information.
              </p>
              <h4>3. Third-Party Services</h4>
              <p>
                Choosing <em>Send on WhatsApp</em>, <em>Reserve via Google</em>, or{' '}
                <em>Directions</em> opens WhatsApp (Meta) or Google Maps/Reserve outside this app.
                Any information you send on those platforms is governed by their respective privacy
                policies.
              </p>
              <h4>4. Your Rights &amp; Grievance Contact</h4>
              <p>
                You may erase all locally stored data at any time using the button below or your
                browser settings. To request correction or deletion of any booking/order details
                shared with the restaurant via WhatsApp, contact the Manager / Grievance Officer:
              </p>
              <p>
                <strong>{restaurant.name}</strong>
                <br />
                {restaurant.address}
                <br />
                Phone / WhatsApp:{' '}
                <a href={`tel:${restaurant.phoneRaw}`} style={{ color: 'var(--ember)' }}>
                  {restaurant.phoneDisplay}
                </a>
              </p>
              <h4>5. Pricing &amp; Menu Disclaimer</h4>
              <p>
                Menu descriptions, buffet price ranges, and promotional offers are indicative and
                subject to availability, seasonal changes, and applicable GST/taxes at the
                restaurant.
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end', marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  clearAllLocalData();
                  setPrivacyOpen(false);
                }}
              >
                Clear Saved Device Data
              </button>
              <button
                type="button"
                className="btn btn-ember"
                onClick={() => setPrivacyOpen(false)}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
