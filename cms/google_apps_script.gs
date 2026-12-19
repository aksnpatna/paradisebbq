/**
 * Zero-cost Google Sheets CMS + PIN-Secured Admin API for Paradise - The Barbeque (Web + Android).
 *
 * First-time setup (3 minutes):
 * 1. Create a new Google Sheet under YOUR Google account (e.g. "Paradise BBQ — Live Menu & Prices").
 * 2. Click Extensions → Apps Script, paste this file, and click Save.
 * 3. Select `seedFromLiveSite` in the top toolbar and click Run (grant permissions once).
 *    Creates and formats 5 tabs: Menu, Signatures, Buffets, Offers, and Info.
 * 4. Run `protectTechnicalRanges` once to lock headers & technical columns to you only.
 * 5. Run `setAdminPin` (from the "Paradise CMS" menu in the sheet, or via Script Properties
 *    by calling `configureAdminPin_('YOUR_SECRET_PIN')` once) to enable the /admin web URL.
 * 6. Click Deploy → New deployment → Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 7. Copy the Web App URL (`https://script.google.com/macros/s/.../exec`) and set:
 *      - Web:     `VITE_DATA_URL` in Cloudflare / GitHub Actions Variables
 *      - Android: `REMOTE_DATA_URL` in gradle.properties (or -PREMOTE_DATA_URL=...)
 * 8. Share `https://paradisebbq.akstest.win/admin` + the Owner PIN with the restaurant owner!
 */

const SEED_JSON_URL = 'https://paradisebbq.akstest.win/restaurant_data.json';
const EXTRA_EDIT_ROWS = 25;

// Security constants (PIN hash & salt live ONLY in Script Properties — never in frontend or sheet)
const PROP_PIN_HASH = 'PARADISE_ADMIN_PIN_HASH';
const PROP_PIN_SALT = 'PARADISE_ADMIN_PIN_SALT';
const PROP_PIN_VERSION = 'PARADISE_ADMIN_PIN_VERSION';
const SESSION_TTL_SEC = 21600; // 6 hours (Apps Script CacheService maximum)
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_TTL_SEC = 900; // 15-minute cooldown after 5 failed PIN attempts

const CATEGORY_KEY_TO_LABEL = {
  FROM_THE_GRILL: 'From the Grill',
  STARTERS: 'Starters',
  MAINS_AND_BIRYANI: 'Mains & Biryani',
  CHINESE: 'Chinese',
  BREADS_AND_RICE: 'Breads & Rice',
  DESSERTS_AND_DRINKS: 'Desserts & Drinks'
};

const CATEGORY_LABEL_TO_KEY = {
  'from the grill': 'FROM_THE_GRILL',
  starters: 'STARTERS',
  'mains & biryani': 'MAINS_AND_BIRYANI',
  'mains and biryani': 'MAINS_AND_BIRYANI',
  chinese: 'CHINESE',
  'breads & rice': 'BREADS_AND_RICE',
  'breads and rice': 'BREADS_AND_RICE',
  'desserts & drinks': 'DESSERTS_AND_DRINKS',
  'desserts and drinks': 'DESSERTS_AND_DRINKS'
};

const CATEGORY_LABELS = Object.keys(CATEGORY_KEY_TO_LABEL).map(
  (k) => CATEGORY_KEY_TO_LABEL[k]
);

/**
 * Adds a custom "Paradise CMS" menu inside Google Sheets for quick admin actions.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Paradise CMS')
    .addItem('Set / Change Owner Admin PIN', 'setAdminPin')
    .addItem('Validate Sheet & Check Live Counts', 'validateSheetData')
    .addSeparator()
    .addItem('Lock Technical Columns (Owner-Proof)', 'protectTechnicalRanges')
    .addItem('Seed / Reset Tabs from Live Site', 'seedFromLiveSite')
    .addToUi();
}

/**
 * Interactive dialog inside Google Sheets to set or rotate the Owner PIN for /admin.
 * Stores only a salted SHA-256 hash in Script Properties (never stored in the sheet).
 */
