# Punjabi's Kitchen and Cafe | QR Digital Restaurant Menu

A modern, mobile-first QR-based digital restaurant menu and owner admin console built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **GitHub REST API** storage — with **zero external databases**.

---

## Key Features

- **Customer Digital Menu (`/menu`)**: Mobile-first restaurant & cafe menu featuring **Punjabi's Kitchen and Cafe** branding, horizontal scrollable category tabs with smooth scroll-spy, live search, bestseller filter, Veg indicator, Out-of-Stock visibility, and Framer Motion transitions.
- **Protected Admin Portal (`/admin/login`, `/admin`)**: Environment-backed owner authentication with HTTP-only signed sessions and server-side route protection.
- **Full Menu & Photo Management (`/admin/menu`)**: Create, edit, delete, toggle availability (`Available` / `Out of Stock`), toggle visibility, spotlight `Bestsellers`, and upload `.jpg`, `.jpeg`, or `.png` dish photos directly to GitHub.
- **Dynamic Category Management (`/admin/categories`)**: Add, rename, delete (with safe item reassignment), and reorder categories.
- **Restaurant Branding (`/admin/restaurant`)**: Customize restaurant name, description, logo, address, phone, WhatsApp, opening/closing hours, Google Maps URL, and Instagram URL.
- **Table & Standee QR Studio (`/admin/qr`)**: Dynamically generates high-resolution QR codes targeting your deployed `/menu` URL, with **Download PNG**, **Download SVG**, and a printable table standee layout.
- **GitHub as Source of Truth**: Stores `data/menu.json`, `data/categories.json`, `data/restaurant.json`, and uploaded media under `public/food/` and `public/restaurant/` in your GitHub repository with automatic SHA conflict retry handling.

---

## 1. Project Setup

Clone or copy this project into your local workspace:

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
```

---

## 2. Installing Dependencies

Install Node.js dependencies (Node.js 18.18+ or 20+ recommended):

```bash
npm install
```

---

## 3. Creating GitHub Repository

1. Sign in to GitHub and create a new repository (for example, `punjabis-kitchen-cafe-menu`). It can be **Public** or **Private** — uploaded images are proxied securely on the server through `/api/media/...` so private repositories work too.
2. Push this project (including the `data/` and `public/` starter folders) to your repository's `main` branch:

```bash
git init
git add .
git commit -m "feat: initial Punjabi's Kitchen and Cafe digital menu"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

---

## 4. Creating GitHub Personal Access Token

Create a GitHub Personal Access Token (PAT) so the Next.js server can read and commit menu JSON and image files to your repository:

1. Open GitHub → **Settings** → **Developer settings** → **Personal access tokens**.
2. Choose **Fine-grained tokens** (recommended) → **Generate new token**.
3. Under **Repository access**, select **Only select repositories** and choose your menu repository.

---

## 5. Required GitHub Permissions

For a **Fine-grained Personal Access Token**, grant:

- **Repository permissions → Contents**: **Read and write** (required to read/create/update/delete `data/*.json` and `public/food/*` or `public/restaurant/*`).
- **Repository permissions → Metadata**: **Read-only** (automatically selected).

*(If using a Classic PAT instead, grant the `repo` scope for private repositories or `public_repo` for public repositories.)*

> **Security Note:** Never expose `GITHUB_TOKEN` in client-side code or `NEXT_PUBLIC_*` variables. It is strictly read on the server inside API routes and Server Components.

---

## 6. Setting Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local`):

```bash
cp .env.example .env.local
```

Fill in all values in `.env.local`:

```env
GITHUB_TOKEN=github_pat_your_token_here
GITHUB_OWNER=your-github-username-or-org
GITHUB_REPO=punjabis-kitchen-cafe-menu
GITHUB_BRANCH=main

ADMIN_USERNAME=owner
ADMIN_PASSWORD=choose-a-strong-password

# Optional locally; recommended in production (e.g. https://menu.punjabiskitchen.in)
NEXT_PUBLIC_APP_URL=
```

| Variable | Purpose |
| --- | --- |
| `GITHUB_TOKEN` | Server-only GitHub PAT with `Contents: Read & Write` |
| `GITHUB_OWNER` | GitHub username or organization owning the repo |
| `GITHUB_REPO` | Repository name storing `data/` and `public/` |
| `GITHUB_BRANCH` | Target branch (defaults to `main`) |
| `ADMIN_USERNAME` | Owner login username (checked server-side only) |
| `ADMIN_PASSWORD` | Owner login password (checked server-side only) |
| `NEXT_PUBLIC_APP_URL` | Optional canonical URL override for QR codes (e.g. `https://yourdomain.com`) |

