# Kantin Sudut Rasa Polsri

Website pemesanan makanan untuk kantin Politeknik Negeri Sriwijaya (Polsri), Palembang. Pembeli memilih menu dari beberapa warung sekaligus, checkout, lalu memantau status pesanan sampai siap diambil di kantin atau diantar ke meja atau ruang kuliah. Data toko, menu, dan pesanan disimpan di Cloud Firestore, jadi perubahan dari penjual langsung muncul di halaman pembeli tanpa perlu memuat ulang.

Halaman pembeli bisa dilihat online di https://kantin-sudut-rasa-polsri.vercel.app

Lokasi: area kantin kampus Politeknik Negeri Sriwijaya, 2P8J+RX5, Bukit Lama, Kec. Ilir Barat I, Kota Palembang, Sumatera Selatan. Admin kantin: 0831-7808-9019 (WhatsApp).

## Isi repository

| File | Fungsi |
|---|---|
| `index.html` | Halaman pembeli: daftar toko, menu, keranjang, checkout, lacak pesanan, dan kotak tanya-jawab sederhana. Logika utamanya ada di `<script type="module">` di bagian bawah file. |
| `firebase-config.js` | Konfigurasi proyek Firebase (`window.FIREBASE_CONFIG`) dan pengaturan kantin (`window.KANTIN`): nama kantin, nomor WhatsApp pengelola, dan daftar voucher. |
| `tiket.js`, `tiket.css` | Tiket pesanan dengan barcode Code 39 dari nomor pesanan. Dipakai bersama oleh halaman pembeli, penjual, dan kasir. |
| `elemen.js`, `elemen.css` | Tambahan di halaman pembeli: tiga menu dengan rating tertinggi, pencarian di bagian atas, hitung mundur jam tutup kantin, tombol Acak Menu, dan tombol kembali ke atas. |
| `index.css`, `tema.css` | Gaya dasar halaman dan tema merah Kantin Polsri (font Hind dan Lobster Two dari Google Fonts). `tema.css` juga dipakai `penjual.html`. |
| `pembeli.css` | Tampilan halaman pembeli: header putih, bagian atas krem dengan foto kantin, bagian Lokasi, dan potongan tiket di Cara Pesan. Dimuat terakhir dan hanya oleh `index.html`, jadi halaman penjual tidak ikut berubah. |
| `poto1.jpeg` | Foto area makan kantin, dipakai di bagian atas halaman pembeli. |
| `firestore (2).rules` | Aturan keamanan Cloud Firestore. |
| `server.py` | Server lokal untuk mencoba website di komputer sendiri atau dari HP. |

## Belum ada di repository

Per commit `02b10dd`, `index.html` dan `server.py` merujuk ke file berikut yang belum di-upload:

- `penjual.html`, `penjual.css`, `animasi-penjual.js` (halaman daftar dan masuk penjual)
- `kasir.html`, `admin.html`, `staf.css`, `staf.js` (halaman masuk kasir dan admin)
- `animasi.js` (dimuat oleh `index.html`)
- `PANDUAN.md` (disebut di banner peringatan Firebase)

Selama file tersebut belum ada, yang bisa dicoba hanya halaman pembeli. Tautan Jadi Penjual, Masuk Kasir, dan Masuk Admin akan berakhir di 404.

## Menjalankan di komputer

Butuh Python 3.7 atau lebih baru (hanya library bawaan) dan koneksi internet, karena Firebase SDK dan font dimuat dari CDN.

```
python server.py
```

Server berjalan di `http://localhost:8000` dan langsung membuka `index.html` di browser. Pilihan lain:

```
python server.py --lan          # bisa dibuka dari HP yang terhubung ke Wi-Fi yang sama
python server.py --port 8080    # ganti port kalau 8000 sudah dipakai
python server.py --no-browser   # jangan buka browser otomatis
```

Dengan `--lan`, terminal menampilkan alamat yang bisa diketik di HP, misalnya `http://<IP-komputer>:8000/index.html`.

`server.py` hanya melayani file yang terdaftar di `FILE_PUBLIK`, sehingga `server.py` dan file rules tidak bisa diunduh lewat browser. Semua respons dikirim dengan header `Cache-Control: no-store`, jadi hasil edit langsung terlihat setelah halaman dimuat ulang.

## Memakai proyek Firebase sendiri

`firebase-config.js` sudah berisi konfigurasi proyek `kantin-sudut-rasa`. Kalau mau memakai proyek Firebase lain:

1. Buat proyek di Firebase Console, lalu aktifkan Cloud Firestore dan Authentication dengan metode Email/Password (dipakai penjual saat mendaftar).
2. Ganti isi `window.FIREBASE_CONFIG` di `firebase-config.js` dengan konfigurasi web app dari proyek tersebut. Kalau `apiKey` kosong atau diawali `ISI`, halaman pembeli menampilkan banner "Firebase belum diatur".
3. Salin isi `firestore (2).rules` ke tab Rules di Cloud Firestore, lalu klik Publish.
4. Buat admin pertama secara manual di Firebase Console: dokumen `roles/{UID}` berisi `role: "admin"` dan `active: true`, dengan UID dari akun yang sudah dibuat di Authentication. Setelah itu admin bisa menambah akun kasir dari website.
5. Ganti `waNumber` di `window.KANTIN` dengan nomor WhatsApp pengelola kantin (format `62...`).

## Koleksi Firestore

| Koleksi | Isi | Yang boleh mengubah |
|---|---|---|
| `stores` | Data toko. ID dokumen sama dengan UID penjual. | Penjual pemilik toko. Admin hanya boleh mengubah field `open` atau menghapus toko. |
| `products` | Menu, terhubung ke toko lewat `storeId`. | Penjual pemilik menu. Admin hanya boleh mengubah field `available` atau menghapus menu. |
| `orders` | Pesanan. ID dokumen sama dengan nomor pesanan. | Pembeli membuat pesanan baru (selalu berstatus belum bayar). Penjual mengubah `status` dan `paid`. Kasir menandai lunas atas namanya sendiri. Admin membatalkan pesanan yang belum dibayar. Tidak ada yang bisa menghapus. |
| `blocked` | Toko yang diblokir. ID dokumen sama dengan ID toko. | Admin. |
| `roles` | Peran staf (`admin` atau `kasir`) per UID. | Admin, dan hanya untuk akun kasir. |

## Alur pesanan

1. Pembeli memasukkan menu ke keranjang. Keranjang disimpan di `localStorage`, jadi isinya tetap ada walaupun tab ditutup.
2. Saat checkout, isi keranjang dipisah per toko. Tiap toko menerima pesanan sendiri dengan nomor berformat `KS-` diikuti 6 karakter acak. Setelah pesanan tersimpan, tab baru membuka WhatsApp admin (`window.KANTIN.waNumber`) dengan rincian pesanan yang sudah terisi. Tab itu dibuka saat tombol Pesan Sekarang ditekan supaya tidak diblokir browser, lalu ditutup lagi kalau pesanan gagal tersimpan.
3. Status pesanan disimpan sebagai angka: 0 Diterima, 1 Sedang Dimasak, 2 Siap Diambil / Diantar, 3 Selesai, dan -1 Dibatalkan. Halaman pembeli memantau perubahan status secara langsung lewat `onSnapshot`.
4. Pembeli bisa membuka Pesanan Saya atau memasukkan nomor pesanan untuk melacaknya, lalu menampilkan tiket berbarcode.