function setAdminPin() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt(
    'Set Owner Admin PIN',
    'Enter a secret PIN or passcode for https://paradisebbq.akstest.win/admin (minimum 6 characters, e.g. 847291 or Bbq@2026):',
    ui.ButtonSet.OK_CANCEL
  );
  if (res.getSelectedButton() !== ui.Button.OK) return;

  const pin = String(res.getResponseText() || '').trim();
  if (pin.length < 6) {
    ui.alert('PIN too short', 'Please choose at least 6 characters for security.', ui.ButtonSet.OK);
    return;
  }

  configureAdminPin_(pin);
  ui.alert(
    'Admin PIN Saved',
    'Your Owner PIN has been securely hashed and saved in Script Properties. Existing /admin sessions have been reset.',
    ui.ButtonSet.OK
  );
}

/**
 * Programmatic helper to set/rotate the Admin PIN directly from the Apps Script editor if preferred.
 */
function configureAdminPin_(pin) {
  const cleanPin = String(pin || '').trim();
  if (cleanPin.length < 6) {
    throw new Error('Admin PIN must be at least 6 characters.');
  }
  const salt = Utilities.getUuid().replace(/-/g, '');
  const hash = hashPin_(cleanPin, salt);
  const props = PropertiesService.getScriptProperties();
  props.setProperty(PROP_PIN_SALT, salt);
  props.setProperty(PROP_PIN_HASH, hash);
  props.setProperty(PROP_PIN_VERSION, Utilities.getUuid().slice(0, 8));
  // Clear any lockout state
  CacheService.getScriptCache().remove('admin_fail_count');
}

/**
 * Populates Menu, Signatures, Buffets, Offers, and Info tabs from the live JSON
 * and applies dropdowns, checkboxes, ₹ currency formatting, and status highlights.
 */
function seedFromLiveSite() {
  const res = UrlFetchApp.fetch(SEED_JSON_URL, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) {
    throw new Error(
      'Could not fetch ' + SEED_JSON_URL + ' (HTTP ' + res.getResponseCode() + ')'
    );
  }
  const data = JSON.parse(res.getContentText());
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  writeDishesSheet_(getOrCreateSheet_(ss, 'Menu', 0), data.fullMenu || [], 'menu');
  writeDishesSheet_(getOrCreateSheet_(ss, 'Signatures', 1), data.signatureDishes || [], 'sig');
  writeBuffetsSheet_(getOrCreateSheet_(ss, 'Buffets', 2), data.buffetPackages || []);
  writeOffersSheet_(getOrCreateSheet_(ss, 'Offers', 3), data.offers || []);
  writeInfoSheet_(getOrCreateSheet_(ss, 'Info', 4), data.restaurant || {});

  // Clean up default empty Sheet1 if present
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }

  ss.setActiveSheet(ss.getSheetByName('Menu'));
}

/**
 * Locks header rows and technical columns so only the spreadsheet owner (developer)
 * can edit them in Google Sheets directly.
 */
function protectTechnicalRanges() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const me = Session.getEffectiveUser();

  const targets = [
    { sheetName: 'Menu', ranges: ['1:1', 'I:J'], label: 'Menu headers & technical IDs' },
    { sheetName: 'Signatures', ranges: ['1:1', 'I:J'], label: 'Signatures headers & technical IDs' },
    { sheetName: 'Buffets', ranges: ['1:1', 'F:F'], label: 'Buffets headers & technical IDs' },
    { sheetName: 'Offers', ranges: ['1:1', 'F:F'], label: 'Offers headers & technical IDs' },
    { sheetName: 'Info', ranges: ['1:1', 'A:A'], label: 'Info headers & keys' }
  ];

  targets.forEach((t) => {
    const sheet = ss.getSheetByName(t.sheetName);
    if (!sheet) return;

    sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach((p) => {
      if (String(p.getDescription() || '').indexOf('Paradise CMS:') === 0) {
        p.remove();
      }
    });

    t.ranges.forEach((a1) => {
      const protection = sheet
        .getRange(a1)
        .protect()
        .setDescription('Paradise CMS: ' + t.label + ' (' + a1 + ')');
      protection.addEditor(me);
      const otherEditors = protection
        .getEditors()
        .filter((u) => u.getEmail() !== me.getEmail());
      if (otherEditors.length > 0) {
        protection.removeEditors(otherEditors);
      }
      if (protection.canDomainEdit()) {
        protection.setDomainEdit(false);
      }
    });
  });

  try {
    SpreadsheetApp.getUi().alert(
      'Protected!',
      'Header rows and technical columns (ID, imageKey, Info keys) are now locked to you only.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  } catch (e) {
    // Running outside UI context (e.g. Apps Script editor)
  }
}

