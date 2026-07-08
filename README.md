<div align="center">

# 🏛️ JanMitra AI
 
### AI-Powered Constituency Intelligence Platform for Smarter Governance
 
**Turning unstructured citizen grievances into actionable governance intelligence, powered by Google Gemini.**
 
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-886FBF?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/gemini-api)
[![React](https://img.shields.io/badge/React%2019-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](./LICENSE)
 
<br/>
🏆 **Submitted to Google Cloud Build with AI: Code for Communities 2026** — by **Team JanMitra**
 
</div>

 
## 📖 Table of Contents
 
1. [Project Overview](#-project-overview)
2. [Problem Statement](#-problem-statement)
3. [Our Solution](#-our-solution)
4. [Features](#-features)
5. [User Roles](#-user-roles)
6. [How the AI Works](#-how-the-ai-works)
7. [System Architecture](#-system-architecture)
8. [Tech Stack](#-tech-stack)
9. [Project Structure](#-project-structure)
10. [Getting Started](#-getting-started)
11. [Environment Variables](#-environment-variables)
12. [Demo Credentials (For Judges / Reviewers)](#-demo-credentials-for-judges--reviewers)
13. [API Reference](#-api-reference)
14. [Data Model](#-data-model)
15. [Security Notes](#-security-notes)
16. [Multilingual Support](#-multilingual-support)
17. [Roadmap](#-roadmap)
18. [Hackathon Context](#-hackathon-context)
19. [License](#-license)
---
 
## 🌍 Project Overview
 
**JanMitra AI** *("Friend of the People")* is a full-stack governance platform built as a hackathon MVP that connects three groups on one intelligent layer: **citizens**, **government officials**, and **elected representatives**.
 
Citizens report civic issues — potholes, garbage accumulation, water leaks, streetlight failures — as **text, a voice recording, a photo, or their live location**. Every submission is sent to **Google Gemini**, which summarizes it, classifies its category, scores its urgency, and recommends the responsible department. Officials get a triage queue to act on; representatives get constituency-wide analytics and one-click AI briefings to guide policy and budget decisions.
 
> 💡 JanMitra AI doesn't just digitize complaints — it turns them into structured, prioritized governance intelligence in seconds.
 
---
 
## ❗ Problem Statement
 
| Challenge | Real-World Impact |
|---|---|
| 🗣️ Citizens report issues informally, in different languages and formats | Complaints get lost, duplicated, or never reach the right desk |
| 📋 Manual triage of grievances is slow and inconsistent | Delayed resolution and citizen frustration |
| 🏢 Officials lack context on complaint severity or the right department | Misrouted complaints, wasted effort |
| 📊 Representatives lack aggregated, evidence-based insight | Development budgets aren't aligned with real ground-level needs |
| 🌐 No single system connects citizen → official → representative | Accountability gap in local governance |
 
---
 
## ✅ Our Solution
 
JanMitra AI is a **single-container, full-stack application** (React + Express in one deployable unit) that closes this loop:
 
- 🎙️ **Multi-modal reporting** — text, voice recording, photo upload, and GPS location in one form
- 🧠 **Gemini-powered triage** — automatic summarization, category classification, urgency scoring (1–10), and department recommendation
- 📈 **Three purpose-built dashboards** — tailored to citizens, officials, and representatives
- 🗺️ **Ward-level hotspot visualization** — an interactive SVG ward grid highlighting where issues cluster
- 📄 **On-demand AI briefings** — Gemini-generated constituency reports summarizing trends for representatives
---
 
## ✨ Features
 
<table>
<tr><th>Role</th><th>Capability</th></tr>
<tr><td rowspan="5">🧑 <b>Citizen</b></td><td>Login via Firebase Auth or mobile OTP (demo flow)</td></tr>
<tr><td>Raise complaints using text, voice recording, or photo evidence</td></tr>
<tr><td>Auto-detect or manually set GPS location</td></tr>
<tr><td>Track complaint lifecycle: Pending → Assigned → In Progress → Resolved</td></tr>
<tr><td>View an AI-simplified summary of their own complaint; leave feedback on resolution</td></tr>
<tr><td rowspan="4">🏢 <b>Official</b></td><td>AI-prioritized complaint queue (Today's, Priority, Assigned, Completed)</td></tr>
<tr><td>Accept or override the AI's recommended department</td></tr>
<tr><td>View AI-generated summary, category, and urgency score per complaint</td></tr>
<tr><td>Progress complaint status through its resolution lifecycle</td></tr>
<tr><td rowspan="4">🎙️ <b>Representative</b></td><td>Constituency-wide analytics — top issues, department workload, resolution rates</td></tr>
<tr><td>Interactive ward-grid hotspot visualization</td></tr>
<tr><td>One-click AI-generated constituency briefing reports</td></tr>
<tr><td>Curate and approve top-priority development works</td></tr>
</table>
---
 
## 👥 User Roles
 
<div align="center">
| 🧑 Citizen | 🏢 Official | 🎙️ Representative |
|:---:|:---:|:---:|
| Report & track issues | Triage & resolve complaints | Analyze & strategize |
| Voice / photo / GPS input | AI-assisted department routing | Constituency-level insights |
| AI-simplified summaries | Priority queue management | AI-generated briefings |
| Post-resolution feedback | Status progression | Development approvals |
 
</div>
---
 
## 🔁 How the AI Works
 
```mermaid
flowchart TD
    A["Citizen submits complaint<br/>(text / voice / photo / GPS)"] --> B["Gemini transcribes audio<br/>(if voice input)"]
    A --> C["Gemini analyzes complaint"]
    B --> C
    C --> D["Summary"]
    C --> E["Category classification"]
    C --> F["Department recommendation"]
    C --> G["Urgency score 1-10"]
    D --> H[("Firestore")]
    E --> H
    F --> H
    G --> H
    H --> I["Official dashboard<br/>(priority queue)"]
    H --> J["Representative dashboard<br/>(analytics + briefings)"]
    H --> K["Citizen tracking view"]
```
 
All AI calls run through Google's `@google/genai` SDK against the `gemini-3.5-flash` model, invoked **server-side only** so the API key is never exposed to the browser. If no Gemini API key is configured, the server automatically falls back to a deterministic mock analysis so the app remains fully demoable offline.
 
---
 
## 🏗️ System Architecture
 
```mermaid
flowchart LR
    subgraph Client["Frontend - React 19 + TypeScript + Tailwind CSS 4"]
        C1["Citizen Dashboard"]
        C2["Official Dashboard"]
        C3["Representative Dashboard"]
    end
 
    subgraph Server["Backend - Node.js + Express (server.ts)"]
        S1["REST API routes /api/*"]
        S2["Gemini AI service"]
        S3["Role authentication"]
    end
 
    subgraph Cloud["Google Cloud & Firebase"]
        G1["Gemini API - gemini-3.5-flash"]
        G2["Firebase Authentication"]
        G3["Firestore Database"]
    end
 
    Client -- "HTTP / REST" --> Server
    S1 --> S2
    S1 --> S3
    S2 -- "API calls" --> G1
    S3 --> G2
    S1 --> G3
```
 
This is a **single-container full-stack app**: Vite runs as Express middleware in development and Express serves the built static bundle in production, so the whole app deploys as one unit (e.g., a single Cloud Run service) with no cross-service latency.
 
---
 
## 🛠️ Tech Stack
 
| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS 4, Framer Motion (`motion`), Recharts, Lucide Icons |
| **Backend** | Node.js, Express 4, TypeScript, `tsx` (dev), `esbuild` (production bundle) |
| **AI** | Google Gemini API (`@google/genai`) — model `gemini-3.5-flash` |
| **Data & Auth** | Firebase Authentication, Firebase Firestore |
| **Tooling** | npm scripts, TypeScript compiler (type-checking via `tsc --noEmit`) |
 
---
 
## 📂 Project Structure
 
```text
janmitra-ai/
├── server.ts                        # Express server: Vite middleware, auth, Gemini API routes
├── firestore.rules                  # Firestore security rules
├── firebase-applet-config.json      # Firebase project configuration
├── metadata.json                    # App metadata & requested runtime permissions
├── PRD.md                           # Full product requirements document
├── .env.example                     # Environment variable template
├── src/
│   ├── App.tsx                      # Root component, routing & role gating
│   ├── main.tsx                     # Application entry point
│   ├── index.css                    # Global Tailwind styles
│   ├── types.ts                     # Shared TypeScript types
│   ├── components/
│   │   ├── LandingGate.tsx          # Landing page & auth entry point
│   │   ├── RoleSelector.tsx         # Citizen / Official / Representative role selection
│   │   ├── CitizenDashboard.tsx     # Complaint submission & tracking
│   │   ├── OfficialDashboard.tsx    # Triage queue & status management
│   │   └── RepresentativeDashboard.tsx  # Analytics, hotspots & AI briefings
│   └── lib/
│       ├── firebase.ts              # Firebase Auth / Firestore client setup
│       └── translations.tsx         # i18n strings for 7 supported languages
├── package.json
├── tsconfig.json
└── vite.config.ts
```
 
---
 
## 🚀 Getting Started
 
### Prerequisites
 
- [Node.js](https://nodejs.org/) v18+
- A [Google Gemini API key](https://ai.google.dev/) (optional — the app runs in mock-AI mode without one)
- A [Firebase](https://firebase.google.com/) project with Authentication and Firestore enabled
### Install & Run
 
```bash
# 1. Clone the repository
git clone <your-repo-url>
cd janmitra-ai
 
# 2. Install dependencies
npm install
 
# 3. Configure environment variables
cp .env.example .env.local
# then edit .env.local with your own values
 
# 4. Run in development mode
npm run dev
```
 
### Production Build
 
```bash
npm run build   # builds the client (Vite) and bundles the server (esbuild) into dist/
npm start        # runs the compiled production server (dist/server.cjs)
```
 
### Other Scripts
 
```bash
npm run lint    # type-check the project with tsc --noEmit
npm run clean   # remove build artifacts
```
 
---
 
## 🔐 Environment Variables
 
| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Optional | Google Gemini API key used server-side for all AI calls. Without it, the server returns deterministic mock analysis so the app stays fully demoable. |
| `APP_URL` | Optional | Base URL where the app is hosted (used for self-referential links). |
| `OFFICIAL_PASSCODE` | Optional | Passcode gating the Official role login. Defaults to `official123` if unset. |
| `MP_PASSCODE` | Optional | Passcode gating the Representative role login. Defaults to `mp123` if unset. |
 
You will also need to add your own Firebase web app config in `src/lib/firebase.ts` and connect it to `firestore.rules` for your Firebase project.
 
---
 
## 🧪 Demo Credentials (For Judges / Reviewers)
 
The app ships with safe defaults so evaluators can test every role without additional setup:
 
| Role | How to access | Default credential |
|---|---|---|
| 🧑 Citizen | Register/login, or verify via the demo OTP flow | Demo OTP code: `1947` |
| 🏢 Official | Select "Official" on the role screen | Passcode: `official123` (or your `OFFICIAL_PASSCODE`) |
| 🎙️ Representative | Select "Representative" on the role screen | Passcode: `mp123` (or your `MP_PASSCODE`) |
 
> ⚠️ These are demo-only defaults intended for hackathon evaluation. See [Security Notes](#-security-notes) below before any real-world deployment.
 
---
 
## 🔌 API Reference
 
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/authenticate` | Validates the Official/Representative passcode |
| `POST` | `/api/send-otp` | Simulates sending an OTP to a citizen's phone number |
| `POST` | `/api/verify-otp` | Verifies the OTP (demo code `1947`) |
| `POST` | `/api/analyze-complaint` | Runs Gemini triage on a complaint: summary, category, urgency, department recommendation |
| `POST` | `/api/transcribe-audio` | Transcribes a voice complaint via Gemini |
| `POST` | `/api/generate-insights` | Generates aggregated AI insights across complaints |
| `POST` | `/api/generate-briefing` | Generates an AI constituency briefing report for representatives |
 
---
 
## 🗄️ Data Model
 
Firestore collections, as defined in `PRD.md`:
 
| Collection | Purpose |
|---|---|
| `users` | Profile with `role`: `citizen` \| `official` \| `representative` |
| `complaints` | Citizen-submitted issues, including the nested `aiAnalysis` object (`summary`, `category`, `urgency`, `departmentRecommendation`, `keywords`) |
| `departments` | Government departments and their active official counts |
| `reports` | AI-generated constituency briefing reports |
 
---
 
## 🔒 Security Notes
 
- **Firebase Authentication** handles citizen identity; Official and Representative access is gated by server-verified passcodes.
- **Gemini API calls are server-side only** — the API key is never sent to the client.
- The included `firestore.rules` currently allows open read/write access, which is convenient for hackathon demo purposes but **must be replaced with role-based rules before any production use**. We recommend restricting reads/writes per collection based on `request.auth.uid` and the user's `role` field before deploying beyond a demo environment.
- OTP verification (`1947`) and default role passcodes (`official123`, `mp123`) are demo conveniences and should be replaced with a real SMS provider and strong, rotated secrets in production.
---
 
## 🌐 Multilingual Support
 
The UI supports **7 languages** out of the box via `src/lib/translations.tsx`: **English, Hindi, Telugu, Tamil, Kannada, Malayalam, and Urdu** — reflecting the linguistic diversity of the citizens JanMitra AI is designed to serve.
 
---
 
## 🗺️ Roadmap
 
```mermaid
flowchart LR
    P1["Phase 1 - MVP<br/>Multi-modal reporting<br/>Gemini-powered triage<br/>Role-based dashboards"]
    P2["Phase 2<br/>Mobile OTP via real SMS provider<br/>WhatsApp / Telegram integration<br/>Multi-dialect voice translation"]
    P3["Phase 3<br/>Automated routing to legacy govt. systems<br/>IoT-based resolution verification"]
    P4["Phase 4<br/>Predictive infrastructure analytics<br/>Public open-data transparency portal"]
 
    P1 --> P2 --> P3 --> P4
```
 
---
 
## 🏆 Hackathon Context
 
| | |
|---|---|
| **Hackathon** | Google Cloud Build with AI: Code for Communities 2026 |
| **Project** | JanMitra AI |
| **Team** | Team JanMitra |
| **Category** | AI-powered civic-tech / governance platform |
| **Core Google technology used** | Google Gemini API (`gemini-3.5-flash`), Firebase Authentication, Firebase Firestore |
 
---
 
## 📄 License
 
This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
 
---
 
<div align="center">
**Made with ❤️ by Team JanMitra**
 
<sub>Empowering communities through AI-driven governance.</sub>
 
</div>
