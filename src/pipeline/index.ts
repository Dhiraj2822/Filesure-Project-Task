import { detectAnomalies } from './anomalies';
import { deduplicateAndResolveRevisions } from './deduplicate';
import { buildFinancialSummary } from './financials';
import { buildNarrative } from './narrative';
import { normalizeFilings } from './normalize';
import { buildTimeline } from './timeline';
import type { DisplayUnit, IngestedDataset, ProcessedDashboardData } from './types';
import { parseAndValidateJsonString, validateParsedDataset } from './validate';

export function processIngestedDataset(
  ingestion: IngestedDataset,
  unit: DisplayUnit = 'lakhs'
): ProcessedDashboardData {
  const normalized = normalizeFilings(ingestion.filings);
  const deduplication = deduplicateAndResolveRevisions(normalized);
  const financials = buildFinancialSummary(deduplication.canonicalFilings, deduplication.revisions);
  const timeline = buildTimeline(
    deduplication.canonicalFilings,
    financials.years.map((y) => y.financialYear),
    unit
  );
  const anomalies = detectAnomalies({
    ingestion,
    normalized,
    deduplication,
    financials,
    timeline,
    unit,
  });
  const narrative = buildNarrative({
    companyName: ingestion.companyName,
    financials,
    timeline,
    anomalies,
    unit,
  });
  const unsupportedFilings = normalized.filter((f) => !f.isKnownForm);

  return {
    ingestion,
    normalizedCount: normalized.length,
    deduplication,
    financials,
    timeline,
    anomalies,
    narrative,
    unsupportedFilings,
  };
}

export function processJsonString(
  rawJson: string,
  unit: DisplayUnit = 'lakhs'
): ProcessedDashboardData {
  const ingestion = parseAndValidateJsonString(rawJson);
  return processIngestedDataset(ingestion, unit);
}

export function processParsedJson(
  parsed: unknown,
  unit: DisplayUnit = 'lakhs'
): ProcessedDashboardData {
  const ingestion = validateParsedDataset(parsed);
  return processIngestedDataset(ingestion, unit);
}