/**
 * Quick sanity-check dialog inside Google Sheets.
 */
function validateSheetData() {
  const payload = buildPayload_(SpreadsheetApp.getActiveSpreadsheet(), false);
  const zeroPriceItems = payload.fullMenu
    .filter((i) => !i.priceInr || i.priceInr <= 0)
    .map((i) => i.name);

  const props = PropertiesService.getScriptProperties();
  const pinConfigured = Boolean(props.getProperty(PROP_PIN_HASH));

  const lines = [
    'Live Menu Dishes: ' + payload.fullMenu.length,
    'Live Signature Dishes: ' + payload.signatureDishes.length,
    'Buffet Packages: ' + payload.buffetPackages.length,
    'Live Offers: ' + payload.offers.length,
    'Info Fields: ' + Object.keys(payload.restaurant).length,
    'Owner Admin PIN Configured: ' + (pinConfigured ? 'YES' : 'NO (run Set Owner Admin PIN)')
  ];
  if (zeroPriceItems.length > 0) {
    lines.push('\nWarning — Items with ₹0 price:\n- ' + zeroPriceItems.join('\n- '));
  }

  SpreadsheetApp.getUi().alert(
    'Paradise CMS — Live Preview',
    lines.join('\n'),
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

// ---------------------------------------------------------------------------
// Public GET endpoint (Web + Android live menu)
// ---------------------------------------------------------------------------

function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const payload = buildPayload_(ss, false);
  return jsonResponse_(payload);
}

// ---------------------------------------------------------------------------
// Secured POST endpoint (Owner /admin web dashboard)
// Accepts Content-Type: text/plain (simple CORS, no preflight needed) with JSON body:
//   { action: 'login', pin: '...' }
//   { action: 'getAdminData', token: '...' }
//   { action: 'saveAll', token: '...', data: { restaurant, buffetPackages, signatureDishes, fullMenu, offers } }
//   { action: 'logout', token: '...' }
// ---------------------------------------------------------------------------

function doPost(e) {
  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const req = JSON.parse(rawBody);
    const action = String(req.action || '').trim();

    if (action === 'login') {
      return handleLogin_(req.pin);
    }

    if (action === 'logout') {
      revokeSessionToken_(req.token);
      return jsonResponse_({ ok: true });
    }

    if (!verifySessionToken_(req.token)) {
      return jsonResponse_({
        ok: false,
        code: 'UNAUTHORIZED',
        error: 'Your session expired or is invalid. Please sign in again with your Owner PIN.'
      });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'getAdminData') {
      return jsonResponse_({
        ok: true,
        adminData: buildPayload_(ss, true),
        publicData: buildPayload_(ss, false),
        updatedAt: new Date().toISOString()
      });
    }

    if (action === 'saveAll') {
      return handleSaveAll_(ss, req.data);
    }

    return jsonResponse_({ ok: false, error: 'Unsupported action.' });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : 'Unexpected server error.'
    });
  }
}

