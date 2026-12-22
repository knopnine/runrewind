# Run Rewind

Buat rekap lari tahunan dari satu ZIP ekspor akun Strava. Run Rewind mengolah data di komputer kamu, lalu menghasilkan **13 poster PNG** dan **video MP4 berdurasi 60 detik**. Kamu bisa mencoba seluruh alur dengan data simulasi sebelum membuka arsip pribadi.

![Beranda Run Rewind dengan contoh poster rekap, grid rute, dan jam mulai](docs/demo-home.png)

## Mulai dalam beberapa menit

Gunakan **Node.js 24** dan npm. Siapkan koneksi internet saat instalasi dan ekspor pertama karena Remotion mungkin perlu mengunduh browser untuk render. Aplikasi ini diuji di Windows.

### Windows, tanpa Git

1. [Unduh kode aplikasi dalam ZIP](https://github.com/knopnine/runrewind/archive/refs/heads/main.zip) dan ekstrak seluruh isinya.
2. Instal [Node.js 24](https://nodejs.org/) jika belum tersedia.
3. Klik dua kali **Mulai Run Rewind.cmd**. Tunggu sampai pemasangan selesai dan biarkan jendela terminal terbuka.
4. Buka [Run Rewind di komputer ini](http://127.0.0.1:3415/) jika browser belum terbuka. Klik **Coba data contoh** untuk melihat hasilnya.

### Lewat terminal

```sh
git clone https://github.com/knopnine/runrewind.git
cd runrewind
npm ci
npm start
```

Buka **[http://127.0.0.1:3415](http://127.0.0.1:3415/)**. Untuk pemakaian berikutnya cukup jalankan `npm start` dari folder proyek. Tekan `Ctrl+C` di terminal untuk menghentikan server setelah unduhan selesai.

### Pratinjau publik di Vercel

Hubungkan repositori ke proyek Vercel dengan direktori root di folder yang berisi `package.json`. Konfigurasi `vercel.json` menjalankan `npm run build` dan menerbitkan folder `dist`. Gunakan Node.js 24 pada pengaturan proyek.

Pilih **Pilih ZIP Strava** untuk membuka arsip akun atau **Coba data contoh** untuk melihat contoh. Di Vercel, arsip dibaca di browser tanpa mengirim data aktivitas ke server. Data sesi hilang saat halaman dimuat ulang. Untuk mengunduh hasil, jalankan aplikasi lokal dengan `npm start`.

## Buat rekap sendiri

1. **Siapkan arsip Strava.** Minta ekspor data akun dari pengaturan akun di situs Strava. Simpan file ZIP dari email Strava dalam bentuk aslinya. Aplikasi mencari `activities.csv` dan berkas rute di dalam ZIP ini.
2. **Pilih ZIP Strava** atau tarik file ke halaman awal. Isi nama yang akan muncul di poster, lalu pilih tahun dan zona waktu. Pilihan awal menggunakan tahun terakhir yang berisi aktivitas lari dan WIB.
3. **Periksa data.** Tinjau pasangan aktivitas yang diduga ganda dan koreksi nama kota. Aktifkan **Satu slide untuk setiap kota** jika setiap wilayah perlu peta tersendiri.
4. **Pilih momen.** Atur sesi spesial, event, dan personal best (PB). Isi waktu PB sesuai catatan Strava. Tanpa waktu PB, angka di slide penutup merujuk pada keseluruhan sesi.
5. **Pratinjau dan ekspor.** Buka tab Poster atau Video, pilih format, lalu tunggu hingga tombol **Unduh** muncul. Simpan hasil sebelum mengubah pengaturan atau menutup halaman.

> Pilih tahun dan zona waktu lebih dulu. Mengganti salah satunya akan mengatur ulang pilihan aktivitas dan kota.

![Editor Run Rewind dengan data simulasi, pratinjau poster, pengaturan, dan pilihan ekspor](docs/demo-editor.png)

## Hasil ekspor

| Pilihan | Isi |
| --- | --- |
| Poster tunggal | Satu PNG sesuai slide yang sedang dipilih |
| Semua poster | ZIP berisi PNG bernomor urut, masing-masing 1080 × 1920 piksel |
| Video | MP4 H.264 vertikal 9:16, 1080 × 1920 piksel, 24 fps, dengan opsi musik latar |

Poster dan video memakai satu template. Video menggerakkan grafik serta jejak GPS dan memudarkan elemen secara bertahap saat berganti slide. Durasi standar 60 detik. Jika jumlah slide melebihi 15, durasi menjadi empat detik per slide.

### Susunan standar

| Slide | Isi | Jika data terbatas |
| --- | --- | --- |
| 01 | Total jarak, jumlah sesi, waktu bergerak, dan elevasi | Sesi tanpa GPS tetap masuk hitungan |
| 02 | Grid rute berdasarkan tanggal | Tanda garis mewakili sesi tanpa rute |
| 03 | Pekan aktif dan rentetan pekan terpanjang | Dihitung dari tanggal aktivitas |
| 04 | Perbandingan AM dan PM | Menggunakan zona waktu pilihan |
| 05 | Sesi di bawah 5 km, 5 hingga kurang dari 10 km, dan minimal 10 km | Kelompok kosong bernilai nol |
| 06–08 | Dua peta kota utama dan ringkasan kota lainnya | Slot kosong diisi hari favorit, jarak bulanan, atau waktu bergerak |
| 09 | Rotasi sepatu | Pace bulanan jika semua data sepatu kosong |
| 10 | Sesi spesial | Otomatis memilih lari terjauh |
| 11 | Perkembangan jarak kumulatif | Menampilkan tanggal saat mencapai 25%, 50%, 75%, dan 100% |
| 12 | Perbandingan total jarak dengan jarak antarkota di Indonesia | Menampilkan acuan dan rasio jarak |
| 13 | Personal best pilihan pengguna | Menampilkan sesi terakhir jika PB tidak dipilih |

## Cara membaca angka

- **Input.** Parser mendukung `activities.csv` dengan judul kolom bahasa Inggris. Aktivitas yang dikenali meliputi Run, Trail Run, Virtual Run, dan Lari. Rute dapat berupa GPX, FIT, atau TCX, termasuk versi gzip.
- **Jarak dan pace.** Bila tersedia, jarak menggunakan kolom meter yang lebih presisi. Pace rata-rata dihitung dari total waktu bergerak dibagi total jarak sesi yang memiliki waktu dan jarak valid.
- **Duplikat.** Waktu mulai, durasi, jarak, dan bentuk rute dipakai untuk mencari pasangan yang mirip. Aplikasi mengutamakan FIT. Kamu bisa mengganti rekaman atau mempertahankan keduanya. Sesi tanpa GPS perlu diperiksa secara terpisah.
- **Kota.** Nama wilayah merupakan perkiraan berdasarkan titik GPS dan daftar kota lokal. Samakan nama dua wilayah jika ingin menggabungkannya. Semua aktivitas dalam satu rekap memakai zona waktu yang sama.
- **Peta.** Grid memuat maksimal 320 sesi pertama. Tiap peta kota memuat hingga 160 rute terjauh. Ringkasan memuat hingga enam kota lain dengan contoh rute terjauh masing-masing. Batas ini hanya memengaruhi visualisasi.
- **PB.** Waktu tercepat untuk suatu segmen bisa berbeda dari waktu bergerak sepanjang sesi. Gunakan waktu PB yang ditampilkan Strava.
- **Jarak antarkota.** Perbandingan memakai perkiraan garis lurus antarpusat kota. Di sekitar 530 km, aplikasi memakai [panjang tol Jakarta–Solo menurut Databoks](https://databoks.katadata.co.id/utilitas/statistik/24910706b78d87a/mudik-ke-solo-siapkan-rp444-ribu-untuk-tarif-tol-jakarta-solo).

## Privasi

Server berjalan di `127.0.0.1`. Browser mengirim ZIP ke proses lokal di komputer yang sama. Pemrosesan rute, estimasi kota, dan render berlangsung lokal tanpa akun atau token API Strava.

- Salinan ZIP sementara dihapus setelah pembacaan. Data impor disimpan di memori sampai kamu mengganti file, sesi kedaluwarsa, atau server berhenti.
- Sesi kedaluwarsa setelah sekitar tiga jam tanpa ekspor. Hasil render sementara dibersihkan setelah sekitar satu jam selama server berjalan. Jika aplikasi ditutup paksa, berkas sementara bisa tertinggal.
- Gunakan arsip dari sumber tepercaya. Periksa nama, judul aktivitas, dan rute yang dapat menunjukkan lokasi pribadi sebelum membagikan poster atau video.
- Untuk membagikan aplikasi, kirim tautan repo ini. Semua contoh tampilan di README menggunakan data simulasi.

## Pemecahan masalah

| Gejala | Langkah yang bisa dicoba |
| --- | --- |
| Halaman tidak terbuka | Pastikan terminal masih berjalan dan buka alamat `127.0.0.1:3415`. Jika port dipakai aplikasi lain, atur variabel lingkungan `REWIND_PORT` sebelum menjalankan server. |
| ZIP tidak terbaca | Pastikan file berasal dari ekspor akun Strava dan berisi `activities.csv`. ZIP kode aplikasi perlu diekstrak, sedangkan ZIP data Strava dimasukkan utuh. |
| Jumlah sesi berbeda dari Strava | Periksa tahun, zona waktu, dan pilihan di panel Potensi duplikat. |
| Render pertama lambat | Biarkan terminal aktif, pastikan internet tersedia untuk pengunduhan browser, dan periksa ruang kosong di disk. |
| Tautan unduhan kedaluwarsa | Ekspor ulang. Jika sesi juga berakhir, pilih kembali ZIP Strava. |

## Pengembangan

Jalankan `npm test` untuk menguji impor arsip sintetis, batas tahun, deteksi duplikat, pilihan PB, mode per kota, dan durasi. Untuk memeriksa tampilan, jalankan `npm start`, pilih **Coba data contoh**, lalu ekspor satu poster dan video.

| Berkas | Tanggung jawab |
| --- | --- |
| [rewind/import.mjs](rewind/import.mjs) | Membaca arsip dan mengolah GPS di proses pekerja |
| [rewind/model.mjs](rewind/model.mjs) | Menghitung statistik dan menyusun urutan slide |
| [rewind/Film.jsx](rewind/Film.jsx) | Template React bersama untuk poster dan animasi |
| [rewind/compositions.jsx](rewind/compositions.jsx) | Mendaftarkan komposisi Remotion |
| [rewind/render.mjs](rewind/render.mjs) | Merender PNG, ZIP, dan MP4 |
| [rewind/server.mjs](rewind/server.mjs) | Menjalankan server lokal, antrean render, dan unduhan |
| [rewind/web.jsx](rewind/web.jsx) dan [web.css](rewind/web.css) | Antarmuka impor, editor, dan pratinjau |
| [rewind/demo.mjs](rewind/demo.mjs) | Membuat data contoh sintetis |

Lihat juga [panduan penggunaan](PANDUAN.md) untuk catatan operasional dan detail template.
