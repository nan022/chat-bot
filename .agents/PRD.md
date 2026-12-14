# PRD: Cetbot

Chatbot AI open source dengan tampilan isometrik. Pemilik repo bisa memakai provider AI apa saja yang API-nya kompatibel dengan OpenAI.

- **Status:** prototipe yang berjalan. Fitur inti sudah dites end-to-end di browser.
- **Stack:** Next.js 16.5 (App Router), React 19, AI SDK v7, ai-elements (shadcn/ui versi Base UI), Streamdown, Tailwind CSS v4.
- **Pembaca dokumen ini:** kontributor dan agen AI yang mengerjakan repo ini. Baca juga `AGENTS.md`: versi Next.js di sini punya breaking change, jadi cek docs di `node_modules/next/dist/docs/` sebelum menulis kode Next.js.

---

## 1. Masalah dan tujuan

Banyak contoh chatbot terikat ke satu provider (biasanya OpenAI atau Vercel AI Gateway). Orang yang ingin memakai Groq, OpenRouter, DeepSeek, Novita, Gemini, atau model lokal (Ollama, LM Studio) harus mengubah kode.

**Tujuan:**
1. Siapa pun bisa menjalankan chatbot ini dengan provider pilihannya cukup lewat 3 variabel env, tanpa mengubah kode.
2. Pengalaman chat yang lengkap untuk kebutuhan developer: jawaban streaming, markdown, blok kode yang bisa disalin dan diunduh, upload file kode.
3. Identitas visual yang khas (isometrik), rapi di desktop dan mobile, dengan light dan dark mode.

**Bukan tujuan (saat ini):** akun pengguna, riwayat chat tersimpan, multi-percakapan, billing.

## 2. Pengguna

| Pengguna | Kebutuhan |
|---|---|
| Developer yang men-deploy sendiri | Clone, isi `.env`, jalan. Bebas memilih provider dan model. |
| Pengguna akhir chatbot | Bertanya, terutama soal kode, mendapat jawaban yang mudah dibaca dan kodenya mudah dipakai. |
| Kontributor open source | Kode yang mudah dipahami, komponen ikut pola ai-elements. |

## 3. Fitur dan status

Status: **Selesai** = sudah dites end-to-end di browser. **Sebagian** = jalan tapi ada batasan yang diketahui.

| # | Fitur | Status | Catatan |
|---|---|---|---|
| F1 | Chat streaming dengan model AI | Selesai | `POST /api/chat`, `useChat` dari `@ai-sdk/react`. |
| F2 | Provider bebas (OpenAI-compatible) | Selesai | `AI_BASE_URL`, `AI_API_KEY` (opsional), `AI_MODEL`. Lihat §5. |
| F3 | Render markdown dan kode | Selesai | `MessageResponse` (Streamdown + plugin code, math, mermaid, cjk). |
| F4 | Salin dan download blok kode | Selesai | Toolbar Streamdown. Nama file unduhan `kode.<ekstensi>`. |
| F5 | Proses berpikir (reasoning) | Selesai | Hanya label "Thinking..." / "Thought for N seconds" yang tampil. Isinya terbuka kalau label diklik. |
| F6 | Upload file teks dan kode | Selesai | Maks 5 file per pesan, 2 MB per file. Isinya disisipkan sebagai teks di server. |
| F7 | Upload gambar | Sebagian | Dikirim apa adanya ke model. Hanya jalan kalau `AI_MODEL` mendukung vision; kalau tidak, muncul error dengan tombol "Coba lagi". Belum dites dengan model vision. |
| F8 | Aksi pesan | Selesai | Salin jawaban, buat ulang jawaban terakhir, stop saat streaming, "Chat baru". |
| F9 | Empty state dan contoh pertanyaan | Selesai | 3 contoh pertanyaan, bisa di-scroll horizontal di mobile. |
| F10 | Penanganan error | Selesai | Pesan error + "Coba lagi". Env yang kurang dilaporkan dengan nama variabelnya. |
| F11 | Light dan dark mode | Selesai | `next-themes`, toggle di navbar, default mengikuti sistem. |
| F12 | Responsive | Selesai | Dicek di 1280px dan 390px tanpa overflow horizontal. |