function handleLogin_(pinInput) {
  const props = PropertiesService.getScriptProperties();
  const expectedHash = props.getProperty(PROP_PIN_HASH);
  const salt = props.getProperty(PROP_PIN_SALT);

  if (!expectedHash || !salt) {
    return jsonResponse_({
      ok: false,
      code: 'PIN_NOT_SET',
      error: 'Owner PIN is not configured yet. Open the Google Sheet → Paradise CMS → Set Owner Admin PIN.'
    });
  }

  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('admin_fail_count') || '0');
  if (fails >= MAX_FAILED_ATTEMPTS) {
    return jsonResponse_({
      ok: false,
      code: 'LOCKED',
      error: 'Too many incorrect PIN attempts. Please wait 15 minutes and try again.'
    });
  }

  const cleanPin = String(pinInput || '').trim();
  const actualHash = hashPin_(cleanPin, salt);

  if (!constantTimeEquals_(actualHash, expectedHash)) {
    const nextFails = fails + 1;
    cache.put('admin_fail_count', String(nextFails), LOCKOUT_TTL_SEC);
    const remaining = Math.max(MAX_FAILED_ATTEMPTS - nextFails, 0);
    return jsonResponse_({
      ok: false,
      code: 'INVALID_PIN',
      error:
        remaining > 0
          ? 'Incorrect PIN. ' + remaining + ' attempt' + (remaining === 1 ? '' : 's') + ' left before 15-minute lock.'
          : 'Too many incorrect PIN attempts. Locked for 15 minutes.'
    });
  }

  // Valid PIN — reset failure counter & mint a random 6-hour session token bound to PIN version
  cache.remove('admin_fail_count');
  const pinVersion = props.getProperty(PROP_PIN_VERSION) || 'v1';
  const token =
    Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  cache.put('admin_session_' + pinVersion + '_' + token, '1', SESSION_TTL_SEC);

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return jsonResponse_({
    ok: true,
    token: token,
    expiresInSec: SESSION_TTL_SEC,
    adminData: buildPayload_(ss, true),
    publicData: buildPayload_(ss, false),
    updatedAt: new Date().toISOString()
  });
}

function handleSaveAll_(ss, incoming) {
  if (!incoming || typeof incoming !== 'object') {
    return jsonResponse_({ ok: false, error: 'Missing menu payload to save.' });
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return jsonResponse_({
      ok: false,
      error: 'Another update is currently saving. Please try again in a few seconds.'
    });
  }

  try {
    if (Array.isArray(incoming.fullMenu)) {
      writeDishesSheet_(getOrCreateSheet_(ss, 'Menu', 0), incoming.fullMenu, 'menu');
    }
    if (Array.isArray(incoming.signatureDishes)) {
      writeDishesSheet_(getOrCreateSheet_(ss, 'Signatures', 1), incoming.signatureDishes, 'sig');
    }
    if (Array.isArray(incoming.buffetPackages)) {
      writeBuffetsSheet_(getOrCreateSheet_(ss, 'Buffets', 2), incoming.buffetPackages);
    }
    if (Array.isArray(incoming.offers)) {
      writeOffersSheet_(getOrCreateSheet_(ss, 'Offers', 3), incoming.offers);
    }
    if (incoming.restaurant && typeof incoming.restaurant === 'object') {
      // Merge with existing Info keys so technical fields aren't lost if omitted
      const existingInfo = readKeyValueSheet_(ss.getSheetByName('Info'));
      const mergedInfo = Object.assign({}, existingInfo, incoming.restaurant);
      writeInfoSheet_(getOrCreateSheet_(ss, 'Info', 4), mergedInfo);
    }

    SpreadsheetApp.flush();

    return jsonResponse_({
      ok: true,
      adminData: buildPayload_(ss, true),
      publicData: buildPayload_(ss, false),
      updatedAt: new Date().toISOString()
    });
  } finally {
    lock.releaseLock();
  }
}

function verifySessionToken_(token) {
  const clean = String(token || '').trim();
  if (clean.length < 32) return false;
  const pinVersion = PropertiesService.getScriptProperties().getProperty(PROP_PIN_VERSION) || 'v1';
  const key = 'admin_session_' + pinVersion + '_' + clean;
  const cache = CacheService.getScriptCache();
  const valid = cache.get(key) === '1';
  if (valid) {
    // Sliding refresh within the 6-hour window
    cache.put(key, '1', SESSION_TTL_SEC);
  }
  return valid;
}

function revokeSessionToken_(token) {
  const clean = String(token || '').trim();
  if (!clean) return;
  const pinVersion = PropertiesService.getScriptProperties().getProperty(PROP_PIN_VERSION) || 'v1';
  CacheService.getScriptCache().remove('admin_session_' + pinVersion + '_' + clean);
}

function hashPin_(pin, salt) {
  const rawBytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ':' + pin,
    Utilities.Charset.UTF_8
  );
  return rawBytes
    .map((b) => ('0' + ((b + 256) % 256).toString(16)).slice(-2))
    .join('');
}

