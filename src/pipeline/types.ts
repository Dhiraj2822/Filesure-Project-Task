export type MoneyUnit = 'rupees' | 'lakhs' | 'crores';

export type DisplayUnit = 'lakhs' | 'crores' | 'rupees';

export type KnownFormType =
  | 'Incorporation'
  | 'Accounts'
  | 'Annual return'
  | 'Share allotment'
  | 'Loan registered'
  | 'Loan repaid'
  | 'Director left'
  | 'Director joined';

export type Severity = 'critical' | 'warning' | 'info';

export type LogLevel = 'info' | 'success' | 'warning' | 'error';

export interface UploadLogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
}

export interface ValidationIssue {
  code: string;
  severity: Severity;
  message: string;
  recordIndex?: number;
  filingId?: string;
  field?: string;
}

export interface RawFiling {
  id?: unknown;
  form?: unknown;
  filed?: unknown;
  financial_year?: unknown;
  note?: unknown;
  // Accounts
  unit?: unknown;
  revenue?: unknown;
  profit?: unknown;
  // Incorporation
  directors?: unknown;
  capital_inr?: unknown;
  // Annual return
  shareholders?: unknown;
  // Share allotment
  shares?: unknown;
  raised_inr?: unknown;
  // Loan
  lender?: unknown;
  amount_inr?: unknown;
  // Director changes
  name?: unknown;
  [key: string]: unknown;
}

export interface RawDataset {
  company?: unknown;
  note?: unknown;
  filings: RawFiling[];
}

export interface IngestedDataset {
  ok: boolean;
  companyName: string;
  datasetNote: string | null;
  filings: RawFiling[];
  issues: ValidationIssue[];
  fatalError: string | null;
}

export type DateFormatDetected = 'iso' | 'dmy-slash' | 'invalid' | 'missing';

export interface NormalizedFiling {
  /** Stable index in the original filings array (0-based) */
  sourceIndex: number;
  /** Original raw record preserved verbatim for traceability */
  raw: RawFiling;
  id: string | null;
  form: string;
  isKnownForm: boolean;
  rawFiled: string | null;
  /** Canonical YYYY-MM-DD date if parseable */
  filedDate: string | null;
  dateFormat: DateFormatDetected;
  /** Original financial_year value from JSON (preserved verbatim) */
  rawFinancialYear: string | null;
  /** Normalized FY label (e.g. "2021-22"), either from source or derived from filedDate */
  effectiveFinancialYear: string | null;
  financialYearSource: 'reported' | 'derived' | 'unknown';
  note: string | null;
  // Accounts fields
  rawUnit: string | null;
  normalizedUnit: MoneyUnit | null;
  rawRevenue: number | null;
  rawProfit: number | null;
  revenueInr: number | null;
  profitInr: number | null;
  // Incorporation
  directors: string[];
  capitalInr: number | null;
  // Annual return
  shareholders: number | null;
  // Share allotment
  shares: number | null;
  raisedInr: number | null;
  // Loans
  lender: string | null;
  amountInr: number | null;
  // Director changes
  directorName: string | null;
  /** Normalization-level issues tied to this filing */
  issues: ValidationIssue[];
}

export type FilingDisposition =
  | 'canonical'
  | 'confirmed-duplicate'
  | 'potential-duplicate'
  | 'superseded-revision';

export interface FilingLineageRecord {
  filing: NormalizedFiling;
  disposition: FilingDisposition;
  /** ID or sourceIndex reference of the canonical/active filing that replaced this one */
  replacedBySourceIndex?: number;
  replacedById?: string | null;
  reason?: string;
}

export interface RevisionComparison {
  financialYear: string;
  original: NormalizedFiling;
  revised: NormalizedFiling;
  revenueDeltaInr: number | null;
  profitDeltaInr: number | null;
  reason: string;
}

export interface DeduplicationResult {
  canonicalFilings: NormalizedFiling[];
  confirmedDuplicates: FilingLineageRecord[];
  potentialDuplicates: FilingLineageRecord[];
  supersededRevisions: FilingLineageRecord[];
  revisions: RevisionComparison[];
  lineage: FilingLineageRecord[];
}

