# GrowEasy CRM — AI-Powered CSV Importer

An intelligent, production-ready fullstack application that allows users to upload CRM leads from **any valid CSV layout, structure, or column schema** (e.g. Facebook Lead Ads, Google Ads, Excel sheets) and maps them into the standardized GrowEasy CRM leads format using Advanced AI batch processing.

---

## 📸 Application Screenshots

### 1. CRM Leads Management Dashboard
![CRM Leads Management Dashboard](screenshots/dashboard_manage.png)

### 2. Live Analytics Dashboard
![Live Analytics Dashboard](screenshots/dashboard_analytics.png)

### 3. Organization & Team Members View
![Organization & Team Members View](screenshots/dashboard_team.png)

### 4. Smart AI-Powered CSV Importer
![AI-Powered CSV Importer](screenshots/import_modal_step1.png)

---

## 🌟 Key Features

### Frontend (Next.js / TypeScript / Vanilla CSS)
- **Step-by-step Import Wizard Modal**:
  - **Step 1: Upload CSV** — Drag & Drop zone and file picker. Include standard sample template downloads.
  - **Step 2: Raw Preview** — Immediate rendering of CSV rows inside a scrollable layout with **sticky header rows** for fast verification prior to processing. *Strictly no AI processing occurs during preview.*
  - **Step 3: AI Configuration** — Allow users to select the AI provider (**Google Gemini** or **OpenAI**), model variants (e.g., `gemini-1.5-flash` vs `gpt-4o-mini`), custom batch sizes, and paste API Key overrides directly in the browser.
  - **Step 4: Progress & Results** — Real-time progress percentage bar, updating batch stats, and summary cards. Displays final **Imported Leads** and **Skipped Leads** with specific error tag details.
- **Dynamic Leads Dashboard**: A premium dashboard featuring analytics counters (Total Leads, Good Leads, Sales Closed, Ingestion Rate), list refreshes, databases clearing, database seeding, search filtering, and a slide-out details panel.
- **Theme Engine**: Complete Dark/Light Mode toggle.
- **Purely Vanilla CSS**: Premium custom styling without Tailwind, respecting hand-crafted design values.

### Backend (Node.js / Express / TypeScript)
- **Streaming Parser pipeline**: Processes CSV rows in batches and streams progress metrics directly to the client using chunked JSON streaming.
- **AI Core Mapping Engine**:
  - Standardizes raw column headers (e.g. `Client Mail` -> `email`, `Ph Number` -> `mobile_without_country_code`).
  - Strict validations on CRM Status (`GOOD_LEAD_FOLLOW_UP`, `DID_NOT_CONNECT`, `BAD_LEAD`, `SALE_DONE`) and Data Sources.
  - Handles parsing rules (e.g., date conversions, multiple email/phone packaging into `crm_note`, escaping line-breaks).
  - Skips invalid leads lacking both phone and email, capturing them in a dedicated error array.
  - **Fallback Heuristic Mode**: If no API keys are present, the backend falls back to an offline rule-based regex parsing engine. This allows you to evaluate the entire system and wizard flows instantly out-of-the-box!
- **Robust API Design**: Features exponential backoff request retries, Multer file stream parsing, in-memory state persistence, and clean TypeScript typings.

---

## 📂 Project Structure

```
grow_easy/
├── backend/
│   ├── src/
│   │   ├── prompts/             # System instruction prompt crmPrompt.ts
│   │   ├── routes/              # Express endpoint router importRoutes.ts
│   │   ├── services/            # csvParser, aiMapper, and batchProcessor
│   │   ├── app.ts               # Express configuration
│   │   └── server.ts            # Server boot entry point
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/      # UploadBox, PreviewTable, ResultTable, Loader, Navbar, LeadsTable
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx         # Dashboard tabs shell
│   │   ├── services/            # api.ts fetch callers
│   │   └── styles/              # Vanilla globals, dashboard & modal CSS
│   ├── package.json
│   └── Dockerfile
├── screenshots/                 # Application screenshots
├── docker-compose.yml
├── sample_crm_leads.csv          # Perfect template CSV
├── sample_facebook_leads.csv     # Messy headers & multiple details CSV
└── README.md
```

---

## ⚡ Setup & Execution

### Option A: Local Dev Server

#### 1. Configure Environment Variables
Create a `.env` file inside the `backend` folder:
```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
# OR
OPENAI_API_KEY=your_openai_api_key_here
```

Create a `.env` file inside the `frontend` folder:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

#### 2. Launch Backend API
```bash
cd backend
npm install
npm run dev
```
The Express server will start on `http://localhost:5000`.

#### 3. Launch Frontend App
```bash
cd ../frontend
npm install
npm run dev
```
The Next.js website will start on `http://localhost:3000`. Open `http://localhost:3000` in your web browser.

---

### Option B: Docker Container Run (Simplest)
To boot up the entire system with zero local installations, simply launch it from the root directory:
```bash
docker-compose up --build
```
- Access the **Frontend Application**: `http://localhost:3000`
- Access the **Backend API**: `http://localhost:5000`

---

## 🧪 Testing Guidelines (Messy Datasets)

For testing purposes, we have included two sample files in the root folder:
1. **[sample_crm_leads.csv](file:///c:/Users/HP/OneDrive/Documents/grow_easy/sample_crm_leads.csv)**: This matches the default CRM schema format. All rows are valid and will parse successfully.
2. **[sample_facebook_leads.csv](file:///c:/Users/HP/OneDrive/Documents/grow_easy/sample_facebook_leads.csv)**:
   - Uses mismatched custom headers like `created_time`, `full_name`, `email_id`, `contact_number`.
   - The first row includes multiple emails separated by a semicolon; the AI will extract the first email and bundle the second in the `crm_note` remarks.
   - The second row includes multiple phone numbers; the AI will extract the first and bundle the other in `crm_note`.
   - The third row contains **neither** email nor mobile, triggering the **Skip Invalid Records** rule. The importer will show this record under the "Skipped Records" tab with the reason "Missing both email and mobile number".
   - The AI will clean and convert custom status values into one of the four required CRM statuses.

*Note: If you do not have an API key configured in `.env`, you can type/paste it directly in the import settings modal, or leave it blank to run in offline Rule-Based Heuristic Mode to preview the parsing immediately.*
