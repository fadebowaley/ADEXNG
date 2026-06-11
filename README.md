# Driver Operations Manager

An enterprise-grade, secure Progressive Web Application (PWA) ecosystem designed to capture, validate, and monitor daily transit telemetry, driver financial logs, and real-time fleet operations. This platform bridges the gap between field transport operators (Drivers) and back-office inspectors (Administrators), incorporating GPS tracking, compliance audit trails, and financial reconciliation modules.

---

## Table of Contents
1. [System Architecture Introduction](#1-system-architecture-introduction)
2. [Key Product Features](#2-key-product-features)
3. [Technical Core Stack](#3-technical-core-stack)
4. [Operation & Manual Guide](#4-operation--manual-guide)
   - [Driver Operations Guide](#driver-operations-guide)
   - [Administrator Operations Guide](#administrator-operations-guide)
5. [Getting Started & Local Execution](#5-getting-started--local-execution)
   - [Prerequisites](#prerequisites)
   - [Environment Variables Setup](#environment-variables-setup)
   - [Development Start Steps](#development-start-steps)
   - [Build and Production Server Deployment](#build-and-production-server-deployment)
6. [API & Architecture Map](#6-api--architecture-map)

---

## 1. System Architecture Introduction

The **Driver Operations Manager** is structured as a full-stack, single-page application built with React and powered by an Express Node.js backend. 

* **The Driver Client** serves as an operational terminal for transport drivers to log shifts, start/pause active voyages, report daily financial numbers (starting cash-in-hand, refueling, local tolls, ending revenues, etc.), and stream background geolocation positions using the browser's Geolocation API.
* **The Administration Suite** provides high-fidelity insight panels. Inspectors can verify digital submissions, evaluate "Cash Before/After" discrepancies, monitor live fleet movements on an interactive map, and trigger animated historic route replays to audit speed and deviation compliance metrics.

---

## 2. Key Product Features

### 📡 Real-Time Geolocation Broadcast & Cockpit (PWA Terminals)
* **Background Navigation Transceiver**: Multi-state toggle control enabling drivers to switch background GPS telemetry channels.
* **Operational Shift States**: Active start, pause, resume, and completion triggers logging actual metrics (e.g., accumulated distances and durations).
* **Live Telemetry Metering**: Instant client-side render of coordinates, current time-ticks, and historical dispatch summaries.

### 🗺️ Live Fleet Grid Tracking Map (Interactive GIS Map)
* **Dynamic Lagos Grid Map**: High-performance Map widget built via customized Leaflet overlays mapping live vectors of any on-duty driver.
* **Stripe Badging Directory**: Adaptive list pane categorizing on-duty personnel based on current movement states (`Moving` in green, `Idle` in amber, or `Off Duty` in slate).
* **Direct Pin Spotlighting**: Selecting a driver dynamically centers the map view and pulls forward individual telemetry status cards.

### ⏱️ Integrated Historical Route Replay Analyzer
* **Coordinate Playback Loop**: Replay simulated routes using dynamic mathematical animation systems drawing trails chronologically.
* **Playback Speed and Status Scrubber**: Native timeline range slider allowing back-office analysts to scrub back-and-forth along the chronologic trail, analyzing speeds at individual coordinates.
* **Aggregate Route Metrics**: Displays overall route point counts, peaks in speed (km/h), and absolute timestamps.

### ⚖️ "Cash Before/After" Compliance Engine
* **Pre-Operating Capital Verification**: Automated system matching today’s starting balance with yesterday’s submitted closing balance, flagging discrepancy leaks in real time.
* **Granular Logs Tracking**: Captures operational fuel costs, regulatory levies, garage commissions, parking fees, and gross revenues.
* **Submission Status Stepper**: Interactive inspector checkoff loop permitting administrators to change submission statuses (`Pending`, `Approved`, or `Failed`).

---

## 3. Technical Core Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend Framework** | React 19 (TypeScript) | Formulates fast, reactive visual layouts using functional hooks. |
| **Server Engine** | Express v4 (TypeScript) | Serves custom REST API endpoints, provides middleware protection, and handles static assets. |
| **Bundler & Tooling** | Vite v6 & tsx | Hot compiler and direct runtime TypeScript runner for dev server boots. |
| **Aesthetic Framework**| Tailwind CSS | Utilizes customized theme palettes, fluid bento grids, and high-contrast typography. |
| **Interactive Map Layer** | Leaflet | Leverages OpenStreetMap telemetry rendering maps with smooth coordinate overlays. |
| **SVG Visual Indicators**| Lucide React | High-contrast visual iconography representing navigational, tracking, and metric stats. |
| **Build Compiler** | esbuild | Compiles server-side modules to single, optimized CommonJS files (`dist/server.cjs`). |

---

## 4. Operation & Manual Guide

### Driver Operations Guide

Follow these steps when operating the driver terminal during a shift:

```
[Login as Driver] ➔ [Submit "Cash Before" Intake Form] ➔ [Turn GPS On] ➔ [START TRIP]
                                                                        │
[Log End-of-Day Revenues / Tolls / Expenses] 🖚 [Complete Shift] 🗠 [Pause/Resume Breaks]
```

1. **Dashboard Check-In**: Login using your user credentials to access your Driver Dashboard.
2. **Submit Daily Balance (Cash Before)**: Enter your starting cash-in-hand before beginning the fleet rotation to ensure automatic backend audits approve your balances.
3. **Turn GPS Transmitter On**: Under the **Active Trip Geolocation Cockpit**, toggle **GPS Broadcast** to "Enabled" to link your local satellite transceiver with back-office tracking boards. 
4. **Trigger Active Voyage**: Click **START SHIFT TRIP**. As you navigate, the telemetry tracker logs accumulated run distances in kilometers.
5. **Manage Breaks**: Use **Pause** when taking lunch reviews or vehicle check breaks, and **Resume** once ready to resume driving. 
6. **Log Financial Entries**: At the end of your shift, capture total earnings, fuel expenditure, maintenance charges, and standard cash summaries before selecting **Complete**.

---

### Administrator Operations Guide

Follow these instructions when monitoring and managing operations from the command suite:

```
                  ┌────────────── Admin Suite ──────────────┐
                  │                                         │
        [Audit Compliance Logs]                  [Live Fleet GPS Map]
                  │                                         │
   - Inspect Balance Discrepancies          - Spotlight Active Vehicles Node Click
   - Approve / Fail Daily Reports           - Compile Historic Trails Route Replay
```

1. **Inspector Panel (Compliance Audit Logs)**:
   * Navigate to the **Compliance Monitor** tab.
   * Sort entries by date or driver profile using input filters.
   * Observe color-coded financial metrics. Red flags show critical discrepancies where starting capital deviates from expected previous closures.
   * Update operational evaluations by changing form validations to **Approved** or **Failed**.
2. **Interactive Live Fleet Map**:
   * Toggle to the **Live Fleet GPS Map** subheader. 
   * View current positional indicators rendered as pin points across active Lagos roadways.
   * Click any active personnel profile inside the right-hand **Active Fleet Status** sidebar to zoom in and snap directly to their mapping node.
3. **Route Replay Tracking Audit**:
   * Navigate to the **Historical Route Replay** card on the right-hand sidebar.
   * Pick any operator and select the operating date of interest.
   * Press **Compile Path History** to compile their recorded coordinates.
   * Click **Play Route Trail** to trigger animated playback following exact routes, or manual scrub the timeline slider to audit transit velocities.

---

## 5. Getting Started & Local Execution

### Prerequisites
* **Node.js**: Minimum version `v18+` or `v20+` is highly recommended.
* **NPM**: Built-in packages manager delivered alongside your Node environment.

### Environment Variables Setup
Initialize environment configurations inside your system root directory. Ensure a `.env` file exists with relevant options. Refer to `.env.example` configurations for guidelines:

```env
# Core runtime
NODE_ENV=development
PORT=3001
APP_URL=http://localhost:3001
MONGODB_URI=mongodb://mongodb:27017/adexng

# Security
JWT_SECRET=replace-with-a-long-random-jwt-secret
PASSWORD_SALT=replace-with-a-long-random-password-salt

# Notifications
SMTP_HOST=smtp.example.com
SMTP_USER=
SMTP_PASSWORD=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=

# Uploads
UPLOAD_PROVIDER=local
AWS_S3_BUCKET=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
```

The repository now includes both `.env.example` and a local `.env` template. Replace placeholder values before deploying. The current runtime reads configuration through a central env loader, so Docker and direct Node startup use the same values.

---

### Development Start Steps

1. **Install Local Project Dependencies**:
   Install all compiled dependencies from package definitions:
   ```bash
   npm install
   ```

2. **Boot Live Development Environment**:
   Fire up the developer environment, which loads our backend Express server and handles Vite hot module mounting in dynamic ports:
   ```bash
   npm run dev
   ```
   * *Note*: The default app URL is `http://localhost:3001` unless overridden in `.env`.

3. **Verify App Live State**:
   Open a browser to `http://localhost:3001` or check the designated URL dashboard indicators to explore your frontend applet.

---

### Build and Production Server Deployment

We use Node-native esbuild configurations to bundle TypeScript modules before production execution inside standard containers. 

1. **Compile Production Artifacts**:
   Run the build script to bundle client assets and compile backend routing paths:
   ```bash
   npm run build
   ```
   * This generates static client configurations in `/dist` and compiles a bundled, optimized CommonJS file at `dist/server.cjs`.

2. **Run Production Server**:
   Launch the compiled enterprise production bundle:
   ```bash
   npm start
   ```

   Or rebuild the Docker stack with the new environment file:
   ```bash
   docker compose up --build -d
   ```

3. **Verify and Audit Lint Formats**:
   Keep development patterns clean and free of syntax errors by invoking the TS compiler checking routines:
   ```bash
   npm run lint
   ```

---

## 6. API & Architecture Map

Below is a map of the file system structure for reference during developer onboarding:

```
├── server.ts                 # Main Express server router and setup configuration
├── src/
│   ├── App.tsx               # Primary interface orchestrator and design frame
│   ├── main.tsx              # React mounting structure
│   ├── index.css             # Unified Tailwind styling sheet definitions
│   ├── types.ts              # Declarative type structures and entity models
│   ├── components/
│   │   └── LeafletMap.tsx   # Custom Leaflet GIS dynamic mapping component
│   └── server/               # Modular Express API routing paths
│       ├── authMiddleware.ts # User session protection structures
│       ├── authRoutes.ts     # User sessions (Driver, Admin login actions)
│       ├── driverRoutes.ts   # Driver databases registries
│       ├── tripRoutes.ts     # Operator shift session trackers (Voyage Logs)
│       └── locationRoutes.ts # Dynamic GPS telemetry routing endpoints
```
