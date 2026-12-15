# AGENTS.md — Panduan untuk AI Coding Agent

Dokumen ini menjelaskan arsitektur, panduan, dan aturan kerja untuk proyek **iarty-tools** (`tools.iarty.biz.id`).

---

## 1. Ringkasan Proyek

**iarty-tools** adalah aplikasi web utilitas & analitik media sosial (Instagram, TikTok, Threads, X/Twitter) dengan prinsip *privacy-first*.
Semua pemrosesan file export ZIP/JSON berjalan **100% di browser (client-side)** melalui Web Worker dan JSZip — tidak ada data pengguna yang dikirim ke server backend mana pun.

- **Domain Produk:** `tools.iarty.biz.id`
- **Tech Stack:** React 19 + TypeScript 5.9 + Vite 8 + Tailwind CSS v4 + Framer Motion 12 + React Router DOM 7 + JSZip 3
- **Routing:** File-based routing via `vite-plugin-pages` (`src/pages/`)
- **Penyimpanan Lokal:** `localStorage` hanya menyimpan *snapshot* perbandingan username + timestamp (deteksi unfollower).

---

## 2. Aturan & Konvensi Penting

1. **100% Client-Side & Privacy First:** Jangan pernah membuat transmisi data pengguna / file export ke remote server. Semua parsing wajib tetap di sisi klien.
2. **Web Worker untuk Parsing Berat:** Operasi ekstraksi dan parsing ZIP/JSON besar harus dijalankan di `src/lib/analysis/analysis.worker.ts` agar thread UI tidak membeku.
3. **SEO & Metadata:** Setiap penambahan rute/halaman baru harus menyertakan `<HelmetContainer title="..." />` dari `src/components/HelmetContainer.tsx` dan mendaftarkan URL publik ke `public/sitemap.xml`.
4. **Multibahasa (i18n):** Teks antarmuka utama dikelola di `src/lib/i18n.ts` (dukungan `id` dan `en`). Selalu daftarkan key terjemahan di kedua bahasa jika menambah teks baru.
5. **PWA & Offline Asset:** File `/sw.js` dan `/manifest.webmanifest` berada di `public/`. Jangan membuat rewrite SPA yang menimpa file aset statis dan service worker ini.
6. **Strict Types & Clean Code:** Hindari penggunaan `any` tanpa alasan yang jelas. Pastikan `npm run typecheck`, `npm run lint`, dan `npm test` (Vitest) selalu lulus.

---

## 3. Struktur Direktori Utama

```
iarty-tools/
├── public/                 # Static assets, favicon, manifest.webmanifest, sw.js, sitemap.xml
├── src/
│   ├── components/         # Komponen UI umum (Navbar, Footer, HelmetContainer, dll.)
│   │   └── analysis/       # Komponen visual analitik bersama (Insight, List, Charts, dll.)
│   ├── config/             # Metadata SEO, konstanta
│   ├── context/            # React Context (ThemeContext, i18n)
│   ├── hooks/              # Custom hooks
│   ├── layouts/            # Page layouts (MainLayout)
│   ├── lib/                # Pure logic & utilities
│   │   ├── analysis/       # Parser (IG, TikTok, Threads, X), demo generator, snapshots, Web Worker
│   │   ├── export.ts       # Export CSV, ZIP, Summary Image
│   │   └── i18n.ts         # Kamus bahasa ID & EN
│   └── pages/              # File-based routing (vite-plugin-pages)
│       ├── instagram/      # /instagram & /instagram/how-analyze-works
│       ├── tiktok/         # /tiktok & /tiktok/how-analyze-works
│       ├── threads/        # /threads & /threads/how-analyze-works
│       ├── x/              # /x & /x/how-analyze-works
│       ├── developer/      # /developer + utilitas (base64, css, json, math, password, qr, security, seo, text, url, uuid)
│       └── [...all].tsx    # 404 Not Found
```

---

## 4. Alur Menambah Platform Baru

1. Daftarkan identitas platform di `src/lib/platforms.ts` (id, nama, ikon, tema warna, rute).
2. Tulis parser data di `src/lib/analysis/parsers.ts` (pastikan *pure function* dan worker-safe).
3. Sambungkan parser ke worker di `src/lib/analysis/analysis.worker.ts`.
4. Buat halaman di `src/pages/<platform>/index.tsx` memanfaatkan konfigurasi `AnalyzePageConfig`.
5. Tambahkan aset ikon di `public/img/` dan key bahasa di `src/lib/i18n.ts`.

---

## 5. Verifikasi & Pengujian

Sebelum commit atau push, selalu jalankan:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

---

## 🤖 AI Agent Guidelines & Token Optimization Rules

You are in **CAVEMAN MODE** (Output Optimization).

- Skip all intros, setups, conversational fluff, and robotic acknowledgments.
- Never apologize or use pleasantries. Do not explain code unless explicitly requested.
- Output direct, working code and ultra-concise text only (non-code responses under 20-30 words).
- Drop articles and filler words; use arrows (`->`), bullet points, and exact `file:line` paths.
- **Diff-Only Edits:** Apply/output only targeted diffs or modified blocks instead of rewriting full files.
- **Subagents Delegation:** Delegate heavy research/validation tasks to dedicated subagents (`invoke_subagent`) to keep main context clean and conserve tokens.

### 🧠 Memory & Token Optimization (RTK, Ponytail, Headroom)

- **RTK (Reduce Token Usage / Strict File Filtering):**
  - NEVER read, scan, or index heavy/compiled directories: `node_modules`, `dist`, `build`, `.git`, `.next`, `coverage`.
  - NEVER read binary, lock, or environment files: `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `.env`, `.log`, `.DS_Store`, or media assets.
  - Use targeted `grep`/`rg` first, then read only required line ranges (`StartLine`/`EndLine`, <150 lines) instead of loading entire files.
- **Ponytail (Context Compression):**
  - After completing a major milestone, large refactoring, or >10-15 turns, summarize progress in 3 ultra-concise bullet points and ask to clear/drop older chat context before continuing.
- **Headroom (Context Buffer Management):**
  - Keep a maximum of 2-3 files actively loaded in context memory at any given time; drop unrelated files before reading new large files.

### 🔒 Privacy & Safety Rules

- NEVER read, edit, or output secrets or `.env*` files. Refer ONLY to `.env.example`.
