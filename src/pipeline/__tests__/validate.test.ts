import { describe, expect, it } from 'vitest';
import sampleData from '../../../filings.json';
import {
  parseAndValidateJsonString,
  validateJsonFile,
  validateParsedDataset,
} from '../validate';

describe('validateJsonFile', () => {
  it('accepts valid .json files', () => {
    const file = new File(['{"company":"Acme","filings":[]}'], 'test.json', {
      type: 'application/json',
    });
    expect(validateJsonFile(file)).toEqual({ valid: true, error: null });
  });

  it('rejects non-json extensions with user-friendly message', () => {
    const csv = new File(['a,b,c'], 'data.csv', { type: 'text/csv' });
    const pdf = new File(['%PDF'], 'report.pdf', { type: 'application/pdf' });
    const txt = new File(['hello'], 'notes.txt', { type: 'text/plain' });

    expect(validateJsonFile(csv).valid).toBe(false);
    expect(validateJsonFile(csv).error).toMatch(/only \.json files are allowed/i);
    expect(validateJsonFile(pdf).valid).toBe(false);
    expect(validateJsonFile(txt).valid).toBe(false);
  });

  it('rejects empty .json files', () => {
    const empty = new File([''], 'empty.json', { type: 'application/json' });
    const res = validateJsonFile(empty);
    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/empty/i);
  });

  it('rejects .json extension with wrong MIME type', () => {
    const spoofed = new File(['<html/>'], 'fake.json', { type: 'text/html' });
    const res = validateJsonFile(spoofed);
    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/doesn't appear to be a valid \.json/i);
  });
});

describe('parseAndValidateJsonString', () => {
  it('handles empty JSON string', () => {
    const res = parseAndValidateJsonString('   ');
    expect(res.ok).toBe(false);
    expect(res.fatalError).toMatch(/empty/i);
  });

  it('handles invalid JSON syntax', () => {
    const res = parseAndValidateJsonString('{ invalid json ');
    expect(res.ok).toBe(false);
    expect(res.fatalError).toMatch(/couldn't read this file/i);
  });

  it('rejects arrays and primitives at root', () => {
    expect(parseAndValidateJsonString('[]').ok).toBe(false);
    expect(parseAndValidateJsonString('"hello"').ok).toBe(false);
  });

  it('accepts empty filings array with info notice', () => {
    const res = parseAndValidateJsonString('{"company":"Empty Co","filings":[]}');
    expect(res.ok).toBe(true);
    expect(res.filings).toHaveLength(0);
    expect(res.issues.some((i) => i.code === 'EMPTY_FILINGS')).toBe(true);
  });

  it('flags unsupported form types without dropping them', () => {
    const res = parseAndValidateJsonString(
      JSON.stringify({
        company: 'Test Co',
        filings: [{ id: 'X1', form: 'Mystery form', filed: '2024-01-01' }],
      })
    );
    expect(res.ok).toBe(true);
    expect(res.filings).toHaveLength(1);
    expect(res.issues.some((i) => i.code === 'UNSUPPORTED_FORM')).toBe(true);
  });

  it('flags unexpected field types and missing IDs/dates', () => {
    const res = parseAndValidateJsonString(
      JSON.stringify({
        company: 'Edge Co',
        filings: [{ form: 'Accounts', unit: 'lakhs', revenue: 'not-a-number', profit: null }],
      })
    );
    expect(res.ok).toBe(true);
    expect(res.issues.some((i) => i.code === 'FORM_FIELD_TYPE')).toBe(true);
    expect(res.issues.some((i) => i.code === 'MISSING_FILING_ID')).toBe(true);
    expect(res.issues.some((i) => i.code === 'MISSING_FILING_DATE')).toBe(true);
  });

  it('validates the bundled filings.json cleanly with all 19 records intact', () => {
    const res = validateParsedDataset(sampleData);
    expect(res.ok).toBe(true);
    expect(res.companyName).toBe('Tarangini Packaging Private Limited');
    expect(res.filings).toHaveLength(19);
    expect(res.issues).toHaveLength(0);
  });
});