---

## 7. Running Locally

Start the Next.js development server:

```bash
npm run dev
```

- Customer digital menu: `http://localhost:3000/menu`
- Admin login: `http://localhost:3000/admin/login`

---

## 8. Deploying to Vercel

1. Import your GitHub repository in the **Vercel Dashboard**.
2. Add all environment variables (`GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and optionally `NEXT_PUBLIC_APP_URL`) under **Project Settings → Environment Variables**.
3. Deploy. Vercel automatically builds Next.js App Router, API routes, and middleware.
4. Once deployed, set `NEXT_PUBLIC_APP_URL` to your production domain (for example `https://punjabis-kitchen-cafe.vercel.app`) or leave it blank to use the active deployment domain dynamically.

---

## 9. Configuring GitHub

After signing in to `/admin`:

1. Visit **Admin → Settings** (`/admin/settings`).
2. Verify **API Connection** reads **Connected** and check that `data/menu.json`, `data/categories.json`, and `data/restaurant.json` show **Present**.
3. If you started with an empty GitHub repository, click **Initialize Missing GitHub Data Files** to seed the starter files directly into GitHub.

---

## 10. Admin Login

1. Navigate to `/admin/login`.
2. Enter your `ADMIN_USERNAME` and `ADMIN_PASSWORD` configured in environment variables.
3. All `/admin/*` pages and `/api/admin/*` routes are protected by signed HTTP-only session cookies and server-side verification. Customers browsing `/menu` cannot access admin controls.

---

## 11. Adding Menu Items

1. Open **Admin → Menu Items** (`/admin/menu`).
2. Tap **Add Food Item**.
3. Fill in **Food Name**, **Price (₹)**, **Category**, and **Description**.
4. **Food Type** defaults to **Veg**.
5. Choose **Bestseller** (`Yes`/`No`), **Availability** (`Available`/`Out`), and **Visible on Customer Menu**.
6. Upload a dish photo and tap **Add Dish**.
7. To quickly mark an item **Out of Stock** or **Bestseller** during busy service hours, tap the quick status pills right on the dish card from your phone or desktop.

---

## 12. Uploading Food Images

1. Inside the Add/Edit Dish form (or **Restaurant Settings** for your logo), tap the **Food Image** upload area from mobile, tablet, or desktop.
2. Select a `.jpg`, `.jpeg`, or `.png` image (up to `3.5 MB`).
3. The server validates the extension, MIME type, file size, and binary file header, encodes the image to Base64, and commits it to `public/food/` (or `public/restaurant/`) in GitHub.
4. When you replace an image, the previous unreferenced image is automatically cleaned up from GitHub.

---

## 13. Managing Categories

1. Open **Admin → Categories** (`/admin/categories`).
2. Add a new category using the top input bar.
3. Rename an existing category using **Edit**.
4. Reorder categories using the **Up / Down** buttons, then click **Save Order**.
5. Delete a category with **Trash** — if dishes exist inside it, choose another category to safely reassign them before deletion.

---

## 14. Generating QR

1. Open **Admin → QR Code** (`/admin/qr`). *(QR codes are never shown on the public `/menu` page.)*
2. The target URL automatically resolves to `<your-active-domain>/menu` (or `NEXT_PUBLIC_APP_URL/menu` if configured).
3. Optionally enter a standee label (such as `Table 04` or `Main Counter`) for printed cards.

---

## 15. Downloading QR

From **Admin → QR Code**:

- Click **Download PNG** to save a high-resolution `1200×1200` `punjabis-kitchen-cafe-menu-qr.png` image for graphic designers or social posts.
- Click **Download SVG** to save a crisp, infinitely scalable `punjabis-kitchen-cafe-menu-qr.svg` vector file for professional printing.

---

## 16. Printing QR

From **Admin → QR Code**:

1. Review the live branded standee preview (**Punjabi's Kitchen and Cafe**, **Scan to View Our Menu**, and high-contrast QR code).
2. Click **Print QR Code Standee**.
3. The print stylesheet automatically hides admin sidebars and controls, formatting a clean table tent / counter card ready for printing or saving as PDF.
