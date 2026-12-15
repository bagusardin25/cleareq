# Evidence — tugas manual hari-1 (15–16 Des)

Bagian ini **tidak bisa dikerjakan agent**: butuh perangkat asli, screen reader terpasang, dan orang sungguhan. Semua hasilnya masuk ke folder ini dan nanti tampil di tab *Judge Evidence*. Tulis apa adanya, termasuk yang gagal.

## 1. Spike AT (M0), ±1 jam

Tujuannya memutuskan arsitektur mobile sebelum UI dibangun (PRD v2 R3).

1. **Laptop (Windows):** pasang NVDA terbaru dari situs resminya, nvaccess.org (versi 2026.1+ sudah membawa MathCAT).
2. Buka **https://cleareq.vercel.app/spike.html** di Chrome (atau lokal: `npm run dev`, lalu `http://localhost:5173/spike.html`).
3. **HP Android:** buka URL yang sama di Chrome (tidak perlu Wi-Fi yang sama). Aktifkan TalkBack di Setelan → Aksesibilitas.
4. Uji ketiga bagian (A MathML native, B tree keyboard, C tombol + live region) di kedua mode output, lalu isi [at-matrix.md](at-matrix.md). Catat versi NVDA, Chrome, Android, dan TalkBack.

## 2. Rekam transkrip "Before" (M2), ±45 menit

Before yang dipakai di landing **harus rekaman nyata** (PRD v2 R8).

1. Di Microsoft Word, buat lembar kerja sintetis berisi rumus dari [before/benchmark.md](before/benchmark.md) memakai **Equation Editor** (Insert → Equation), seperti cara guru membuatnya. Simpan sebagai `before/worksheet-synthetic.docx`, lalu **Save as PDF** → `before/worksheet-synthetic.pdf`.
2. Buka PDF itu di Chrome atau Edge (pembaca PDF bawaan) dengan NVDA aktif. Buka **NVDA → Tools → Speech Viewer**.
3. Bacakan tiap rumus (panah bawah per baris), lalu salin teks dari Speech Viewer ke [before/transcripts.md](before/transcripts.md). Catat versi NVDA, aplikasi pembaca PDF, dan tanggal.
4. Opsional: ulangi dengan TalkBack di HP (buka PDF di Google Drive/Chrome).

Kalau hasilnya ternyata terbaca dengan baik (misalnya Word/PDF modern menyimpan struktur), **itu juga temuan**. Tulis jujur, nanti kita sesuaikan klaim Before.

## 3. Outreach penguji (R10), kirim hari ini

Pakai template di [outreach.md](outreach.md). Targetnya 1–3 penguji tunanetra/low vision dan 1 guru matematika SLB/inklusi. Sambil menunggu, siapkan 3–5 teman untuk *eyes-off usability check*, yang wajib dilabel jujur sebagai **bukan pengganti pengguna tunanetra**.

## File di folder ini

| File | Isi | Status |
|---|---|---|
| `at-matrix.md` | Hasil spike NVDA/TalkBack per fitur | Pending real test |
| `before/benchmark.md` | 10 rumus benchmark + pilihan kuis | Siap |
| `before/transcripts.md` | Transkrip NVDA/TalkBack nyata | Pending real test |
| `outreach.md` | Template pesan + naskah izin | Siap |
| `human-tests.md` | Log uji manusia anonim | Dibuat saat sesi uji |
