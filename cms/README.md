# Zero-Cost Deployment & Owner CMS Guide (`paradisebbq.akstest.win`)

## 1. Deploy to Cloudflare Pages (`paradisebbq.akstest.win`) — \$0/month

### Option A: Fastest Test (Direct Upload — 1 Minute, No Git Required Yet)
1. Run `cd web && npm run build` (generates `web/dist/`).
2. Open [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Direct Upload**.
3. Project name: `paradisebbq` → drag-and-drop the `web/dist` folder → **Deploy site**.
4. Open the project → **Custom domains** → **Set up a custom domain** → enter **`paradisebbq.akstest.win`** → **Activate domain** (Cloudflare automatically adds the CNAME record since `akstest.win` is already on Cloudflare!).

### Option B: Automatic Deploys from GitHub (Recommended Once Ready)
1. Push `/home/aksai/projects/paradisebbq` to a GitHub repository.
2. In Cloudflare Pages → **Connect to Git** → pick the repo:
   - **Root directory:** `web`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Attach custom domain **`paradisebbq.akstest.win`** (and later **`www.paradisethebarbeque.com`** when ready to go live).

---

## 2. Enable Owner Self-Service Updates via Google Sheets — \$0/month

Once `https://paradisebbq.akstest.win` is live:
1. Create a new Google Sheet named **Paradise BBQ — Live Menu & Offers** and share it with the restaurant owner.
2. Click **Extensions → Apps Script**, paste [`google_apps_script.gs`](./google_apps_script.gs), and click **Save**.
3. Select **`seedFromLiveSite`** in the top toolbar and click **Run** once (auto-fills `Info`, `Buffets`, `Menu`, and `Offers` tabs from `https://paradisebbq.akstest.win/restaurant_data.json`).
4. Click **Deploy → New deployment → Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Copy the Web App URL (`https://script.google.com/macros/s/.../exec`).
6. In Cloudflare Pages → **Settings → Environment variables**, add:
   - `VITE_DATA_URL` = your Web App URL
   - Trigger one redeploy.

From then on, whenever the owner updates a dish price, hours, `reviewCount`, or an offer in Google Sheets (even from their phone), the website updates automatically with zero rebuilds!
