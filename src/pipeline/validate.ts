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
      error: `"${fileName || 'This file'}" isn't supported yet. Only .json files are allowed for now.`,
    };
  }

  if (mime && !ALLOWED_JSON_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      error: `"${fileName}" doesn't appear to be a valid .json filings file. Please check the file and try again.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `"${fileName}" is empty. Please upload a .json file that contains company filings.`,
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
    return emptyFailure('This file is empty. Please upload a .json file containing company filings.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return emptyFailure(
      "We couldn't read this file because its format appears damaged or incomplete. Please check the .json file and try again."
    );
  }

  return validateParsedDataset(parsed);
}

/**
 * Validates an already-parsed JavaScript value (e.g., bundled `filings.json`).
 */
export function validateParsedDataset(parsed: unknown): IngestedDataset {
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return emptyFailure(
      "This file doesn't look like a company filings file. Please upload a .json file containing a list of filings."
    );
  }

  const rootCheck = rootSchema.safeParse(parsed);
  if (!rootCheck.success) {
    return emptyFailure(
      "We couldn't find a list of filings in this file. Please upload a valid company filings .json file."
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
        message: `Entry #${index + 1} could not be read because its details were in an unexpected format.`,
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
          message: `Entry #${index + 1}${filingId ? ` (${filingId})` : ''} has an unrecognized filing type ("${record.form}"), so it was kept under Company Filings for review.`,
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
