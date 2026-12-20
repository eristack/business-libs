---
title: Kredensial bukan users
description: Mengapa jwt-auth menyimpan username dan hash password di tabel anak — bukan sebagai tabel users Anda.
date: 2026-08-10
author: Eristack
---

Aplikasi sudah punya tabel `users`: nama tampilan, tenant, role, ID billing. Library auth yang menciptakan tabel `users` lain membuat sumber kebenaran kedua.

`@eristack/access/jwt-auth` menyimpan materi login di **`jwt_auth_credentials`**, di-key oleh `subject` — id user Anda yang sudah ada.

## Alurnya

1. Aplikasi Anda menyisipkan baris ke `users`
2. Anda memanggil `registerCredentials({ subject: user.id, username, password })`
3. `login` memverifikasi hash dan menerbitkan token untuk subject itu

Alur SSO dan magic-link melewati kredensial sepenuhnya dan memanggil `issueTokens` setelah verifikasi Anda sendiri.

## Mengapa ini penting

Kredensial menjadi **kapabilitas** yang melekat pada orang, bukan orangnya sendiri. Nonaktifkan login tanpa menghapus user. Ganti auth password dengan SSO nanti tanpa menulis ulang identitas.