# Company Filings Storytelling Dashboard

A responsive web application that transforms raw company filing JSON records into a clear, verifiable business story — designed so a business owner can understand a company's journey within one minute.

## Problem Solved

Raw company filings are scattered across forms, mixed financial units (`rupees`, `lakhs`, `crores`), inconsistent date formats, duplicate IDs, revised statements, and missing years. This dashboard normalizes and audits every record deterministically in the browser without silently modifying or discarding source data.

## Key Features

- **One-Minute Business Story**: Executive summary headline, factual takeaways, and headline KPIs using verified reported figures.
- **Financial Unit Dropdown**: Defaults to **Lakhs (`₹ L`)**, with instant switching to **Crores (`₹ Cr`)** or **Rupees (`₹`)**.
- **Interactive Charts & Breakdown Table**:
  - Revenue and Profit/Loss charts built with Recharts.
  - Explicit gap handling for missing financial years (never treated as zero).
  - Safe growth labels that suppress misleading percentages from zero, negative, or missing-year bases.
  - No hypothetical overrides — flagged unit anomalies keep their exact reported values and are highlighted clearly for review.
- **Chronological Business Timeline**: Incorporation, director appointments/resignations, share allotments, loans, repayments (with date-conflict badges), and annual returns.
- **Data Quality & Audit Trail**: Severity-filterable report (`Critical`, `Warning`, `Info`) explaining *what happened*, *how it was handled*, and *why*, plus an expandable raw-vs-normalized table preserving every original record.
- **Strict `.json` Upload & IndexedDB Persistence**: Supports file selection and drag-and-drop (strictly `.json` only with timestamped upload logs) and saves valid uploads in IndexedDB so they persist across reloads or browser crashes.

## Tech Stack

- **Frontend**: React 18, TypeScript (strict), Vite
- **Styling**: Tailwind CSS (mobile-first responsive layout)
- **Charts**: Recharts
- **Validation**: Zod
- **Storage**: Browser IndexedDB (client-side only; no backend or database server)
- **Icons**: Lucide React
- **Testing**: Vitest + React Testing Library

## Architecture

All data processing lives in pure, framework-free TypeScript modules under `src/pipeline/`:

1. `validate.ts` — Strict `.json` file checks and Zod runtime schema validation.
2. `normalize.ts` — Date parsing (`YYYY-MM-DD`, `DD/MM/YYYY`), Indian FY derivation, and INR unit scaling.
3. `deduplicate.ts` — Confirmed vs. potential duplicate separation and explicit revised-filing selection.
4. `financials.ts` — Continuous FY series, explicit missing years, net margins, and safe YoY calculations.
5. `timeline.ts` — Chronological event extraction, board roster reconstruction, and loan conflict pairing.
6. `anomalies.ts` — Deterministic data-quality and anomaly detection.
7. `narrative.ts` — Verifiable executive summary and year-by-year factual notes.
8. `index.ts` — Orchestrates the complete pipeline.

UI components under `src/components/` consume the processed output directly. Uploaded files are persisted via `src/storage/indexedDb.ts`.

## Getting Started

```bash
npm install
npm run dev
```

## Scripts

```bash
npm run dev        # Start local development server
npm run typecheck  # Run TypeScript strict checks
npm run lint       # Run ESLint
npm test           # Run Vitest unit & integration suite
npm run build      # Typecheck and build production bundle
```

## Environment & Security

This application runs entirely client-side with **no backend, no AI API calls, and no API keys required**. The original sample dataset (`filings.json`) is read-only and never modified.
