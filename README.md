# Stockity AI Analyzer

Platform analisis trading CFD berbasis web untuk membantu trader mengidentifikasi peluang **BUY**, **SELL**, atau **WAIT** secara objektif berdasarkan struktur harga, indikator teknikal matematis, zona Entry/Stop Loss/Take Profit, serta penjelasan AI opsional.

> **Disclaimer**: Stockity AI Analyzer adalah *trading analysis assistant*, bukan bot eksekusi transaksi dan bukan penasihat keuangan. Skor Konfirmasi (`0–100`) mencerminkan kualitas keselarasan indikator teknikal, bukan jaminan probabilitas profit.

---

## Fitur Utama

1. **Dashboard** — Ringkasan market aktif, distribusi sinyal `BUY` / `SELL` / `WAIT`, daftar instrumen CFD, Watchlist, dan Recent Analysis.
2. **Market Analyzer** — Candlestick chart interaktif (TradingView Lightweight Charts v5), pencarian instrumen, filter kategori (`Forex`, `Crypto`, `Commodities`, `Indices`, `Stocks`), timeframe `1m` hingga `1d`, volume, EMA 20/50/200, Bollinger Bands `(20, 2)`, level Support & Resistance, serta garis Entry/SL/TP.
3. **Technical Analysis & Signal Engine (TypeScript)** — Perhitungan matematis murni tanpa ketergantungan AI:
   - `calculateEMA()` (20, 50, 200)
   - `calculateRSI()` (14, Wilder smoothing)
   - `calculateMACD()` (12, 26, 9)
   - `calculateBollingerBands()` (20, 2)
   - `calculateATR()` (14, Wilder smoothing)
   - `detectTrend()` (EMA stack + swing structure)
   - `detectSupportResistance()` (fractal pivot clustering)
   - `detectCandleConfirmation()` (Engulfing, Pin Bar/Hammer, Shooting Star, Momentum Candle)
   - `generateSignal()` (BUY / SELL / WAIT, Entry Zone, Stop Loss, TP1, TP2, Risk/Reward, Position Sizing, dan kondisi pembatalan sinyal)
4. **Market Data Engine (Demo & Live Mode)**:
   - **DEMO MODE**: Dataset historis statis deterministik berlabel `SIMULATED DATA`.
   - **LIVE MODE**: Integrasi REST API resmi (**Twelve Data API**) melalui backend Express (`/api/market/candles`) dengan validasi OHLCV, validasi timestamp, dan mekanisme retry. LIVE MODE otomatis dinonaktifkan sebelum `TWELVE_DATA_API_KEY` dikonfigurasi di server.
5. **AI Integration Opsional (OpenAI API)** — Berjalan di backend (`/api/analysis/ai`) hanya untuk menjelaskan kondisi market, alasan sinyal, skenario bullish/bearish, dan risiko berdasarkan output Technical Analysis Engine. Jika `OPENAI_API_KEY` belum diisi, seluruh aplikasi tetap berjalan penuh.
6. **Watchlist & Signal History (`localStorage`)** — Penyimpanan instrumen favorit dan histori sinyal di browser untuk MVP tanpa database, dilengkapi fitur evaluasi hasil terhadap harga terbaru.

---

## Arsitektur & Penyesuaian Teknologi

Workspace ini menggunakan **React 19 + TypeScript + Vite + Tailwind CSS v4 + Express (`server.ts`)** agar kompatibel dengan runtime server tunggal pada port `3000` dan siap di-deploy ke **Vercel** maupun Node.js server. Route handler backend (`/api/market/*`, `/api/analysis/*`) diimplementasikan menggunakan Express di `server.ts` menggantikan Next.js Route Handlers dengan kontrak API yang sama, sehingga tidak memerlukan dependency tambahan atau framework duplikat.

---

## Daftar Dependency & Kegunaannya

| Package | Kegunaan |
| :--- | :--- |
| `react`, `react-dom` | UI library utama |
| `lightweight-charts` | Rendering candlestick chart, EMA, Bollinger Bands, volume, dan price lines Entry/SL/TP |
| `lucide-react` | Ikon UI minimalis |
| `express`, `dotenv` | Server backend API proxy (menjaga API key tetap di server) dan rate limiting |
| `tailwindcss`, `@tailwindcss/vite` | Styling dark trading terminal & responsive mobile/desktop layout |
| `typescript`, `tsx`, `vite` | Type-checking, dev server, build pipeline, dan eksekusi unit test |

---

## Cara Menjalankan di VS Code (Lokal)

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Salin file environment**:
   ```bash
   cp .env.example .env
   ```
   *(Opsional)* Isi `TWELVE_DATA_API_KEY` untuk mengaktifkan LIVE MODE dan `OPENAI_API_KEY` untuk penjelasan AI. Tanpa keduanya, aplikasi langsung berjalan dalam **DEMO MODE (SIMULATED DATA)**.
3. **Jalankan server development**:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.
4. **Jalankan Unit Test Indikator & Signal Engine**:
   ```bash
   npm test
   ```
5. **Type-check & Build Produksi**:
   ```bash
   npm run lint
   npm run build
   ```

---

## Panduan Menghubungkan Market Data (LIVE MODE)

1. Daftar akun gratis di [Twelve Data](https://twelvedata.com/) dan salin API Key resmi Anda.
2. Tambahkan ke file `.env` (atau Environment Variables di Vercel):
   ```env
   TWELVE_DATA_API_KEY=your_api_key_here
   ```
3. Restart server, lalu buka halaman **Settings** di aplikasi dan aktifkan **LIVE MODE**.
4. Perlu diperhatikan bahwa kuotasi dari provider pihak ketiga (Twelve Data) merupakan feed referensi eksternal dan dapat memiliki selisih spread/harga dibandingkan kuotasi CFD Stockity.

---

## Panduan Deployment ke Vercel

1. Push repository ini ke GitHub.
2. Buka dashboard [Vercel](https://vercel.com), pilih **Add New Project**, lalu import repository.
3. Atur **Build Command**: `npm run build` dan **Output Directory**: `dist`.
4. Tambahkan Environment Variables di Vercel Project Settings jika menggunakan Live Data / OpenAI (`TWELVE_DATA_API_KEY`, `OPENAI_API_KEY`, `OPENAI_MODEL`).
5. Untuk menjalankan backend API Express penuh secara standalone (atau di VPS/Railway/Cloud Run), jalankan `npm run build && npm start`.
