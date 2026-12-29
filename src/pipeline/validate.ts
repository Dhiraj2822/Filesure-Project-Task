import { z } from 'zod';
import type { IngestedDataset, KnownFormType, RawFiling, ValidationIssue } from './types';

export const KNOWN_FORMS: ReadonlySet<KnownFormType> = new Set([
  'Incorporation',
  'Accounts',
  'Annual return',
  'Share allotment',
  'Loan registered',
  'Loan repaid',
  'Director left',
  'Director joined',
]);

const ALLOWED_JSON_MIME_TYPES = new Set([
  'application/json',
  'text/json',
  '', // Some browsers/OS leave MIME empty for .json files
]);

export interface FileCheckResult {
  valid: boolean;
  error: string | null;
}

/**
 * Strictly allows only `.json` files. Rejects other extensions and incompatible MIME types
 * with clear, user-friendly error messages.
 */
export function validateJsonFile(file: File): FileCheckResult {
  const fileName = file.name.trim();
  const hasJsonExtension = fileName.toLowerCase().endsWith('.json');
  const mime = (file.type || '').toLowerCase().trim();

  if (!hasJsonExtension) {
    return {
      valid: false,
      error: `Invalid file "${fileName || 'unknown'}". Only .json files are allowed.`,
    };
  }

  if (mime && !ALLOWED_JSON_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      error: `File "${fileName}" has unsupported type "${mime}". Please upload a valid JSON file (.json).`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `File "${fileName}" is empty. Please provide a JSON file containing company filings.`,
    };
  }

  return { valid: true, error: null };
}

const rootSchema = z
  .object({
    company: z.string().optional(),
    note: z.string().optional(),
    filings: z.array(z.unknown()),
  })
  .passthrough();

const baseFilingSchema = z
  .object({
    id: z.string().min(1).nullable().optional(),
    form: z.string().min(1),
    filed: z.string().min(1).nullable().optional(),
    financial_year: z.string().nullable().optional(),
    note: z.string().nullable().optional(),
  })
  .passthrough();

const accountsExtras = z
  .object({
    unit: z.string().nullable().optional(),
    revenue: z.number().finite().nullable().optional(),
    profit: z.number().finite().nullable().optional(),
  })
  .passthrough();

const incorporationExtras = z
  .object({
    directors: z.array(z.string()).nullable().optional(),
    capital_inr: z.number().finite().nullable().optional(),
  })
  .passthrough();

const annualReturnExtras = z
  .object({
    shareholders: z.number().finite().nullable().optional(),
  })
  .passthrough();

const shareAllotmentExtras = z
  .object({
    shares: z.number().finite().nullable().optional(),
    raised_inr: z.number().finite().nullable().optional(),
  })
  .passthrough();

const loanExtras = z
  .object({
    lender: z.string().nullable().optional(),
    amount_inr: z.number().finite().nullable().optional(),
  })
  .passthrough();

const directorChangeExtras = z
  .object({
    name: z.string().nullable().optional(),
  })
  .passthrough();

function getExtraSchema(form: string) {
  switch (form) {
    case 'Accounts':
      return accountsExtras;
    case 'Incorporation':
      return incorporationExtras;
    case 'Annual return':
      return annualReturnExtras;
    case 'Share allotment':
      return shareAllotmentExtras;
    case 'Loan registered':
    case 'Loan repaid':
      return loanExtras;
    case 'Director left':
    case 'Director joined':
      return directorChangeExtras;
    default:
      return null;
  }
}

function emptyFailure(fatalError: string, issues: ValidationIssue[] = []): IngestedDataset {
  return {
    ok: false,
    companyName: 'Unknown Company',
    datasetNote: null,
    filings: [],
    issues:
      issues.length > 0
        ? issues
        : [{ code: 'FATAL_INGESTION', severity: 'critical', message: fatalError }],
    fatalError,
  };
}

/**
 * Parses a JSON string and validates the top-level object and each filing entry.
 * Preserves records with soft/schema issues rather than silently dropping them.
 */