function constantTimeEquals_(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function buildPayload_(ss, includeInactive) {
  return {
    restaurant: readKeyValueSheet_(ss.getSheetByName('Info')),
    buffetPackages: readBuffets_(ss.getSheetByName('Buffets')),
    signatureDishes: readDishes_(ss.getSheetByName('Signatures'), 'sig', includeInactive),
    fullMenu: readDishes_(ss.getSheetByName('Menu'), 'menu', includeInactive),
    offers: readOffers_(ss.getSheetByName('Offers'), includeInactive)
  };
}

// ---------------------------------------------------------------------------
// Sheet writers & formatting helpers
// ---------------------------------------------------------------------------

function clearSheetKeepingProtections_(sheet) {
  sheet.clearContents();
  const maxRows = Math.max(sheet.getMaxRows(), 1);
  const maxCols = Math.max(sheet.getMaxColumns(), 1);
  sheet.getRange(1, 1, maxRows, maxCols).clearDataValidations();
  sheet.clearConditionalFormatRules();
}

function writeDishesSheet_(sheet, items, prefix) {
  clearSheetKeepingProtections_(sheet);

  const usedIds = {};
  const rows = [
    [
      'status',
      'name',
      'priceInr',
      'category',
      'isVeg',
      'includedInBuffet',
      'badge',
      'description',
      'id',
      'imageKey'
    ]
  ];

  items.forEach((item, idx) => {
    const name = String(item.name || '').trim();
    if (!name) return;
    const isActive = item.active === undefined ? true : Boolean(item.active);
    const categoryKey = normalizeCategory_(item.category);
    rows.push([
      isActive ? 'Live' : 'Sold Out',
      name,
      parsePrice_(item.priceInr),
      CATEGORY_KEY_TO_LABEL[categoryKey] || 'Starters',
      Boolean(item.isVeg),
      Boolean(item.includedInBuffet),
      String(item.badge || '').trim(),
      String(item.description || '').trim(),
      uniqueId_(item.id, name, prefix, usedIds, idx + 2),
      String(item.imageKey || '').trim()
    ]);
  });

  sheet.getRange(1, 1, rows.length, 10).setValues(rows);
  styleHeader_(sheet, 10);

  const totalRows = Math.max(rows.length - 1, 1) + EXTRA_EDIT_ROWS;
  applyStatusDropdownAndFormatting_(sheet, totalRows, 10);
  sheet.getRange(2, 3, totalRows, 1).setNumberFormat('₹#,##0');

  const catRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(CATEGORY_LABELS, true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange(2, 4, totalRows, 1).setDataValidation(catRule);

  sheet.getRange(2, 5, totalRows, 2).insertCheckboxes();
  sheet.getRange(2, 8, totalRows, 1).setWrap(true);
  setColumnWidths_(sheet, [105, 220, 95, 155, 70, 125, 130, 320, 160, 130]);
}

function writeBuffetsSheet_(sheet, buffets) {
  clearSheetKeepingProtections_(sheet);

  const usedIds = {};
  const rows = [
    ['title', 'priceRange', 'tag', 'isVeg', 'highlights (one per line)', 'id']
  ];

  buffets.forEach((b, idx) => {
    const title = String(b.title || '').trim();
    if (!title) return;
    const highlights = Array.isArray(b.highlights)
      ? b.highlights.map((h) => String(h || '').trim()).filter(Boolean).join('\n')
      : String(b.highlights || '').trim();
    rows.push([
      title,
      String(b.priceRange || '').trim(),
      String(b.tag || '').trim(),
      Boolean(b.isVeg),
      highlights,
      uniqueId_(b.id, title, 'buffet', usedIds, idx + 2)
    ]);
  });

  sheet.getRange(1, 1, rows.length, 6).setValues(rows);
  styleHeader_(sheet, 6);
  const checkboxRows = Math.max(rows.length - 1, 1) + 5;
  sheet.getRange(2, 4, checkboxRows, 1).insertCheckboxes();
  sheet.getRange(2, 5, checkboxRows, 1).setWrap(true);
  setColumnWidths_(sheet, [210, 140, 130, 80, 380, 140]);
}

function writeOffersSheet_(sheet, offers) {
  clearSheetKeepingProtections_(sheet);

  const usedIds = {};
  const rows = [['status', 'title', 'badge', 'description', 'validity', 'id']];

  offers.forEach((o, idx) => {
    const title = String(o.title || '').trim();
    if (!title) return;
    const isActive = o.active === undefined ? true : Boolean(o.active);
    rows.push([
      isActive ? 'Live' : 'Sold Out',
      title,
      String(o.badge || '').trim(),
      String(o.description || '').trim(),
      String(o.validity || '').trim(),
      uniqueId_(o.id, title, 'offer', usedIds, idx + 2)
    ]);
  });

  sheet.getRange(1, 1, rows.length, 6).setValues(rows);
  styleHeader_(sheet, 6);
  const totalRows = Math.max(rows.length - 1, 1) + 10;
  applyStatusDropdownAndFormatting_(sheet, totalRows, 6);
  sheet.getRange(2, 4, totalRows, 1).setWrap(true);
  setColumnWidths_(sheet, [105, 220, 140, 340, 170, 140]);
}

function writeInfoSheet_(sheet, restaurantObj) {
  sheet.clearContents();
  const rows = [['key', 'value']];
  Object.keys(restaurantObj || {}).forEach((k) => {
    const key = String(k || '').trim();
    if (!key) return;
    rows.push([key, String(restaurantObj[k] == null ? '' : restaurantObj[k]).trim()]);
  });
  sheet.getRange(1, 1, rows.length, 2).setValues(rows);
  styleHeader_(sheet, 2);
  sheet.getRange(2, 2, Math.max(rows.length - 1, 1), 1).setWrap(true);
  setColumnWidths_(sheet, [180, 460]);
}

function styleHeader_(sheet, colCount) {
  sheet.setFrozenRows(1);
  sheet
    .getRange(1, 1, 1, colCount)
    .setBackground('#1F1612')
    .setFontColor('#FFF5E6')
    .setFontWeight('bold')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 32);
}

function applyStatusDropdownAndFormatting_(sheet, dataRowCount, totalCols) {
  const statusRange = sheet.getRange(2, 1, dataRowCount, 1);
  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['Live', 'Sold Out'], true)
    .setAllowInvalid(false)
    .build();
  statusRange.setDataValidation(statusRule);

  const fullRange = sheet.getRange(2, 1, dataRowCount, totalCols);
  const liveRule = SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo('Live')
    .setBackground('#E6F4EA')
    .setFontColor('#137333')
    .setBold(true)
    .setRanges([statusRange])
    .build();

  const soldOutBadgeRule = SpreadsheetApp.newConditionalFormatRule()
    .whenTextEqualTo('Sold Out')
    .setBackground('#FCE8E6')
    .setFontColor('#C5221F')
    .setBold(true)
    .setRanges([statusRange])
    .build();

  const soldOutRowRule = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=$A2="Sold Out"')
    .setFontColor('#8A8A8A')
    .setRanges([fullRange])
    .build();

  sheet.setConditionalFormatRules([liveRule, soldOutBadgeRule, soldOutRowRule]);
}

