# SVAS — Smog & Vāyu Advisory System

> **SVAS** (श्वास · *Every breath, planned*) comes from the Sanskrit word **śvāsa**, meaning *"breath"*.

An evidence-based, high-craft GenAI assistant engineered to help families and urban communities across Indian metropolitan areas (Delhi-NCR, Mumbai, Kolkata, Lucknow, Patna, Kanpur, etc.) safely navigate severe winter smog and atmospheric temperature inversions.

Built with **Next.js 15 (App Router, Strict TypeScript)**, **Tailwind CSS**, **@google/genai SDK**, and real-time atmospheric data from the **Open-Meteo Air Quality API**, ready for one-click deployment to **Google Cloud Run**.

---

## 🌫️ Problem Context

During North Indian winter months (November to February), meteorological **temperature inversions** trap surface emissions—vehicular exhaust, industrial pollutants, biomass/solid fuel burning, and crop residue smoke—close to the ground. Cold air pools near the surface under a layer of warmer air, preventing atmospheric dispersion and causing hazardous particulate matter (PM2.5 and PM10) concentrations to skyrocket past 300–600 µg/m³ (20x to 40x WHO limits).

Commercial solutions often sell expensive purifiers or propagate unscientific myths. **SVAS** provides:
1. **Dynamic Diurnal Guidance**: Pinpointing the brief midday solar ventilation window (typically 12:30 PM – 3:00 PM) when ground smoke dilutes, versus toxic overnight/morning inversion peaks (10:00 PM – 9:30 AM).
2. **Clinical Evidence-Based Interventions**: DIY Corsi-Rosenthal / Box fan + MERV-13 filters, wet microfiber mopping, draft sealing, and absolute avoidance of indoor combustion (agarbatti, mosquito coils).
3. **Rigorous Myth Debunking**: Refuting the popular myth that houseplants clean smog in real-world living spaces.
4. **Household-Specific Personalization**: Tailored protocols for children, elderly members, asthma/heart patients, and pregnant mothers.

---

## 🏗️ Architecture & Technology Stack

- **Framework**: Next.js 15.1 (App Router, React 19, Strict TypeScript)
- **Styling**: Tailwind CSS with dynamic atmospheric AQI tints, custom typography (Cormorant Garamond display serif + Inter clean sans + JetBrains Mono for metrics), and zero emoji icons.
- **AI SDK**: `@google/genai` (v3.6.1) utilizing the latest verified Gemini Flash model (`gemini-3.8-flash` with fallback to `gemini-2.5-flash`).
- **Air Quality & Geocoding**: Open-Meteo Air Quality API (48-hour hourly PM2.5, PM10, NO2, O3, US AQI) & Open-Meteo Geocoding API + HTML5 Geolocation.
- **Dual AQI Standards**:
  - **India CPCB NAQI**: Central Pollution Control Board standard calculated via piecewise linear sub-index interpolation of PM2.5 and PM10 (*Good, Satisfactory, Moderate, Poor, Very Poor, Severe*).
  - **US EPA AQI**: Standard index for international comparison.
- **Resilience**: In-memory sliding-window rate limiting, 12s request timeouts, Zod schema validation, and deterministic rule-based fallback day planner.
- **Unit Testing**: Vitest test suites covering NAQI calculations, impact equations, and API schemas.
- **Deployment**: Google Cloud Run with multi-stage `Dockerfile` (`standalone` output, non-root user `nextjs`, port 8080).

---

## 🤖 Google Services & AI Implementation

