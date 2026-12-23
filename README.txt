KIMZ REMOTE SYSTEM - DEMO BERBAGI LAYAR DENGAN PERSETUJUAN

Isi:
- public/index.html     = KIMZ REMOTE (perangkat yang melihat layar)
- public/connect.html   = KIMZ CONNECT (pemilik perangkat yang membagikan layar)
- server.js             = server pairing + WebSocket signaling
- package.json          = dependensi dan perintah start

CATATAN PENTING:
1. Ini hanya untuk pairing dan berbagi layar yang dimulai serta disetujui secara eksplisit oleh pemilik perangkat.
2. Tidak ada kendali tersembunyi, akses file, kamera, mikrofon, atau pengambilan data.
3. Server menyimpan kode dan status sesi sementara di memori. Restart server akan menghapus sesi.
4. WebRTC menggunakan STUN publik. Beberapa jaringan/NAT mungkin memerlukan TURN server agar koneksi berhasil.
5. Gunakan HTTPS saat deploy. Browser membatasi screen capture ke secure contexts.
6. Kode 6 digit adalah demo; untuk penggunaan nyata, tambahkan rate limiting, autentikasi, dan proteksi abuse.
7. Untuk Render: Build Command kosong/tidak diperlukan; Start Command: npm start.
