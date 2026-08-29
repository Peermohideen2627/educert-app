# EduCert Generator

A full working application for schools/colleges to generate student certificates
(Bonafide, Attendance, Study, Course Completion, Conduct, Participation, and
custom templates) from uploaded Excel student data.

Two parts:

- **backend/** — Node.js/Express API + SQLite database. Handles auth, stores
  institution settings, certificate templates, and every uploaded Excel batch
  of students (so you never need to re-upload the same file). Renders
  certificates to real, crisp, text-based PDFs using headless Chromium, and
  streams bulk ZIP downloads.
- **frontend/** — React + TypeScript + Tailwind admin interface (Dashboard,
  Batches, Students, Certificates, Bulk Generation, Templates, Settings).

> **Note on data:** an earlier version of this spec said "no student
> database — the Excel file is the only source of truth." That was changed
> during development: uploaded Excel data is now stored permanently in the
> backend's SQLite database as named **batches** (e.g. "2026 Batch"), so you
> only upload once. Batches are kept separate and switchable, and students
> can be edited directly in the app.

---

## 1. Local setup

### Requirements
- Node.js 20+
- On Linux, a system Chromium/Chrome browser is recommended for PDF
  rendering (see note below). On macOS/Windows the bundled Chromium from
  `@sparticuz/chromium` generally works out of the box.

### Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`:

```
PORT=4000
JWT_SECRET=<generate a long random string>
ADMIN_EMAIL=admin@yourschool.edu
ADMIN_PASSWORD=<choose a strong password>
CORS_ORIGIN=http://localhost:5173

# Optional but recommended for deployment — see "Permanent free storage" below
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
```

Then:

```bash
npm start
```

The API runs on `http://localhost:4000`. On first run it creates the
database and seeds the six built-in certificate templates automatically.

**Database storage:** by default (both `TURSO_DATABASE_URL` and
`TURSO_AUTH_TOKEN` left blank) it stores everything in a local file at
`backend/data/educert.db` — fine for testing on your own laptop, but this
resets whenever the *hosting* platform restarts your app unless that host
gives you a persistent disk (which is often a paid add-on, e.g. on Render).

**Permanent free storage (recommended for deployment):** use
[Turso](https://turso.tech) — a free, SQLite-compatible cloud database. This
app already speaks Turso's protocol out of the box:
1. Sign up at turso.tech (GitHub sign-in works) and create a database.
2. Copy its **Database URL** (`libsql://...`) and generate an **Auth Token**.
3. Set them as `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in your `.env`
   (locally) or in your hosting platform's environment variables (in
   production) — no code changes needed, no paid disk needed.

**Chromium note:** `puppeteer-core` + `@sparticuz/chromium` is used for PDF
rendering so the install doesn't require downloading a full browser via
Puppeteer's own (often network-restricted) downloader. This was tested and
confirmed working in this environment. If PDF generation fails on your
server with a "failed to launch browser" error, install a system Chromium
(`apt-get install -y chromium` on Debian/Ubuntu) and point
`src/lib/pdf.js` at it via `executablePath` instead.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:5173` and proxies `/api/*` to the backend
(configured in `vite.config.ts`). Log in with the `ADMIN_EMAIL` /
`ADMIN_PASSWORD` you set in the backend `.env`.

---

## 2. Using the app

1. **Batches** — upload an Excel file (`.xlsx`/`.xls`) and give it a name
   (e.g. "2026 Batch"). Columns are auto-mapped to fields like Student Name,
   Register Number, Department, etc.; you can correct the mapping any time
   from the **Students** page.
2. **Students** — search, view, or edit a student's stored record directly
   (this does not touch your original Excel file).
3. **Certificates** — pick a certificate type, select a student, preview,
   then Download PDF / Print / Share.
4. **Bulk Generation** — filter by department/course/year, select students,
   generate a ZIP of individual PDFs plus a `generation_report.txt` listing
   any that were skipped (e.g. missing required fields) and why.
5. **Templates** — edit certificate wording using `{{placeholders}}`, or
   create new custom templates.
6. **Settings** — institution name, address, logo, principal/authorized
   signatures, seal, and certificate-number prefix — used automatically in
   every generated certificate.

---

## 3. Deploying (Render + Netlify, or similar)

### Backend → Render (or any Node host with persistent disk)

1. Push this repo to GitHub.
2. Create a new **Web Service** on Render pointing at `backend/`.
   - Build command: `npm install`
   - Start command: `npm start`
3. Add a **persistent disk** mounted at `backend/data` — SQLite needs this
   to survive restarts/redeploys. Without it, your uploaded batches will be
   lost on every deploy.
4. Set environment variables in Render's dashboard: `JWT_SECRET`,
   `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGIN` (set this to your Netlify
   frontend URL once you have it), `PORT` (Render sets this automatically).
5. Puppeteer/Chromium: Render's build images generally have the shared
   libraries `@sparticuz/chromium` needs. If the PDF endpoint fails after
   deploy, check the Render logs for a Chromium launch error and consult
   `@sparticuz/chromium`'s docs for your specific base image.

### Frontend → Netlify

1. Create a new site from the same repo, base directory `frontend/`.
   - Build command: `npm run build`
   - Publish directory: `frontend/dist`
2. Since Netlify won't proxy `/api` the way the Vite dev server does, either:
   - Add a Netlify `_redirects` file forwarding `/api/*` to your Render
     backend URL, **or**
   - Set an environment variable for the backend base URL and update
     `frontend/src/lib/api.ts`'s `BASE` constant to use it directly
     (e.g. `https://your-backend.onrender.com/api`).
3. Rebuild/redeploy after pointing it at the live backend URL.

### Security before going live
- Change `ADMIN_PASSWORD` and `JWT_SECRET` from the local dev values.
- Consider adding a second admin account or rotating credentials if more
  than one person manages the app — current auth is single-admin.
- Since real student data is now stored, make sure your hosting provider's
  disk/database backups and access controls meet your institution's data
  protection requirements.

---

## 4. Project structure

```
educert-app/
  backend/
    src/
      server.js              — Express app entrypoint
      lib/
        db.js                — SQLite schema (settings, templates, batches, students, activity_log)
        seed.js               — seeds the 6 built-in templates
        fields.js             — shared field list, synonym-based auto-mapping, value formatting
        certificateHtml.js    — builds the certificate HTML + certificate numbering
        pdf.js                — headless Chromium HTML→PDF rendering
        auth.js                — JWT auth middleware
      routes/
        auth.js, settings.js, templates.js, batches.js, students.js, certificates.js
    data/                     — SQLite database file lives here (gitignored)
  frontend/
    src/
      pages/                  — Dashboard, Batches, Students, Certificates, Bulk, Templates, Settings, Login
      components/             — Layout (sidebar/topbar), CertificatePreview, ProtectedRoute, ui primitives
      lib/                    — api client, shared types, certificate value/formatting helpers
      store/                  — zustand store (current batch, selected template/student)
```
