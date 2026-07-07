# Product Requirements Document (PRD)

## Project: JanMitra AI
**Tagline:** AI-Powered Constituency Intelligence Platform for Smarter Governance
**Status:** Phase 1 - Product Scope & Architecture Definition

---

## 1. Executive Summary & Objective

**JanMitra AI** is a modern, high-fidelity government SaaS platform designed as a hackathon MVP. It bridges the gap between citizens, elected representatives (MP/MLAs), and government officials. Citizens can submit issues, voice grievances, or upload images of local problems (e.g., potholes, waste accumulation, street light failure). 

At the same time, Generative AI (Gemini) classifies, summarizes, assigns priority, suggests administrative departments, and geo-tags these problems. Government officials can action and track these issues, while representatives can analyze structural issues, view hotspots via map overlays, and auto-generate constituency briefings to guide policy and development budgets.

---

## 2. Scope & Target Audience (MVP User Roles)

The platform governs three key roles, each with a highly specialized dashboard.

### Role 1: The Citizen (The Eyes on the Street)
*   **Authentication:** Unified authentication via Firebase Auth.
*   **Issue Reporting:**
    *   Submit complaints with multi-modal inputs (Text, Audio, or Camera Image).
    *   Select or auto-detect current location (lat/lng coordinates).
*   **Tracking & Timeline:** View a visual timeline of submitted complaints, tracking their lifecycle (e.g., *Pending → Assigned → In Progress → Resolved*).
*   **AI Summary Integration:** View a citizen-facing simplified summary of their complaint translated to their language.
*   **Feedback loop:** Give feedback on successful resolution.