export function parseAndValidateJsonString(rawJson: string): IngestedDataset {
  const trimmed = rawJson.trim();
  if (!trimmed) {
    return emptyFailure('The JSON input is empty. Provide a valid company filings JSON object.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return emptyFailure(`Invalid JSON syntax: ${detail}`);
  }

  return validateParsedDataset(parsed);
}

/**
 * Validates an already-parsed JavaScript value (e.g., bundled `filings.json`).
 */
export function validateParsedDataset(parsed: unknown): IngestedDataset {
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return emptyFailure(
      'Invalid dataset structure. Expected a top-level JSON object with a "filings" array.'
    );
  }

  const rootCheck = rootSchema.safeParse(parsed);
  if (!rootCheck.success) {
    return emptyFailure(
      'Missing or invalid "filings" array in JSON root. Expected { company, filings: [...] }.'
    );
  }

  const issues: ValidationIssue[] = [];
  const companyRaw = rootCheck.data.company;
  const companyName =
    typeof companyRaw === 'string' && companyRaw.trim().length > 0
      ? companyRaw.trim()
      : 'Unnamed Company';

  if (companyName === 'Unnamed Company') {
    issues.push({
      code: 'MISSING_COMPANY',
      severity: 'warning',
      field: 'company',
      message: 'Company name is missing or empty; displaying "Unnamed Company".',
    });
  }

  const datasetNote =
    typeof rootCheck.data.note === 'string' && rootCheck.data.note.trim().length > 0
      ? rootCheck.data.note.trim()
      : null;

  const filings: RawFiling[] = [];

  rootCheck.data.filings.forEach((entry, index) => {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      issues.push({
        code: 'INVALID_RECORD_TYPE',
        severity: 'critical',
        recordIndex: index,
        message: `Record #${index + 1} is not a JSON object and could not be read.`,
      });
      return;
    }

    const record = entry as RawFiling;
    const filingId = typeof record.id === 'string' ? record.id : undefined;

    const baseCheck = baseFilingSchema.safeParse(record);
    if (!baseCheck.success) {
      baseCheck.error.issues.forEach((zodIssue) => {
        const field = zodIssue.path.join('.') || undefined;
        issues.push({
          code: 'BASE_FIELD_INVALID',
          severity: field === 'form' ? 'critical' : 'warning',
          recordIndex: index,
          filingId,
          field,
          message: `Record #${index + 1}${filingId ? ` (${filingId})` : ''}: field "${field ?? 'record'}" ${zodIssue.message.toLowerCase()}.`,
        });
      });
    }

    if (typeof record.form === 'string') {
      if (!KNOWN_FORMS.has(record.form as KnownFormType)) {
        issues.push({
          code: 'UNSUPPORTED_FORM',
          severity: 'warning',
          recordIndex: index,
          filingId,
          field: 'form',
          message: `Record #${index + 1}${filingId ? ` (${filingId})` : ''} has unsupported form type "${record.form}". Kept in audit trail.`,
        });
      } else {
        const extraSchema = getExtraSchema(record.form);
        if (extraSchema) {
          const extraCheck = extraSchema.safeParse(record);
          if (!extraCheck.success) {
            extraCheck.error.issues.forEach((zodIssue) => {
              const field = zodIssue.path.join('.') || undefined;
              issues.push({
                code: 'FORM_FIELD_TYPE',
                severity: 'warning',
                recordIndex: index,
                filingId,
                field,
                message: `Record #${index + 1}${filingId ? ` (${filingId})` : ''} (${record.form}): field "${field ?? 'value'}" ${zodIssue.message.toLowerCase()}.`,
              });
            });
          }
        }
      }
    }

    // Check missing core identifiers
    if (record.id === undefined || record.id === null || record.id === '') {
      issues.push({
        code: 'MISSING_FILING_ID',
        severity: 'warning',
        recordIndex: index,
        field: 'id',
        message: `Record #${index + 1} is missing a filing ID.`,
      });
    }

    if (record.filed === undefined || record.filed === null || record.filed === '') {
      issues.push({
        code: 'MISSING_FILING_DATE',
        severity: 'warning',
        recordIndex: index,
        filingId,
        field: 'filed',
        message: `Record #${index + 1}${filingId ? ` (${filingId})` : ''} is missing a filing date.`,
      });
    }

    filings.push(record);
  });

  if (rootCheck.data.filings.length === 0) {
    issues.push({
      code: 'EMPTY_FILINGS',
      severity: 'info',
      field: 'filings',
      message: 'The uploaded dataset contains zero filing records.',
    });
  }

  return {
    ok: true,
    companyName,
    datasetNote,
    filings,
    issues,
    fatalError: null,
  };
}