export type ChangeLabelType =
  | 'percentage'
  | 'turnaround'
  | 'swing-to-loss'
  | 'from-zero'
  | 'non-consecutive'
  | 'first-year'
  | 'missing-year';

export interface MetricChange {
  type: ChangeLabelType;
  /** Percentage delta (e.g. 12.5 for +12.5%), only set when mathematically meaningful and consecutive */
  percent: number | null;
  /** Absolute delta in INR */
  deltaInr: number | null;
  /** Human-readable explanation without misleading percentages */
  label: string;
  previousFinancialYear: string | null;
}

export interface YearlyFinancialRecord {
  financialYear: string;
  startYear: number;
  isMissing: boolean;
  filing: NormalizedFiling | null;
  revision: RevisionComparison | null;
  revenueInr: number | null;
  profitInr: number | null;
  netMarginPercent: number | null;
  revenueChange: MetricChange;
  profitChange: MetricChange;
  /** Whether the company was incorporated mid-way through this FY */
  isPartialYear: boolean;
  /** Days between FY end (March 31) and filing date */
  daysToFile: number | null;
}

export interface FinancialSummary {
  years: YearlyFinancialRecord[];
  recordedYearsCount: number;
  missingYears: string[];
  latestYear: YearlyFinancialRecord | null;
  firstYear: YearlyFinancialRecord | null;
  peakRevenueYear: YearlyFinancialRecord | null;
  lossYears: string[];
}

export type BusinessEventType =
  | 'incorporation'
  | 'director_joined'
  | 'director_left'
  | 'share_allotment'
  | 'loan_registered'
  | 'loan_repaid'
  | 'annual_return';

export interface BusinessEvent {
  id: string;
  sourceIndex: number;
  filingId: string | null;
  type: BusinessEventType;
  form: string;
  filedDate: string | null;
  rawFiled: string | null;
  financialYear: string | null;
  financialYearSource: 'reported' | 'derived' | 'unknown';
  title: string;
  description: string;
  amountInr: number | null;
  shareholders: number | null;
  shares: number | null;
  directors: string[];
  directorName: string | null;
  lender: string | null;
  hasChronologyConflict: boolean;
}

export interface TimelineResult {
  events: BusinessEvent[];
  currentDirectors: string[];
  shareholderHistory: Array<{ financialYear: string; count: number; filedDate: string | null }>;
  missingAnnualReturnYears: string[];
  loanPairs: Array<{
    lender: string;
    amountInr: number | null;
    registered: BusinessEvent | null;
    repaid: BusinessEvent | null;
    hasChronologyConflict: boolean;
  }>;
}

export type AnomalyCategory =
  | 'suspected-unit-error'
  | 'chronology-conflict'
  | 'missing-financial-year'
  | 'missing-annual-return'
  | 'duplicate-record'
  | 'potential-duplicate'
  | 'revised-filing'
  | 'date-format'
  | 'late-filing'
  | 'partial-year'
  | 'validation'
  | 'unusual-movement'
  | 'negative-profit';

export interface AnomalyRevisionDetails {
  financialYear: string;
  originalId: string | null;
  originalFiledDate: string | null;
  originalRevenueInr: number | null;
  originalProfitInr: number | null;
  revisedId: string | null;
  revisedFiledDate: string | null;
  revisedRevenueInr: number | null;
  revisedProfitInr: number | null;
}

export interface AnomalyItem {
  id: string;
  category: AnomalyCategory;
  severity: Severity;
  title: string;
  financialYear: string | null;
  filingIds: string[];
  whatHappened: string;
  howHandled: string;
  whyHandled: string;
  revisionDetails?: AnomalyRevisionDetails;
}

export interface NarrativeResult {
  headline: string;
  /** Single connected, chronological plain-English paragraph for business owners */
  storyParagraph: string;
  takeaways: string[];
  yearNotes: Record<string, string>;
}

export interface ProcessedDashboardData {
  ingestion: IngestedDataset;
  normalizedCount: number;
  deduplication: DeduplicationResult;
  financials: FinancialSummary;
  timeline: TimelineResult;
  anomalies: AnomalyItem[];
  narrative: NarrativeResult;
  unsupportedFilings: NormalizedFiling[];
}
