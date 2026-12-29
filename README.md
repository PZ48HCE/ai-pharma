# AI Pharma — Unified Global OTC Medicine & Japan Barcode Scanner (v5.0)

**AI Pharma** is a full-stack, cross-platform (**Web, iOS & Android**) global pharmacy & traveler shopping companion uniting **110 verified Japanese & Global OTC medicines, snacks, foods, and cosmetics** across **8 countries**, **12 languages** (including **Nepali `नेपाली` 🇳🇵** + **English Reference**), **4-tier live barcode & medical lookup** (**OpenFDA + UPCitemdb + OpenFoodFacts + Wikipedia**), **GPS nearby Japanese pharmacy finder**, **AI Health Consultant Chat**, and the **Loyalty Health Arcade**.

---

## Key Capabilities

### 1. Unified 110-Product Catalog & 87 Authentic Local Packaging Photos
- **53 Real Japanese Products** — 15 Japanese OTC medicines across 9 clinical symptom categories (`pain_fever`, `cold_throat`, `stomach_gi`, `allergy`, `eye_care`, `muscle_patch`, `skin_bite`, `vitamins_fatigue`, `lip_oral`), 25 Japanese foods/snacks/drinks with Nutrition Facts & Japan's 28-allergen + Pork/Gelatin/Alcohol matrix, plus Japanese cosmetics & daily essentials.
- **57 Global OTC Medicines across 8 Countries** (`🇯🇵 Japan`, `🇺🇸 USA`, `🇮🇳 India`, `🇬🇧 UK`, `🇫🇷 France`, `🇩🇪 Germany`, `🇪🇸 Spain`, `🇰🇷 South Korea`) — including *Loxonin S, Bufferin A, EVE Quick, Pabron Gold A, Allegra FX, Tylenol, Advil, DayQuil, Pepto-Bismol, Claritin, Dolo 650, Combiflam, Digene, Eno, Panadol, Nurofen, Doliprane, Buscopan, Geworin, Festal Gold*, and more — each with bundled local product imagery served directly from `backend/public/products/`.

### 2. Dual-Engine Barcode & Photo Scanner + 4-Tier Global Lookup Waterfall
- **Live Webcam & Barcode Photo Scanner on Web** (`BarcodeDetector` + `@zxing/browser` supporting `JAN-13`, `EAN-13`, `EAN-8`, `UPC-A`, `UPC-E`, `CODE_128`, `QR_CODE`) + **Native Camera Scanner on iOS & Android** (`expo-camera`).
- **4-Tier Resolution Waterfall:**
  1. Local 110-product catalog + barcode alias table + instant `PAYKE*` / `AIPHARMA*` Loyalty Voucher verification.
  2. **Live US OpenFDA Drug Label / NDC / UPC API** (`api.fda.gov/drug/label.json`).
  3. **OpenFoodFacts / OpenBeautyFacts / OpenProductsFacts** + **UPCitemdb Global Barcode Registry** (with automatic OpenFDA clinical enrichment).
  4. **Wikipedia REST API** global active-ingredient & medicine fallback resolver (`GET /api/global/search`).

### 3. 12 Languages, Nepali (`नेपाली`) + English Reference & 11-Country Product Comparison
- Full support for **English, Nepali (`नेपाली`), Japanese, Hindi (`हिन्दी`), Traditional Chinese, Simplified Chinese, Korean, Thai, Vietnamese, French, Spanish, and German** — with optional Gemini 2.5 Flash translation + zero-key Google Translate fallback.
- Built-in **English Reference** companion panel for non-English users.
- **Home-Country Product Comparison** across **11 countries** (Nepal, USA, India, UK, Australia, Taiwan, South Korea, Thailand, Vietnam, Singapore, Malaysia) with a 1-tap `English | नेपाली | Both (NE + EN)` view toggle.

### 4. AI Pharmacist & Full-Screen AI Health Consultant Chat
- Dedicated **AI Health Consultant Chat** (`POST /api/pharma/consult`) + per-product **Ask AI Pharmacist** (`POST /api/pharma/ask`).
- Grounded in verified database dosing, active ingredients, and minimum age rules to prevent hallucinations — powered by **Gemini 2.5 Flash** (via `.env` or user-configured API key in My Page) with a deterministic **Offline Clinical Symptom Engine** when no key is configured.

### 5. GPS Location & Nearby Japanese Store Finder + Tax-Free Calculator
- Requests live GPS permission (`expo-location` on mobile, Geolocation API on web) to rank the closest Japanese drugstores, Don Quijote, and pharmacies with distance, walk time, pharmacist badge, tax-free status, and Google Maps directions (with graceful city selectors when browsing outside Japan).
- Interactive **Tax-Free Calculator** supporting **NPR (`रू`), INR (`₹`), USD, GBP, AUD, TWD, KRW, THB, VND, SGD, MYR**.

