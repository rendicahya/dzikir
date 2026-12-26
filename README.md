# Dzikir Pagi & Petang

Web app (Svelte 5 + Vite, frontend-only) untuk membaca dzikir pagi dan petang.

## Fitur

- Satu bacaan per halaman, diawali ta'awudz, dengan progress bar dan judul serta jumlah bacaan di bagian atas
- Pindah halaman dengan tombol, swipe, atau tombol panah keyboard
- Penghitung untuk bacaan yang diulang: tombol Berikutnya/swipe menambah hitungan dulu sampai target, baru pindah ke bacaan berikutnya
- Teks Arab dengan font Mushaf Standar Indonesia (LPMQ), transliterasi, arti, serta teks hadits/ayat sumbernya
- Audio untuk semua bacaan: murattal ayat Al-Qur'an dan rekaman dzikir Hisnul Muslim
- Putar otomatis: audio diulang sesuai jumlah bacaan sambil menghitung, lalu lanjut ke bacaan berikutnya. Bacaan di atas 10× diputar sekali lalu menunggu dihitung sendiri; bacaan tanpa audio dilewati dan disebutkan di halaman selesai
- Transliterasi dan arti bisa disembunyikan di Pengaturan
- Bagikan bacaan sebagai kartu gambar 9:16 (1080×1920) yang pas untuk Instagram Story, termasuk kartu "selesai" setelah dzikir rampung
- Melanjutkan otomatis dari bacaan dan hitungan terakhir saat sesi dibuka lagi (berlaku 10 jam), dengan pilihan mulai dari awal
- Daftar bacaan (ketuk penunjuk "3 / 20") untuk melompat ke bacaan mana pun, lengkap dengan status selesai dan hitungan
- Getar saat menghitung dan layar tetap menyala selama membaca (bisa dimatikan di Pengaturan, bila didukung perangkat)
- Pengingat harian dzikir pagi dan petang dengan jam yang bisa diatur: lewat push notification (di iPhone/iPad app harus dipasang ke Layar Utama dulu)
- Beranda bergambar pemandangan pagi dan petang yang digambar dengan SVG, dengan burung, awan, dan daun yang bergerak, serta QS. Al-Ahzab: 41–42
- Tanggal Masehi dan Hijriah (Umm al-Qura) di beranda, dengan koreksi ±2 hari di Pengaturan agar sesuai kalender setempat
- Zoom teks, mode terang/gelap, dan layar penuh
- PWA: dapat dipasang di HP/desktop dan berjalan offline, dengan ajakan memasang di beranda (di iPhone/iPad berupa petunjuk langkahnya)

## Pengembangan

```sh
npm install
npm run dev      # server pengembangan
npm run check    # type check (app dan Worker)
npm test         # unit test
npm run build    # build ke dist/
```

Deploy otomatis ke GitHub Pages setiap push ke `main` (`.github/workflows/deploy.yml`).

## Push notification (Cloudflare Worker)

Kode ada di `worker/`. Worker `dzikir-push` menyimpan langganan push beserta jam pengingat pagi dan petang (dalam menit UTC) di database D1 `dzikir-push`, lalu cron tiap menit (`* * * * *`) mengirim notifikasi ke langganan yang jamnya tiba. Langganan yang sudah tidak berlaku (404/410) dihapus otomatis. App mengirim ulang jamnya saat diubah di Pengaturan atau saat offset UTC perangkat berubah (`src/lib/push.svelte.ts`). Saat satu sesi selesai dibaca, app melapor ke `/done` dan pengingat sesi itu dilewati sampai hari dzikir berakhir (pukul 03.00). Notifikasi ditangani oleh `public/push-sw.js` yang dimuat ke service worker.

Worker ikut di-deploy oleh GitHub Actions pada setiap push ke `main` jika secret repositori `CLOUDFLARE_API_TOKEN` (template token "Edit Cloudflare Workers") dan `CLOUDFLARE_ACCOUNT_ID` sudah diatur. Tanpa secret itu, langkah tersebut dilewati dengan peringatan.

