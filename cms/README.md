# Zero-Cost Deployment & Owner Menu Console (`paradisebbq.akstest.win`)

## 1. Deploy to Cloudflare (`paradisebbq.akstest.win`) — \$0/month

### Option A: Direct Upload (Fastest)
1. Run `cd web && npm run build` (generates `web/dist/`).
2. Open [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Direct Upload**.
3. Project name: `paradisebbq` → drag-and-drop `web/dist` → **Deploy site**.
4. Open **Custom domains** → attach **`paradisebbq.akstest.win`**.

### Option B: Automatic Deploys from GitHub (Recommended)
1. Connect this repository in Cloudflare Pages:
   - **Root directory:** `web`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
2. Attach custom domain **`paradisebbq.akstest.win`** (and later **`www.paradisethebarbeque.com`**).

---

## 2. Set Up Google Sheets Backend + Shareable `/admin` Web URL — \$0/month

You keep **Google Sheets** as the free database + version history, and share the clean mobile web URL **`https://paradisebbq.akstest.win/admin`** + a secret **Owner PIN** with the restaurant owner.

1. Create a new Google Sheet under **your** Google account at https://sheets.new named **Paradise BBQ — Live Menu & Prices**.
2. Click **Extensions → Apps Script**, replace the default code with [`google_apps_script.gs`](./google_apps_script.gs), and click **Save**.
3. In the toolbar, select **`seedFromLiveSite`** → click **Run** once (grant permissions).
   - Populates and formats 5 tabs: **`Menu`**, **`Signatures`**, **`Buffets`**, **`Offers`**, and **`Info`**.
4. Reload the Google Sheet, open the new **Paradise CMS** menu at the top, and run:
   - **Lock Technical Columns (Owner-Proof)** (protects headers & technical IDs)
   - **Set / Change Owner Admin PIN** → enter a 6+ character secret PIN (stored only as a salted SHA-256 hash in Google Apps Script **Script Properties** — never stored in frontend code or the sheet).
5. In Apps Script, click **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
   - Copy the Web App URL (`https://script.google.com/macros/s/.../exec`).
   - *(Note: whenever you update `google_apps_script.gs` in the future, click **Deploy → Manage deployments → Edit → New version** so the `/exec` URL stays the same.)*
6. Connect the Web App URL:
   - **Web (Cloudflare):** Add build environment variable `VITE_DATA_URL` = your `/exec` URL and redeploy once.
   - **Web (GitHub Actions):** Set repo variable `VITE_DATA_URL` under **Settings → Secrets and variables → Actions → Variables**.
   - **Android:** Add `REMOTE_DATA_URL=https://script.google.com/macros/s/.../exec` in `gradle.properties` (or pass `-PREMOTE_DATA_URL=...`).

---

## 3. Share With the Restaurant Owner

Send the owner just two things (via WhatsApp/SMS):
- **Owner Console Link:** `https://paradisebbq.akstest.win/admin`
- **Secret Owner PIN:** *(the 6+ character PIN you set in Step 4)*

### Security Built Into `/admin`
- **No PIN in frontend code or sheet:** Only a salted SHA-256 hash lives in Google Apps Script Script Properties.
- **Brute-force protection:** 5 wrong PIN attempts trigger an automatic **15-minute lockout**.
- **6-hour sliding sessions:** Random session tokens expire automatically and can be revoked immediately by tapping **Lock** or rotating the PIN via **Paradise CMS → Set / Change Owner Admin PIN**.
- **Zero Google account required for the owner:** Works on any phone browser, and can be added to their phone Home Screen (**Share / ⋮ → Add to Home Screen**).

### What the Owner Can Edit at `/admin`
- **Menu & Prices:** Search any dish, edit **₹ price** inline, toggle **`Live` / `Sold Out`** in 1 tap, edit descriptions/categories/badges, or tap **+ Add Dish**.
- **Signatures:** Update the 6 Home-screen headline dishes (includes a 1-click **Sync Prices from Menu** button).
- **Buffets, Offers & Hours:** Update buffet price ranges, seasonal offers, opening hours, and review counts.
- Tapping **Save & Publish** updates the Google Sheet and immediately pushes changes live to **both the Website and Android App**.