### Kriteria penerimaan per fitur

- **F2:** mengganti provider cukup dengan mengubah `.env` lalu restart server. Kalau `AI_BASE_URL` atau `AI_MODEL` kosong, API menjawab HTTP 500 dengan pesan yang menyebut variabel mana yang kurang.
- **F4:** klik Salin mengisi clipboard dengan isi kode persis. Klik Download menghasilkan file dengan ekstensi sesuai bahasa kode. Tombol Salin nonaktif selama jawaban masih di-stream (`isAnimating`), supaya kode yang belum lengkap tidak tersalin.
- **F5:** selama model berpikir, tinggi blok reasoning tetap satu baris label.
- **F6:** file kode (`.py .go .ts .js .md .csv .json .sql` dan lain-lain, lihat `ACCEPT` di `components/ChatBot.tsx`) diterima walaupun MIME type-nya kosong. File yang dipilih tampil sebagai chip yang bisa dihapus sebelum dikirim. Model bisa membaca isinya.
- **F6, file ditolak:** PDF, Word, file di atas 2 MB, atau lebih dari 5 file ditolak dengan pesan berbahasa Indonesia di bawah input.

## 4. Arsitektur

```
Browser                                   Server (Next.js route handler)          Provider
components/ChatBot.tsx  --POST-->  app/api/chat/route.ts  --OpenAI API-->  AI_BASE_URL
  useChat()                          inlineTextFiles()                       /chat/completions
  ai-elements UI                     convertToModelMessages()
                     <--UI message stream (SSE)--  streamText + sendReasoning
```

| File | Peran |
|---|---|
| `app/api/chat/route.ts` | Validasi env, ubah file teks menjadi teks, `streamText` via `@ai-sdk/openai-compatible`, stream ke UI termasuk reasoning. |
| `components/ChatBot.tsx` | Seluruh UI chat: percakapan, input, lampiran, aksi pesan. |
| `components/IsoCube.tsx` | Logo kubus isometrik, dipakai di navbar dan chat. |
| `components/ai-elements/*` | Komponen dari registry ai-elements. Sudah di-patch untuk Base UI (lihat §7). |
| `app/globals.css` | Token tema, utility isometrik, `@source` untuk Streamdown. |
| `app/layout.tsx`, `components/NavigationMenu.tsx` | Header dan navbar isometrik. |

**Keputusan desain:**
- **Satu jalur provider (OpenAI-compatible), tanpa package per provider.** Hampir semua provider dan server lokal menyediakan endpoint ini, jadi satu konfigurasi mencakup semuanya.
- **File teks disisipkan sebagai teks di server**, bukan dikirim sebagai file part, karena kebanyakan endpoint OpenAI-compatible hanya menerima gambar sebagai file.
- **Tidak ada penyimpanan.** Percakapan hanya ada di state browser dan hilang saat halaman di-refresh.

## 5. Konfigurasi

Salin `.env.example` ke `.env.local`:

| Variabel | Wajib | Keterangan |
|---|---|---|
| `AI_BASE_URL` | Ya | Base URL API OpenAI-compatible, misalnya `https://api.groq.com/openai/v1`. |
| `AI_MODEL` | Ya | ID model di provider tersebut. |
| `AI_API_KEY` | Tidak | Kosongkan untuk server lokal (Ollama, LM Studio). |

`.env.example` berisi contoh base URL untuk OpenAI, OpenRouter, Groq, DeepSeek, Novita, Gemini, Ollama, dan LM Studio. Nama model di sana hanya contoh; cek daftar model terbaru di masing-masing provider.

## 6. Sistem desain: isometrik

Identitas visualnya adalah "blok extruded": tepi solid dari bayangan bertingkat tanpa blur, seolah elemen punya ketebalan.