function setColumnWidths_(sheet, widths) {
  widths.forEach((w, idx) => {
    sheet.setColumnWidth(idx + 1, w);
  });
}

function getOrCreateSheet_(ss, name, index) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    const safeIdx = Math.min(index, ss.getSheets().length);
    sheet = ss.insertSheet(name, safeIdx);
  } else {
    ss.setActiveSheet(sheet);
    const safePos = Math.min(index + 1, ss.getSheets().length);
    ss.moveActiveSheet(safePos);
  }
  return sheet;
}

// ---------------------------------------------------------------------------
// Parsing helpers (defensive for mobile & spreadsheet edits)
// ---------------------------------------------------------------------------

function isActiveStatus_(val) {
  if (val === false) return false;
  if (val === true) return true;
  const s = String(val == null ? '' : val).trim().toUpperCase();
  if (!s) return true;
  if (
    s === 'SOLD OUT' ||
    s === 'SOLDOUT' ||
    s === 'HIDDEN' ||
    s === 'FALSE' ||
    s === 'NO' ||
    s === '0'
  ) {
    return false;
  }
  return true;
}

function toBool_(val, fallback) {
  if (val === true || val === false) return val;
  const s = String(val == null ? '' : val).trim().toUpperCase();
  if (s === 'TRUE' || s === 'YES' || s === '1') return true;
  if (s === 'FALSE' || s === 'NO' || s === '0') return false;
  return fallback;
}

