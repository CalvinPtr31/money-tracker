<img src="public/favicon.svg" alt="" width="72">

# Kantongku

Aplikasi web untuk mencatat dan memantau keuangan pribadi: saldo, kantong budget, transaksi, dan target tabungan. Versi 1.0.13.

## Fitur

- **Akun:** daftar dan login dengan email, serta reset password lewat link email. Data tiap pengguna dipisahkan dengan Row Level Security Supabase.
- **Ringkasan:** saldo total yang bisa diatur manual, pemasukan dan pengeluaran bulan ini, pengeluaran per kategori, dan transaksi terakhir.
- **Sembunyikan nominal:** ikon mata di sebelah saldo menyamarkan semua nominal di perangkat tersebut.
- **Kantong budget:** pisahkan uang ke beberapa kantong, pindahkan, isi ulang, ubah tanggal mulai, dan arsipkan.
- **Transaksi:** tambah, ubah, hapus, cari menurut catatan atau kategori, filter menurut bulan, jenis, dan kategori, 20 transaksi per halaman.
- **Arus kas:** grafik garis harian, bulanan, dan tahunan, dengan filter kategori.
- **Target:** menabung untuk suatu barang dengan harga dan tenggat opsional, progres, saran tabungan per bulan, riwayat, dan tarik tabungan.
- **Profil:** ganti foto dan atur posisinya, ganti username, email, dan password. Di HP, halaman ini bernama Pengaturan dan form-nya ada di halaman terpisah lewat ikon pensil di sebelah username.
- **Export PDF:** laporan semua transaksi lewat jendela cetak browser. Ada di halaman Transaksi.

- **Kategori:** enam bawaan (Makan, Transport, Belanja, Tagihan, Gaji, Lainnya) ditambah kategori buatan sendiri.
- **Animasi pembuka** singkat di HP, bisa dilewati dengan ketukan.
- **Kartu jatah harian:** muncul di Home setelah jatah diatur lewat Asisten.
- **Tombol + di HP (Home):** tambah transaksi, pindah uang antar kantong, atau buka Asisten.
- **Asisten:** bisa ditanya lanjutan ("kalau transport?"), melengkapi nominal yang terlupa, merinci pemakaian uang lewat "buat apa", menjalankan perintah "pindahkan 50rb ke Uang saku" atau "buat kantong Kos" setelah dikonfirmasi, dan menjawab "cara ...". Bisa tanya saldo, pengeluaran, kategori terboros, perbandingan bulan lalu, pemasukan, selisih, transaksi terbesar, target, periode seperti "minggu ini" atau "oktober", dan jatah harian (bisa diatur: kantong, tanggal akhir, nominal per hari); ketik "makan siang 25rb" untuk mengisi form transaksi. Berbasis aturan (bukan AI), data tidak dikirim ke layanan lain.
- **Kunci aplikasi:** PIN 6 angka, opsional sidik jari atau wajah, per perangkat. Terkunci jika ditinggalkan atau ditutup lebih dari 2 menit; refresh tidak meminta PIN. Biometrik diminta lebih dulu, lalu keypad PIN. Lupa PIN diganti dengan password akun; 5 kali salah akan logout. Kunci ini hanya menutup tampilan, bukan melindungi data browser.
- **Tema** gelap atau terang, dan halaman **Bantuan**.
- **Hapus data atau akun**, dengan password dan konfirmasi.

## Pasang di HP

Buka alamat aplikasi, lalu:

- **Android (Chrome):** menu titik tiga, pilih **Instal aplikasi** atau **Tambahkan ke layar utama**.
- **iPhone (Safari):** tombol **Share**, pilih **Add to Home Screen**.

Aplikasi tetap butuh internet.

## Teknologi

React, Vite, React Router, Supabase (auth, database, storage), Bun, dan oxlint.

## Menjalankan di lokal

Butuh [Bun](https://bun.sh) dan project [Supabase](https://supabase.com).

1. Pasang dependency:

   ```sh
   bun install
   ```

2. Buat file `.env.local` di root project:

   ```sh
   VITE_SUPABASE_URL=https://<project>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   ```

   Pakai anon key. Jangan pernah memakai `service_role` key di aplikasi ini.

3. Siapkan database (lihat di bawah).

4. Di Supabase, buka **Authentication > URL Configuration**, lalu tambahkan `http://localhost:5173` dan URL produksi ke **Redirect URLs**. Link reset password memakai alamat ini.

5. Jalankan:

   ```sh
   bun run dev
   ```

## Setup database

Di Supabase, buka **SQL Editor**, lalu jalankan isi file berikut satu per satu sesuai urutan. Masing-masing cukup sekali.

| Urutan | File | Isi |
| --- | --- | --- |
| 1 | `supabase/schema.sql` | Tabel transaksi |
| 2 | `supabase/balance.sql` | Pengaturan saldo |
| 3 | `supabase/pockets.sql` | Kantong budget |
| 4 | `supabase/pocket_date.sql` | Ubah tanggal mulai kantong |
| 5 | `supabase/edit_transaction.sql` | Ubah transaksi |
| 6 | `supabase/targets.sql` | Target tabungan |
| 7 | `supabase/avatars.sql` | Penyimpanan foto profil |
| 8 | `supabase/categories.sql` | Kategori buatan sendiri |
| 9 | `supabase/delete_account.sql` | Hapus data atau akun |

Bucket foto profil bersifat publik: siapa pun yang punya URL foto bisa melihatnya.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `bun run dev` | Server pengembangan |
| `bun test` | Menjalankan test |
| `bun run lint` | Memeriksa kode dengan oxlint |
| `bun run build` | Build produksi ke `dist/` |
| `bun run preview` | Melihat hasil build |

GitHub Actions (`.github/workflows/ci.yml`) menjalankan lint, test, dan build di setiap push dan pull request. Setiap perubahan disertai test.

## Deploy ke Vercel

1. Hubungkan repository ke Vercel.
2. Di **Settings > Environment Variables**, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. Deploy. Setiap kali environment variable diubah, deploy ulang.

`vercel.json` mengarahkan semua alamat ke `index.html`, sehingga halaman seperti `/target` bisa di-refresh.

## Struktur folder

```text
src/
  components/   komponen yang dipakai bersama
  lib/          logika (transaksi, kantong, profil, privasi), Supabase, dan test
  pages/        halaman: Auth, Overview, Transactions, Targets, Profile, Settings
  styles/       CSS
supabase/       skrip SQL
public/         file statis, termasuk logo
```