| Token / utility | Kegunaan |
|---|---|
| `--iso-accent: #175262` | Warna merek. Dipakai hanya di kubus dan tombol kirim. |
| `--iso-accent-fg: #ffffff` | Teks/ikon di atas aksen (kontras sekitar 8.7:1). |
| `--iso-edge` | Warna tepi blok. Gelap di light mode, abu-abu di dark mode. |
| `iso-block` | Blok besar (panel chat, popup menu), extrusion 6px. |
| `iso-block-sm` | Blok kecil (tombol, chip, gelembung user, blok kode, input), extrusion 3px. |
| `iso-press` | Blok "tenggelam" saat ditekan. |
| `iso-tab` | Item nav: datar saat diam, naik jadi blok saat hover, terbuka, atau halaman aktif. |
| `iso-grid` | Grid isometrik 30°/150° di latar halaman chat. |

**Aturan:**
- Warna selalu dari token tema; jangan hardcode warna di komponen supaya dark mode otomatis ikut.
- Aksen #175262 hanya untuk momen utama. Jangan disebar ke elemen lain.
- Animasi mengikuti `prefers-reduced-motion`.
- Elemen interaktif yang ikonnya saja wajib punya `aria-label`.

## 7. Batasan dan utang teknis yang diketahui

1. **ai-elements ditulis untuk Radix, project ini memakai Base UI.** Sudah di-patch: `TooltipTrigger` memakai prop `render` (di `message.tsx`, `prompt-input.tsx`, `artifact.tsx`), dan `matchesAccept` di `prompt-input.tsx` mendukung pola ekstensi. `npx tsc --noEmit` masih menunjukkan error di komponen ai-elements yang belum dipakai chatbot (misalnya `openDelay`/`closeDelay`, `context.tsx`, `plan.tsx`). Saat memakai komponen ai-elements baru, cek dulu kompatibilitasnya dengan Base UI.
2. **Tailwind v4 tidak memindai `node_modules`.** Library yang membawa class Tailwind sendiri (seperti Streamdown) butuh baris `@source` di `globals.css`. Kalau lupa, tombol atau elemennya tidak punya style.
3. **PDF dan Word belum didukung.** Butuh ekstraksi teks di server.
4. **Riwayat chat tidak tersimpan.**
5. **Tidak ada rate limit atau autentikasi di `/api/chat`.** Siapa pun yang bisa membuka situs bisa memakai API key pemilik deployment. Ini penting untuk deployment publik.

## 8. Di luar cakupan chatbot

Repo ini juga berisi scaffold dari latihan sebelumnya yang belum terhubung dengan chatbot:
- `app/(auth)/login`, `app/(auth)/register`, `app/actions/auth.ts`: form signup dengan validasi; penyimpanan user belum dibuat.
- `app/blog`: halaman daftar blog.
- Link navbar **Contact** dan ketiga item **Products** mengarah ke `/docs`, yang belum ada (404).

## 9. Pertanyaan terbuka

Butuh keputusan dari pemilik repo:

1. **Nama produk:** header memakai "Cetbot App", panel chat memakai "Cet Bot". Mana yang resmi?
2. **Lisensi open source:** belum ada file `LICENSE`.
3. **Deployment publik:** perlu rate limit, autentikasi, atau "bawa API key sendiri" sebelum dirilis publik? (lihat §7.5)
4. **Navbar dan scaffold lama:** halaman auth, blog, dan link `/docs` dipertahankan, disambungkan ke chatbot, atau dihapus?
5. **Bahasa UI:** tetap bahasa Indonesia, atau perlu dukungan bahasa Inggris untuk audiens open source? Label reasoning saat ini masih bahasa Inggris.
6. **`.gitignore`:** pola `.env*` juga mengabaikan `.env.example`. Tambahkan `!.env.example` supaya file contoh ikut ter-commit.
7. **README** masih bawaan `create-next-app` dan belum menjelaskan cara setup chatbot.

## 10. Kandidat pekerjaan berikutnya

Belum diprioritaskan, urutan bebas:
- Rate limit sederhana di `/api/chat` (berkaitan dengan pertanyaan 3).
- README berisi cara setup dan contoh provider.
- Dukungan PDF lewat ekstraksi teks di server.
- Riwayat chat di `localStorage`.
- Uji upload gambar dengan model vision.