### 6. Loyalty Health Arcade & Dual Luxury Themes
- Earn Loyalty Points (`P`) from scanning barcodes and playing **Lucky Clover Roulette** (3 daily spins), **Doctor's Tic-Tac-Toe**, and **Medical Memory Match** — and redeem scannable **10% / 15% OFF Cashier Vouchers**.
- 1-tap toggle between **Royal Navy & Imperial Gold** and **Obsidian Dark Mode**.

---

## Architecture

```text
ai-pharma/
├── App.tsx                          # Unified Expo React Native app (Web + iOS + Android)
├── src/
│   ├── components/
│   │   ├── Header.tsx               # Brand bar, AI Health Chat, Royal/Obsidian toggle, Language picker
│   │   ├── HomeView.tsx             # Hero, AI Pharmacist & Arcade cards, 8-country OTC shelf, GPS stores
│   │   ├── ScannerView.tsx          # Native camera + Web dual-engine live & photo barcode scanner
│   │   ├── WebBarcodeScanner.tsx    # Hardware BarcodeDetector + @zxing/browser engine
│   │   ├── RankingsView.tsx         # 8-country filter, 9-symptom filter, live OpenFDA/Wikipedia search
│   │   ├── ProductDetailModal.tsx   # Clinical OTC table, 28-allergens, Nepal/Home compare, GPS stores
│   │   ├── AiHealthConsultantModal.tsx  # Full-screen grounded AI Health Consultant chat
│   │   ├── HealthArcadeModal.tsx    # Clover Roulette, Doctor's Tic-Tac-Toe, Memory Match & Vouchers
│   │   ├── CouponsView.tsx          # 10 Japan drugstore/tax-free coupons + live cashier barcode modal
│   │   └── MyPageView.tsx           # Shopping list, Allergen Shield, Theme, Gemini API Key, Notifications
│   ├── data/                        # 100% synced offline catalogs (110 products, 10 coupons, 4 guides)
│   ├── i18n/uiStrings.ts            # 12-language UI localization
│   ├── services/                    # Typed API client, AsyncStorage persistence, GPS location service
│   └── styles/theme.ts              # Royal Navy & Gold + Obsidian Dark palettes, 28-allergen matrix
└── backend/
    ├── public/products/             # 87 locally hosted authentic Japan & Global product images
    ├── src/
    │   ├── server.ts                # Zero-framework Node.js HTTP API (v5.0) + rate limiting + media server
    │   ├── db/                      # node:sqlite database, 110 unified product seeds & barcode aliases
    │   └── services/
    │       ├── externalBarcode.ts   # 4-tier JAN/UPC waterfall (Yahoo, Rakuten, OpenFDA, OFF, UPCitemdb)
    │       ├── globalMedResolvers.ts # US OpenFDA Drug Label/UPC, Wikipedia REST & Loyalty Voucher resolvers
    │       ├── pharmaAdvisor.ts     # Gemini 2.5 Flash + grounded offline clinical symptom/allergen engine
    │       ├── translationService.ts # 12-language Gemini + Google Translate + Japanese label OCR
    │       ├── countryCompareService.ts # 11-country equivalent medicine & food comparison (EN + NE)
    │       └── nearbyStoresService.ts   # Haversine GPS store ranking across 20 Japanese branches
    └── tests/api.test.ts            # Comprehensive automated Node test suite
```

---

## Getting Started

### Prerequisites
- **Node.js v22.5+ / v24+** (uses built-in `node:sqlite` and native TypeScript stripping — zero native C++ build steps!)
- **npm**

### 1. Install Dependencies
```bash
git clone https://github.com/PZ48HCE/ai-pharma.git
cd ai-pharma
npm install
```

### 2. Optional Environment Configuration
Copy `.env.example` to `.env` if you want to enable live Gemini AI, Yahoo! Japan JAN, Rakuten JAN, or OpenFDA API keys (the app works 100% out of the box without any keys!):
```bash
cp .env.example .env
```

### 3. Run Full-Stack Web + API Locally
```bash
npm run dev:web
```
Or start the backend API and Expo app separately:
```bash
npm run api       # Starts unified API on http://localhost:4000
npm run web       # Starts Expo Web UI
npm run ios       # Opens iOS Simulator
npm run android   # Opens Android Emulator
```

### 4. Run Automated Verification
```bash
npm run typecheck # Zero-error TypeScript check (frontend + backend)
npm run api:test  # Runs full backend integration test suite
```

---

## Medical Disclaimer
AI Pharma is intended for **informational and educational purposes only**. It is not a substitute for professional medical advice, diagnosis, or treatment. Always read official product packaging and consult a licensed pharmacist (`薬剤師`) or qualified physician before taking any medication.
