# Penjelajah Tubuh Manusia 3D

Aplikasi web interaktif berbahasa Indonesia untuk menjelajahi tubuh manusia: putar model 3D, kupas lapisan dari kulit sampai saraf, klik organ untuk penjelasan bahasa sederhana, lihat animasi aliran darah, napas, pencernaan, dan sinyal saraf, lalu uji pemahaman lewat tur dan kuis.

**Coba langsung:** https://penjelajah-tubuh-manusia.vercel.app/

![Tampilan jantung dalam mode tembus pandang beserta panel penjelasannya](public/og.jpg)

## Fitur

- Model tubuh 3D yang bisa diputar, diperbesar, dan digeser, dengan tombol perbesar, perkecil, kembalikan tampilan, dan putar otomatis.
- Enam lapisan yang bisa dikupas atau dinyalakan sendiri-sendiri: kulit, otot, tulang, organ dalam, pembuluh darah, dan saraf, ditambah mode tembus pandang (X-ray). Setiap lapisan menampilkan keadaannya (tampak, tertutup, tembus pandang, atau mati) supaya penggeser, kotak centang, dan model selalu sama.
- 20 bagian tubuh yang bisa diklik: otak, mata, kelenjar tiroid, jantung, paru-paru, diafragma, hati, lambung, limpa, pankreas, ginjal, usus halus, usus besar, kandung kemih, tulang tengkorak, tulang rusuk, tulang belakang, tulang paha, otot bisep, dan kulit.
- Panel tiap organ: fungsi, perumpamaan sehari-hari, cara kerja, angka nyata, fakta unik, dan tanda bila organ bermasalah (bahan belajar, bukan nasihat medis).
- Delapan sistem tubuh: rangka, otot, saraf, peredaran darah, pernapasan, pencernaan, kemih, dan endokrin, lengkap dengan animasi detak jantung (istirahat, jalan, lari), napas dalam dan tahan napas, perjalanan makanan, serta gerak refleks saat menyentuh benda panas.
- Tur terpandu 8 pemberhentian, kuis 12 soal dengan umpan balik, pencarian yang memaafkan salah ketik, daftar organ, kartu konsep, dan glosarium.
- Pengaturan suara latar (mati bawaan), kualitas grafis, label nama organ, putar otomatis, dan kurangi gerakan. Skor kuis, pengaturan, dan pilihan di layar sambutan hanya disimpan di perangkat (localStorage dan cookie).
- Bila perangkat tidak bisa menampilkan WebGL, model tetap tampil lewat perender gambar sederhana.

## Teknologi

- React 19, TypeScript, Vite
- three.js lewat React Three Fiber dan drei
- GSAP untuk kamera terbang
- zustand untuk keadaan aplikasi
- Model tubuh dibuat prosedural dengan kode (lihat `ASSETS.md`)
- Tanpa server, tanpa database, tanpa login

## Menjalankan di komputer

```bash
npm install
npm run dev      # server pengembangan
npm test         # uji data, teks, kuis, dan pencarian
npm run build    # hasil produksi di folder dist
```

Tambahkan `?uji3d` di alamat untuk memaksa perender gambar sederhana, misalnya saat memeriksa tampilan di browser tanpa WebGL.

## Struktur

```
src/
  data/       organ, sistem, tur, kuis, konsep, glosarium
  three/      model tubuh, bahan, kamera, label, animasi, perender cadangan
  ui/         panel, menu, pencarian, tur, kuis, pengaturan
  state/      keadaan aplikasi dan aksi
  lib/        pencarian toleran salah ketik, penyimpanan, suara, teks
public/       ikon, gambar pratinjau, dan halaman 404
tests/        uji data dan pencarian
```

## Catatan isi

Angka diambil dari buku ajar anatomi dan fisiologi umum. Bila sumber berbeda-beda, angka ditulis sebagai kisaran dengan kata "sekitar". Isi aplikasi adalah bahan belajar dan bukan pengganti nasihat tenaga kesehatan.
