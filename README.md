# Pinky — Katalog Produk

Aplikasi katalog produk interaktif dengan pencarian, filter, detail produk, favorit, dan keranjang.
Data produk dan kategori diambil langsung dari [DummyJSON](https://dummyjson.com/docs/products).

## Menjalankan aplikasi

1. Pastikan komputer terhubung ke internet.
2. Buka folder proyek di Visual Studio Code.
3. Jalankan `index.html` menggunakan ekstensi Live Server.
4. Buka alamat localhost yang ditampilkan Live Server.

Vue 3 dimuat dari jsDelivr CDN, jadi tidak perlu instalasi paket atau proses build.

## Teknologi dan struktur

- **Vue 3** untuk tampilan reaktif dan interaksi katalog.
- **Fetch API** untuk produk, kategori, pencarian, dan detail dari DummyJSON.
- **CSS** dengan layout responsif untuk ponsel, tablet, dan desktop.
- `assets/js/product-api.js` memisahkan request API dari tampilan.
- `assets/js/shop-store.js` menyimpan state cart dan favorit bersama, termasuk persistensi `localStorage`.
- `assets/js/app.js` mengatur UI, filter, navigasi detail, pagination, dan kondisi request.

State bersama dibuat dengan `Vue.reactive` di satu store kecil. Pilihan ini menjaga jumlah dependensi tetap ringan untuk aplikasi satu halaman, sementara keranjang dan favorit tetap sinkron dan bertahan setelah halaman dimuat ulang.

## Fitur

- Pagination, pencarian dengan debounce, kategori dari API, dan pengurutan harga/rating.
- Pencarian, kategori, sorting, dan halaman dapat dibagikan lewat URL query.
- Halaman detail produk dengan galeri, stok, dan ulasan.
- Tambah/ubah/hapus item cart dengan batas jumlah sesuai stok.
- Favorit dan cart tersimpan di browser.
- Loading, error dengan tombol coba lagi, dan empty state.
- Navigasi mobile dan grid produk responsif.

## Screenshot

**Desktop**

![Tampilan katalog desktop](./screenshot-desktop.png)

**Mobile**

![Tampilan katalog mobile](./screenshot-mobile.png)

Keranjang pada aplikasi ini hanya simulasi lokal; checkout tidak memproses pesanan.
