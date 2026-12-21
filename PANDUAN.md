# Run Rewind

Buat rekap tahunan dari arsip akun Strava. Format standar berisi 13 poster PNG dan satu video MP4 60 detik dengan transisi fade per elemen. Keduanya vertikal 1080 × 1920 piksel. Video memakai 24 fps.

## Menjalankan aplikasi

1. Ekstrak seluruh folder aplikasi. Gunakan Node.js 24 dengan npm. Pengujian dilakukan di Windows dengan Node.js 24.19.
2. Di Windows, klik dua kali **Mulai Run Rewind.cmd**. Pada komputer baru, biarkan koneksi internet aktif untuk pemasangan paket dan pengunduhan browser render saat ekspor pertama.
3. Buka [Run Rewind](http://127.0.0.1:3415/) jika browser belum terbuka. Biarkan jendela aplikasi berjalan sampai unduhan selesai.
4. Untuk menjalankan dari terminal, buka folder aplikasi, jalankan `npm ci` sekali, kemudian `npm start`. Uji data sintetis dengan `node rewind/check.mjs`.

## Membuat rekap

- Coba data contoh atau masukkan satu ZIP ekspor akun Strava. Biarkan ZIP tetap utuh. Aplikasi membaca activities.csv dengan judul kolom bahasa Inggris serta GPX, FIT, dan TCX bila tersedia, termasuk versi gzip.
- Periksa tahun dan zona waktu. Pengaturan awal memakai tahun terakhir dalam arsip dan WIB. Perubahan tahun atau zona waktu mengatur ulang pilihan aktivitas dan kota. Zona waktu berlaku untuk semua sesi dalam rekap.
- Cek potensi duplikat. Pasangan dengan waktu, jarak, durasi dan jejak mirip digabung secara otomatis. Rekaman FIT diutamakan. Pilih rekaman lain atau gunakan keduanya jika perlu. Bila dua nama sepatu bertentangan, sesi gabungan tidak diberi nama sepatu.
- Koreksi nama wilayah sesuai kebutuhan. Nama diperkirakan dari sebaran GPS dan daftar kota lokal. Mengisi nama yang sama menggabungkan dua kelompok. Mode standar menampilkan dua wilayah utama dan satu ringkasan. Mode satu slide per kota mengubah jumlah slide. Video di atas 15 slide bertambah empat detik per slide tambahan.
- Pilih satu lari spesial, tandai event dan pilih PB dari catatan pribadi. Waktu PB diisi manual dari Strava. Jika waktu dikosongkan, angka pada slide mengacu pada seluruh sesi. Tanpa pilihan PB, slide terakhir menampilkan sesi terbaru.
- Buka tab Poster dan Video. Atur musik sesuai keinginan. Pilih format ekspor, tunggu prosesnya selesai, kemudian klik Unduh. Simpan hasil sebelum mengganti pengaturan, memuat ulang halaman atau menutup aplikasi.

## Perhitungan dan privasi

Jarak menggunakan kolom meter yang lebih presisi bila tersedia. Pace dihitung dari total waktu bergerak dibagi jarak sesi yang memiliki waktu. Pekan dihitung dari Senin sampai Minggu. Sesi tanpa GPS tetap dihitung. Rute merupakan ilustrasi dari sampel titik GPS dan dapat memperlihatkan lokasi pribadi. Tinjau sebelum dibagikan.

Grid menampilkan maksimal 320 sesi pertama. Peta setiap kota menampilkan hingga 160 rute terjauh. Ringkasan kota lain menampilkan hingga enam kota beserta satu rute terjauh per kota. Bila data kota atau sepatu kurang, aplikasi memakai grafik aktivitas pengganti. Perbandingan jarak menggunakan perkiraan garis lurus antarpusat kota. Untuk total yang dekat dengan 530,45 km, acuan yang dipakai adalah [panjang tol Jakarta–Solo menurut Databoks, April 2022](https://databoks.katadata.co.id/utilitas/statistik/24910706b78d87a/mudik-ke-solo-siapkan-rp444-ribu-untuk-tarif-tol-jakarta-solo).

Server hanya mendengarkan di 127.0.0.1. ZIP disalin sementara ke folder temp komputer selama pembacaan. Data hasil impor ada di memori hingga ganti file, sesi kedaluwarsa setelah tiga jam tanpa ekspor, atau proses berhenti. Hasil render sementara dibersihkan setelah satu jam selama server berjalan. Penutupan paksa dapat meninggalkan file sementara di folder temp. Gunakan arsip dari sumber tepercaya. Bagikan hanya paket aplikasi, tanpa ZIP akun atau folder hasil.

## Template

Aturan agregasi dan urutan slide ada di `rewind/model.mjs`. Tampilan poster dan gerak menggunakan komponen yang sama di `rewind/Film.jsx`. Warna dasar hitam #0e0e10, oranye #ff5005 dan putih #f4f2ed. Font poster memakai Archivo Black dan Barlow. Contoh di beranda adalah ilustrasi dengan data sintetis.