function parsePrice_(val) {
  if (typeof val === 'number' && !isNaN(val)) return Math.round(val);
  const cleaned = String(val == null ? '' : val).replace(/[^\d.]/g, '');
  const n = Number(cleaned);
  return isNaN(n) ? 0 : Math.round(n);
}

function normalizeCategory_(val) {
  const raw = String(val == null ? '' : val).trim();
  if (!raw) return 'STARTERS';
  const upper = raw.toUpperCase();
  if (CATEGORY_KEY_TO_LABEL[upper]) return upper;
  const mapped = CATEGORY_LABEL_TO_KEY[raw.toLowerCase()];
  return mapped || 'STARTERS';
}

function slugify_(text, prefix) {
  const slug = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return (prefix || 'item') + '_' + (slug || 'untitled');
}

function uniqueId_(candidate, nameText, prefix, usedIds, rowNum) {
  let base = String(candidate || '').trim() || slugify_(nameText, prefix);
  let id = base;
  if (usedIds[id]) {
    id = base + '_' + rowNum;
  }
  usedIds[id] = true;
  return id;
}

function readKeyValueSheet_(sheet) {
  const out = {};
  if (!sheet) return out;
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    const key = String(rows[i][0] || '').trim();
    if (!key) continue;
    out[key] = String(rows[i][1] == null ? '' : rows[i][1]).trim();
  }
  return out;
}

function readBuffets_(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  const list = [];
  const usedIds = {};
  for (let i = 1; i < rows.length; i++) {
    const title = String(rows[i][0] || '').trim();
    if (!title) continue;
    list.push({
      id: uniqueId_(rows[i][5], title, 'buffet', usedIds, i + 1),
      tag: String(rows[i][2] || '').trim(),
      title: title,
      priceRange: String(rows[i][1] || '').trim(),
      isVeg: toBool_(rows[i][3], true),
      highlights: String(rows[i][4] || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
    });
  }
  return list;
}

function readDishes_(sheet, idPrefix, includeInactive) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  const list = [];
  const usedIds = {};
  for (let i = 1; i < rows.length; i++) {
    const name = String(rows[i][1] || '').trim();
    if (!name) continue;
    const active = isActiveStatus_(rows[i][0]);
    if (!includeInactive && !active) continue;

    const item = {
      id: uniqueId_(rows[i][8], name, idPrefix, usedIds, i + 1),
      name: name,
      description: String(rows[i][7] || '').trim(),
      category: normalizeCategory_(rows[i][3]),
      isVeg: toBool_(rows[i][4], true),
      priceInr: parsePrice_(rows[i][2]),
      includedInBuffet: toBool_(rows[i][5], true)
    };
    if (includeInactive) {
      item.active = active;
    }
    const badge = String(rows[i][6] || '').trim();
    const imageKey = String(rows[i][9] || '').trim();
    if (badge) item.badge = badge;
    if (imageKey) item.imageKey = imageKey;
    list.push(item);
  }
  return list;
}

function readOffers_(sheet, includeInactive) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  const list = [];
  const usedIds = {};
  for (let i = 1; i < rows.length; i++) {
    const title = String(rows[i][1] || '').trim();
    if (!title) continue;
    const active = isActiveStatus_(rows[i][0]);
    if (!includeInactive && !active) continue;
    const offer = {
      id: uniqueId_(rows[i][5], title, 'offer', usedIds, i + 1),
      badge: String(rows[i][2] || '').trim(),
      title: title,
      description: String(rows[i][3] || '').trim(),
      validity: String(rows[i][4] || '').trim()
    };
    if (includeInactive) {
      offer.active = active;
    }
    list.push(offer);
  }
  return list;
}