### 1. Google Gemini Flash (`@google/genai`)
- **Server-Side Security**: All Gemini calls run strictly within Next.js Node.js server routes (`/api/plan` and `/api/chat`). `process.env.GEMINI_API_KEY` is never leaked to the client bundle.
- **Model Resolution**: Automatically uses the latest available Flash model (`gemini-3.8-flash`, configurable via `process.env.GEMINI_MODEL`).
- **Structured JSON Output (`/api/plan`)**: Uses Gemini's `responseSchema` with `@google/genai`'s `Type.OBJECT` and `Type.ARRAY` to guarantee structured data:
  - `routine`: Chronological day schedule based on the real 48-hour forecast curve.
  - `indoorHacks`: Evidence-based indoor interventions.
  - `swaps`: Low-emission commute, heating, and cooking alternatives.
  - Every item specifies: `why` (1 line), `impact` (quantitative estimate), `protects` (who benefits most), and `effort` / `cost`.
- **Multilingual Context-Aware Chat (`/api/chat`)**: Provides short, direct advice natively matching the user's preferred language (**English**, **Hindi / हिंदी**, **Marathi / मराठी**).
- **Clinical Rule-Based Fallback**: If the Gemini API call encounters a network timeout, quota limit, or offline state, the server automatically generates a deterministic clinical plan based on atmospheric science rules.

---

## 📱 Application Screens

1. **Onboarding / Profile Wizard**:
   - Location: Search Indian cities or detect via browser GPS.
   - Household: Flag children (&lt;12), elderly (60+), asthma/heart patients, pregnancy, and total count.
   - Commute: Mode (Two-wheeler, Metro, Bus, Car, WFH) and distance.
   - Cooking & Heating: LPG, Piped gas, Induction, Chulha; Electric heating vs. Angithi/coal.
   - Housing & Budget: Floor level, air purifier ownership (y/n), monthly budget, and preferred language.
   - Stored in browser `localStorage`.
2. **Screen 1: Today**:
   - Massive serif display AQI number with dual CPCB NAQI and US AQI badges.
   - Plain-language health assessment tailored to the household's vulnerabilities.
   - 48-hour interactive SVG chart of atmospheric inversion curve with scrub inspection.
   - Time-blocked day protocol with actionable recommendations.
3. **Screen 2: Hacks & Swaps**:
   - Evidence-based DIY cards with quantified impact percentages and cost estimates.
   - Dedicated **Debunked Myths** section explaining why houseplants and dry brooms fail.
4. **Screen 3: Ask SVAS**:
   - Conversational AI chat with quick prompt pills.
   - Multilingual responses in English, Hindi, and Marathi.
5. **Screen 4: My Impact**:
   - Interactive checklist of daily actions taken.
   - Live calculations of **weekly PM2.5 inhaled exposure avoided** (µg) and **$CO_2$ emissions prevented** (kg).
   - Equivalency metrics (cigarettes spared, car-km emissions averted).

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+ installed
- A Google Gemini API Key from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-username/svas.git
cd svas
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` file in the root directory:
```env
GEMINI_API_KEY=your_gemini_api_key_here
# Optional: override model (defaults to gemini-3.8-flash)
GEMINI_MODEL=gemini-3.8-flash
```

### 3. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Run Unit Tests
```bash
npm run test
```

---

## 🐳 Google Cloud Run Deployment

SVAS includes an optimized multi-stage `Dockerfile` creating a lightweight Alpine Linux container with Next.js `standalone` output.

### Deploy with Google Cloud CLI:
```bash
# 1. Build and push image to Google Artifact Registry
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/svas:latest

# 2. Deploy container to Cloud Run
gcloud run deploy svas \
  --image gcr.io/YOUR_PROJECT_ID/svas:latest \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="YOUR_GEMINI_API_KEY" \
  --port 8080
```

---

## ⚖️ Medical Disclaimer

> **Public Health & Medical Disclaimer**: SVAS provides air quality risk mitigation, atmospheric data analysis, and environmental advice based on atmospheric physics and published public health literature. It does not provide medical diagnosis, prescription, or clinical treatment. If you or family members experience severe breathing difficulties, chest pain, persistent coughing, or acute wheezing, seek immediate medical attention from a certified healthcare physician or emergency care facility.
