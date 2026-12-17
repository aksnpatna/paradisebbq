/**
 * Zero-cost Google Sheets CMS for Paradise - The Barbeque.
 *
 * Setup (2 minutes):
 * 1. Create a new Google Sheet → Extensions → Apps Script.
 * 2. Paste this file and click Save.
 * 3. Run `seedFromLiveSite()` once (grant permissions) to auto-create and
 *    populate the Info, Buffets, Menu, and Offers tabs from bbq.akstest.win.
 * 4. Click Deploy → New deployment → Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Copy the Web App URL and set it as `VITE_DATA_URL` in Cloudflare Pages
 *    (Environment variables) so edits in Google Sheets go live automatically!
 */

const SEED_JSON_URL = 'https://paradisebbq.akstest.win/restaurant_data.json';

function seedFromLiveSite() {
  const res = UrlFetchApp.fetch(SEED_JSON_URL, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) {
    throw new Error('Could not fetch ' + SEED_JSON_URL + ' (HTTP ' + res.getResponseCode() + ')');
  }
  const data = JSON.parse(res.getContentText());
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Info tab (key | value)
  const infoSheet = getOrCreateSheet_(ss, 'Info');
  infoSheet.clear();
  const infoRows = [['key', 'value']];
  Object.keys(data.restaurant).forEach((k) => {
    infoRows.push([k, String(data.restaurant[k])]);
  });
  infoSheet.getRange(1, 1, infoRows.length, 2).setValues(infoRows);

  // 2. Buffets tab
  const buffetSheet = getOrCreateSheet_(ss, 'Buffets');
  buffetSheet.clear();
  const buffetRows = [['id', 'tag', 'title', 'priceRange', 'isVeg', 'highlights (one per line)']];
  (data.buffetPackages || []).forEach((b) => {
    buffetRows.push([
      b.id,
      b.tag,
      b.title,
      b.priceRange,
      b.isVeg ? 'TRUE' : 'FALSE',
      (b.highlights || []).join('\n')
    ]);
  });
  buffetSheet.getRange(1, 1, buffetRows.length, 6).setValues(buffetRows);

  // 3. Menu tab
  const menuSheet = getOrCreateSheet_(ss, 'Menu');
  menuSheet.clear();
  const menuRows = [
    ['id', 'name', 'description', 'category', 'isVeg', 'priceInr', 'includedInBuffet', 'badge', 'imageKey', 'active']
  ];
  (data.fullMenu || []).forEach((item) => {
    menuRows.push([
      item.id,
      item.name,
      item.description,
      item.category,
      item.isVeg ? 'TRUE' : 'FALSE',
      item.priceInr,
      item.includedInBuffet ? 'TRUE' : 'FALSE',
      item.badge || '',
      item.imageKey || '',
      'TRUE'
    ]);
  });
  menuSheet.getRange(1, 1, menuRows.length, 10).setValues(menuRows);

  // 4. Offers tab
  const offerSheet = getOrCreateSheet_(ss, 'Offers');
  offerSheet.clear();
  const offerRows = [['id', 'badge', 'title', 'description', 'validity', 'active']];
  (data.offers || []).forEach((o) => {
    offerRows.push([o.id, o.badge, o.title, o.description, o.validity, 'TRUE']);
  });
  offerSheet.getRange(1, 1, offerRows.length, 6).setValues(offerRows);

  // Clean up default empty Sheet1 if present
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }
}

function doGet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const payload = {
    restaurant: readKeyValueSheet_(ss.getSheetByName('Info')),
    buffetPackages: readBuffets_(ss.getSheetByName('Buffets')),
    fullMenu: readMenu_(ss.getSheetByName('Menu')),
    offers: readOffers_(ss.getSheetByName('Offers'))
  };

  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getOrCreateSheet_(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function toBool_(val, fallback) {
  if (val === true || val === false) return val;
  const s = String(val || '').trim().toUpperCase();
  if (s === 'TRUE' || s === 'YES' || s === '1') return true;
  if (s === 'FALSE' || s === 'NO' || s === '0') return false;
  return fallback;
}

function readKeyValueSheet_(sheet) {
  const out = {};
  if (!sheet) return out;
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    const key = String(rows[i][0] || '').trim();
    if (!key) continue;
    out[key] = String(rows[i][1] ?? '').trim();
  }
  return out;
}

function readBuffets_(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const id = String(rows[i][0] || '').trim();
    if (!id) continue;
    list.push({
      id: id,
      tag: String(rows[i][1] || '').trim(),
      title: String(rows[i][2] || '').trim(),
      priceRange: String(rows[i][3] || '').trim(),
      isVeg: toBool_(rows[i][4], true),
      highlights: String(rows[i][5] || '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
    });
  }
  return list;
}

function readMenu_(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const id = String(rows[i][0] || '').trim();
    if (!id) continue;
    if (!toBool_(rows[i][9], true)) continue;
    const item = {
      id: id,
      name: String(rows[i][1] || '').trim(),
      description: String(rows[i][2] || '').trim(),
      category: String(rows[i][3] || 'STARTERS').trim(),
      isVeg: toBool_(rows[i][4], true),
      priceInr: Number(rows[i][5]) || 0,
      includedInBuffet: toBool_(rows[i][6], true)
    };
    const badge = String(rows[i][7] || '').trim();
    const imageKey = String(rows[i][8] || '').trim();
    if (badge) item.badge = badge;
    if (imageKey) item.imageKey = imageKey;
    list.push(item);
  }
  return list;
}

function readOffers_(sheet) {
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < rows.length; i++) {
    const id = String(rows[i][0] || '').trim();
    if (!id) continue;
    if (!toBool_(rows[i][5], true)) continue;
    list.push({
      id: id,
      badge: String(rows[i][1] || '').trim(),
      title: String(rows[i][2] || '').trim(),
      description: String(rows[i][3] || '').trim(),
      validity: String(rows[i][4] || '').trim()
    });
  }
  return list;
}
