---
title: Mengapa primitif bisnis
description: Tim Node terus mengimplementasikan ulang money dan session. Inilah alasan Eristack ada.
date: 2026-08-01
author: Eristack
---

Stack enterprise di Java dan C# tumbuh dengan library bersama untuk money, identitas, dan nomor dokumen. Tim TypeScript masih membangun ulang bagian-bagian itu — sering dengan ketidakcocokan halus antar layanan.

Eristack adalah taruhan bahwa **package kecil dan jujur** mengalahkan platform opinionated lain.

## Apa yang kami maksud dengan primitif

Primitif adalah library yang:

1. Memiliki satu konsep domain dari ujung ke ujung
2. Menolak memiliki koneksi database, UI, atau pemuat env Anda
3. Mendokumentasikan kontrak seteliti kodenya

`@eristack/primitives/money` adalah contoh yang bagus: amount string-first, aritmetika satu mata uang, alokasi yang selalu berjumlah benar. Ini tidak mengirim produk invoicing.

## Selanjutnya

Kami akan terus mempublikasikan building block yang benar-benar kami pakai di produk Erista — session auth, kredensial sebagai anak dari users, dan lainnya — dengan aturan injeksi dan disiplin rilis yang sama.