```sh
npx wrangler login     # sekali saja
npm run worker:schema  # buat tabel D1 (worker/schema.sql)
npm run worker:deploy  # deploy Worker manual
npm run worker:dev     # coba lokal; cron dipicu lewat /__scheduled?cron=*+*+*+*+*
```

Kunci publik VAPID ada di `src/lib/push-config.ts`. Kunci privatnya disimpan sebagai secret `VAPID_PRIVATE_JWK` (`npx wrangler secret put VAPID_PRIVATE_JWK -c worker/wrangler.jsonc`). Jika kunci diganti, semua pengguna harus mengaktifkan ulang notifikasi.

## Data bacaan

Bacaan disimpan di `src/data/pagi.json` dan `src/data/petang.json`, satu objek per halaman, urut sesuai tampilan:

| Field         | Keterangan                                                   |
| ------------- | ------------------------------------------------------------ |
| `id`          | Nomor urut                                                   |
| `title`       | Judul di bagian atas halaman, mis. "Surat Al-Ikhlas"         |
| `repeat`      | Target penghitung (angka); `1` = tanpa penghitung            |
| `repeatLabel` | Keterangan jumlah bacaan, mis. "Dibaca 3×"                   |
| `arabic`      | Teks Arab (`٠` sebagai tanda jeda)                           |
| `audio`       | (opsional) Nama file di `public/audio/` yang diputar berurutan |
| `latin`       | Transliterasi                                                |
| `translation` | Arti                                                         |
| `source`      | Rujukan singkat, mis. `HR. Muslim no. 2723`                  |
| `hadith`      | Teks hadits/ayat sumber bacaan, satu paragraf per elemen     |
| `note`        | (opsional) Catatan                                           |
| `benefit`     | (opsional) Keutamaan                                         |

Tipe TypeScript-nya ada di `src/lib/types.ts`.

## Gambar

Pemandangan di beranda, latar halaman bacaan, dan kartu bagikan semuanya digambar dengan SVG beranimasi di `src/lib/Scene.svelte`, tanpa file gambar. Jalankan `npm run images` untuk membuat ulang ikon PNG dari `public/favicon.svg`. `public/og.jpg` (1200×630) adalah gambar pratinjau saat tautan app dibagikan.

## Audio

- Bacaan ayat Al-Qur'an (ta'awudz, Ayat Kursi, Al-Ikhlas, Al-Falaq, An-Nas): murattal Mishary Rashid Alafasy (64 kbps) dari [everyayah.com](https://everyayah.com), disimpan per ayat.
- Dzikir dan doa lainnya: audio Hisnul Muslim dari [hisnmuslim.com](https://www.hisnmuslim.com) (file `hm*.mp3`). Keterangan lisan di akhir rekaman ("tiga kali", "jika sore membaca …") dipotong agar audio sama dengan teks.
- Lafal petang *Amsainā wa amsal-mulku lillāh* dan *Allāhumma innī amsaitu usyhiduka*: rekaman dari [me-azkar-web](https://github.com/thenasihun/me-azkar-web) (file `me*.mp3`), karena rekaman Hisnul Muslim hanya berisi lafal pagi. Nama qarinya tidak dicantumkan di sumbernya.

Semua file ada di `public/audio/`. Jalankan `npm run audio` untuk mengunduh ulang file yang belum ada (selain klip Al-Qur'an butuh `ffmpeg`).

## PWA

App dapat dipasang (install) dan berjalan offline. Service worker dibuat oleh `vite-plugin-pwa` saat build dan menyimpan seluruh aset (termasuk audio) di cache; pembaruan dipasang otomatis. Manifest ada di `public/manifest.webmanifest`.

## Font

Teks Arab menggunakan **LPMQ Isep Misbah**, font Mushaf Standar Indonesia dari Lajnah Pentashihan Mushaf Al-Qur'an, Kementerian Agama RI.
