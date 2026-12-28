# EduVibe Hub

[English](README.md)

[![Live demo](https://img.shields.io/badge/demo-eduvibe--hub.vercel.app-000?logo=vercel)](https://eduvibe-hub.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Aplikasi gamifikasi siswa: siswa memperoleh XP dan EduCoins dengan menyelesaikan
quest dan pelajaran, membelanjakan koin di pasar dan fasilitas kampus, mencatat
suasana hati dan menjaga streak harian. Guru menyetujui hadiah quest dan memantau
tren suasana hati kelas melalui dasbor.

Dibuat dengan React 18 + TypeScript + Vite, ditata dengan Tailwind CSS dan
komponen shadcn/ui, serta didukung Supabase (Postgres + Auth + Row Level Security).

## Teknologi

- **Frontend**: React 18, TypeScript, Vite, React Router
- **UI**: Tailwind CSS, shadcn/ui (primitif Radix), lucide icons, framer-motion, sonner toast
- **State / data**: React Context (state demo siswa), TanStack React Query, Supabase JS client
- **Backend**: Supabase (Postgres, Auth, kebijakan RLS di `supabase/migrations/`)
- **Formulir**: react-hook-form + zod
- **Grafik**: recharts
- **Pengujian**: Vitest + Testing Library (jsdom)
- **PWA**: vite-plugin-pwa (`usePWAInstall` hook)

## Fitur menurut rute

Rute dideklarasikan di `src/App.tsx`:

| Rute | Halaman | Akses |
| --- | --- | --- |
| `/auth` | Masuk / daftar (`Auth`) | Publik |
| `/` | Dasbor utama (`Index`) | Terlindungi (sudah masuk) |
| `/learning` | Pelajaran (`Learning`) | Terlindungi |
| `/quests` | Quest tersedia + pengajuan saya (`Quests`) | Terlindungi |
| `/market` | Pasar dan kantin (`Market`) | Terlindungi |
| `/facilities` | Fasilitas kampus (`Facilities`) | Terlindungi |
| `/admin` | Dasbor guru: pusat kendali, persetujuan quest, tren suasana hati kelas (`TeacherDashboard`) | Khusus guru/admin |
| `*` | Tidak ditemukan (`NotFound`) | Publik |

Halaman terlindungi dirender dalam `MainLayout` (navigasi bawah di ponsel,
bilah samping di desktop). `ProtectedRoute` memerlukan pengguna yang sudah masuk;
`TeacherRoute` juga memerlukan peran guru/admin (lihat `src/components/routing/RouteGuards.tsx`).
Rute dimuat secara bertahap dengan fallback `Suspense`.

## Pengembangan lokal

Prasyarat: Node.js dan npm.

```sh
npm install
cp .env.example .env.local   # then fill in real values
npm run dev
```

Variabel lingkungan (nama saja — lihat `.env.example`):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID`

Variabel berawalan `VITE_` disisipkan Vite ke bundle klien publik sesuai desain.
Kunci anon/publishable Supabase memang ditujukan untuk publik; kontrol akses
sebenarnya adalah Row Level Security di basis data, bukan kerahasiaan kunci
(`src/integrations/supabase/client.ts`). Jika URL atau kunci tidak ada, aplikasi
melempar error saat dimuat (namun `vite build` tetap berhasil tanpa variabel itu).

### Penyiapan Supabase

Skema basis data berada di `supabase/migrations/` (21 migrasi, termasuk baseline
hasil rekonstruksi `20260215000000_remote_baseline.sql` yang menyediakan objek
yang sebelumnya hanya ada di proyek hosted). Terapkan dengan Supabase CLI
(`supabase db reset` untuk stack lokal, atau `supabase db push` ke proyek
tertaut) dan atur koneksi di `supabase/config.toml`.
Tabel mencakup `profiles`, `user_roles`, `market_items`, `transactions`,
`quest_submissions`, `mood_logs`, `notifications`, `facility_bookings`,
`redemptions` dan tabel kelas; semuanya dilindungi kebijakan RLS.

## Skrip

Dari `package.json`:

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan server Vite dev |
| `npm run build` | Build produksi (`vite build`) |
| `npm run build:dev` | Build mode pengembangan |
| `npm run preview` | Pratinjau build produksi |
| `npm run lint` | ESLint |
| `npm test` | Menjalankan suite Vitest sekali |
| `npm run test:watch` | Vitest dalam mode watch |

## Arsitektur

`src/App.tsx` menyusun provider dalam urutan:

`QueryClientProvider` → `TooltipProvider` → `AuthProvider` (Supabase auth
session) → `StudentProvider` → `CoinAnimationProvider` → `BrowserRouter`.

- **Auth**: `src/hooks/useAuth.tsx` membungkus sesi Supabase; `RouteGuards`
  memakainya untuk membatasi rute.
- **Data**: klien Supabase ada di `src/integrations/supabase/client.ts`; state
  server diambil dengan React Query. Tipe di `src/integrations/supabase/types.ts`
  dihasilkan dari basis data.
- **State siswa**: `src/context/StudentContext.tsx` menyimpan XP, level, EduCoins,
  suasana hati dan riwayat transaksi dalam React state dengan nilai demo awal
  (`defaultState`). Halaman utama menghidrasi XP dan level dari `profiles.xp` yang
  dikreditkan di server oleh `approve_quest_submission`; dompet membaca
  `profiles.balance`. Aksi koin pada context tetap berupa perilaku demo di klien.

## Keamanan

Lihat [`docs/SECURITY-REVIEW.md`](docs/SECURITY-REVIEW.md) untuk tinjauan lengkap
atas tipe Supabase yang dihasilkan dan migrasi, termasuk analisis SECURITY DEFINER
pada `buy_item`. Daftar verifikasi hanya-baca tersedia di
[`scripts/check-remote-objects.sql`](scripts/check-remote-objects.sql) untuk
menjalankannya di SQL editor proyek live. Pemeriksaan status remote
**belum diverifikasi saat ini** di lingkungan ini (tidak ada kredensial Supabase);
dokumen tinjauan menjelaskan cara memverifikasinya.

## Pengujian

`npm test` menjalankan Vitest: 62 tes dalam 10 file yang mencakup penjaga rute
(`src/components/routing/RouteGuards.test.tsx`), context siswa / kurva XP
(`src/context/StudentContext.test.tsx`), auth (`src/hooks/useAuth.test.tsx`),
pasar dan kantin (`MarketplaceSection.test.tsx`, `CafeteriaSection.test.tsx`),
pemesanan fasilitas, check-in suasana hati / riwayat suasana hati / kartu streak,
dan dasbor guru.
CI berjalan di CircleCI (`.circleci/config.yml`): job `test-node` (`npm test`)
diikuti `build-node` (`npm run build`).

## Dokumen proyek

- [`docs/OSS-LANDSCAPE.md`](docs/OSS-LANDSCAPE.md) - proyek open source terverifikasi sebagai acuan dan bahan pembelajaran
- [`docs/PROPRIETARY-LANDSCAPE.md`](docs/PROPRIETARY-LANDSCAPE.md) - produk komersial sejenis, harga dan pelajaran
- [`docs/ROADMAP.md`](docs/ROADMAP.md) - yang sudah dirilis, berikutnya dan nanti
- [`docs/CONTRIBUTION-TARGETS.md`](docs/CONTRIBUTION-TARGETS.md) - issue dan PR yang cocok di repo OSS lain
- [`docs/SECURITY-REVIEW.md`](docs/SECURITY-REVIEW.md) - tipe Supabase vs migrasi

## Berkontribusi

Kontribusi disambut — lihat [`CONTRIBUTING.md`](.github/CONTRIBUTING.md) untuk
penyiapan, label "`good first issue`" di pelacak issue untuk kontributor baru,
dan `CODE_OF_CONDUCT.md` untuk aturan komunitas.
Jalankan `npm test`, `npm run lint`, dan `npm run build` sebelum membuka
pull request.

Demo live: <https://eduvibe-hub.vercel.app>