### Role 2: The Government Official (The Action Takers)
*   **Dashboard Queue:** Access to triage screens (Today's Complaints, Priority Queue, Assigned, Completed).
*   **AI-Assisted Triage:**
    *   View AI-generated summaries, urgency scores, and recommended departments.
    *   Accept AI department recommendation or manually override/reassign.
*   **Status Management:** Progress the complaint status (Assigned, In Progress, Resolved).

### Role 3: The Government Representative (MP/MLA - The Strategic Leaders)
*   **Constituency Overview:** Deep analytics showing top recurring issues, department workloads, and resolution rates.
*   **Hotspot Geospatial Visualization:** Visual density mapping showing where complaints are clustered (Roads, Water, Waste, etc.).
*   **AI Weekly Briefing & Reports:** One-click generation of PDF/text briefs analyzing trends and recommending where municipal funds should be directed.
*   **Development Priority Approval:** Curate a list of top-ranked high-priority development works.

---

## 3. Product Features Matrix (MVP vs. Phase 2)

| Feature | MVP Status (Build Now) | Phase 2 (Future Scope) |
| :--- | :--- | :--- |
| **User Authentication** | Firebase Auth (Google Auth popups) | Mobile OTP authentication |
| **Issue Reporting** | Form with text, audio recording, and photo upload | WhatsApp / Telegram chatbot integrations |
| **Speech-to-Text** | Gemini Speech AI transcription of audio grievances | Multi-dialect real-time voice translation |
| **AI Triage & Routing** | Gemini-powered summarization, category classification, urgency score, department recommendations | Automated ticketing routing integration with legacy systems |
| **Geospatial Tracking** | High-contrast visual Maps showing active hotspots | Native Google Maps navigation routing for municipal workers |
| **Representative Briefings** | AI-generated on-demand Constituency reports & briefings | Automatic weekly email/SMS newsletters to citizens |
| **Status Progression** | Human-in-the-loop official status progression (Timeline) | Automated IoT sensor verification for issue resolution |

---

## 4. Technical Architecture

Since this application is hosted in a unified, sandboxed container, we utilize a **Single-Container Full-Stack (Express + Vite + React) Architecture**. This avoids multi-port or cross-service latency and fits perfectly within the container's capabilities.

```
       [ Client Web UI (React + Tailwind CSS + Vite) ]
                           │
                 HTTP REST / WebSockets
                           │
                           ▼
          [ Express Node.js Backend (server.ts) ]
             ├── API Routes (/api/*)
             ├── Gemini AI Service (@google/genai)
             └── Firebase Admin/Server Proxy
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
    [ Firebase Auth & Firestore ]   [ Google Gemini Model ]
```

### Backend (Server)
*   **Framework:** Node.js + Express with ESM (TypeScript).
*   **Vite Dev Server Integration:** Mounted as middleware in development; serves the compiled single-page app static bundle in production.
*   **AI Engine:** Powered by the modern `@google/genai` SDK using `gemini-3.5-flash` for text reasoning, vision understanding, and translation.
*   **External API Proxies:** All communication with external Firebase services and Gemini is securely handled on the server side using the server-side API keys (`process.env.GEMINI_API_KEY`).

### Frontend (Client)
*   **Framework:** React 19 (TypeScript) + Tailwind CSS 4.
*   **State & Interactivity:** React Context for Auth & global states, React Hook Form for inputs.
*   **Animations:** Framer Motion for highly polished layout transitions.
*   **Charts & Maps:** Recharts for analytics dashboards, Leaflet for responsive hotspot coordinates.

---

## 5. Database Schema & Firestore Blueprint

Data is stored in **Firebase Firestore** with an elegant, normalized, and scalable schema structure:

### `users` (Collection)
*   `uid` (string, doc ID): Firebase UID.
*   `email` (string): User email.
*   `name` (string): Full name.
*   `role` (string): 'citizen' | 'official' | 'representative'.
*   `department` (string, optional): Department ID for officials.
*   `createdAt` (timestamp): Registration date.

### `complaints` (Collection)
*   `id` (string, doc ID): Unique ID.
*   `citizenId` (string): Reference to `users.uid`.
*   `citizenName` (string): Denormalized for fast reads.
*   `title` (string): High-level title.
*   `description` (string): Detailed grievance text.
*   `status` (string): 'pending' | 'assigned' | 'in_progress' | 'resolved'.
*   `location` (object): `{ latitude: number, longitude: number, address?: string }`.
*   `imageUrl` (string, optional): Photo evidence URL (can be base64 data or standard storage url).
*   `audioUrl` (string, optional): Audio recording URL.
*   `createdAt` (timestamp): Submission timestamp.
*   `updatedAt` (timestamp): Last update.
*   **`aiAnalysis` (object, system-generated):**
    *   `summary` (string): AI simplified summary.
    *   `category` (string): Class (e.g., Roads, Sanitation, Water, Health, Power).
    *   `urgency` (number): Priority score from 1-10.
    *   `departmentRecommendation` (string): Best fit department name.
    *   `keywords` (array): Core tags.

### `departments` (Collection)
*   `id` (string, doc ID): Unique ID.
*   `name` (string): Department Name (e.g., Public Works, Waste Management, Water Supply).
*   `officialCount` (number): Active officials.

### `reports` (Collection)
*   `id` (string, doc ID): Unique ID.
*   `representativeId` (string): Generated by.
*   `generatedAt` (timestamp): Timestamp.
*   `title` (string): Report Title.
*   `content` (string): AI markdown-generated briefing report.
*   `stats` (object): Snapshot of stats at generation.

---

## 6. Phase 1 - PRD Acceptance & Action Plan

Upon approval of this PRD, we will execute the following steps:
1.  **Firebase & Firestore Blueprint Provisioning:** Configure `firebase-blueprint.json` and initialize Firebase using our platform `set_up_firebase` flow.
2.  **API & Backend Core Implementation:** Update `package.json` with standard full-stack script targets, write `server.ts` to manage routing, mounting Vite, and creating `/api/gemini` endpoints.
3.  **Frontend Layouts & Dashboards:** Develop the citizen, official, and representative dashboard pages featuring analytics, charts, maps, and audio recorders.
4.  **AI Engine Integration:** Hook up Gemini models (`gemini-3.5-flash`) for multi-modal complaint classification and automatic insights generation.
