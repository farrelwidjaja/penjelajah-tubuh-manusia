# Sumber aset

Semua model 3D di aplikasi ini dibuat prosedural dengan kode di `src/three/bodyParts.ts`, `src/three/geo.ts`, dan `src/three/anatomy.ts` (bola yang dibentuk ulang, tabung mengikuti kurva, dan bentuk putar). Tidak ada model 3D, gambar, atau suara dari pihak lain.

| Aset | Sumber | Lisensi |
|---|---|---|
| Model tubuh, organ, tulang, pembuluh, saraf | Dibuat dengan kode di repo ini | Sama dengan repo |
| Tekstur kulit, otot, tulang, organ | Digambar dengan kanvas di `src/three/materials.ts` | Sama dengan repo |
| Suara latar | Dibangkitkan dengan Web Audio di `src/lib/sound.ts` | Sama dengan repo |
| Ikon antarmuka | SVG buatan sendiri di `src/ui/icons.tsx` | Sama dengan repo |
| Huruf Plus Jakarta Sans | Paket `@fontsource-variable/plus-jakarta-sans`; subset latin diubah sedikit (titik huruf i dan j) | SIL Open Font License 1.1, lihat `src/assets/fonts/OFL.txt` |
| Perender cadangan tanpa WebGL | `src/three/softRenderer.ts`, dipakai ulang dari proyek Ruang Server 3D milik pemilik repo ini | Sama dengan repo |
| Gambar pratinjau `public/og.jpg` | Tangkapan layar aplikasi ini sendiri | Sama dengan repo |

Pustaka: three.js (MIT), React Three Fiber (MIT), drei (MIT), zustand (MIT), React (MIT), GSAP (lisensi "Standard No Charge" dari GreenSock).
