import type {
  DeduplicationResult,
  FilingLineageRecord,
  NormalizedFiling,
  RevisionComparison,
} from './types';

function contentSignature(f: NormalizedFiling): string {
  return JSON.stringify({
    form: f.form,
    filedDate: f.filedDate,
    fy: f.effectiveFinancialYear,
    revenueInr: f.revenueInr,
    profitInr: f.profitInr,
    capitalInr: f.capitalInr,
    shareholders: f.shareholders,
    shares: f.shares,
    raisedInr: f.raisedInr,
    lender: f.lender,
    amountInr: f.amountInr,
    directorName: f.directorName,
    directors: f.directors,
    note: f.note,
  });
}

function isRevisedNote(note: string | null): boolean {
  if (!note) return false;
  return /\brevis(ed|ion)\b/i.test(note);
}

function compareRevisionPriority(a: NormalizedFiling, b: NormalizedFiling): number {
  // Higher return value means `a` should be preferred over `b`
  const aRev = isRevisedNote(a.note) ? 1 : 0;
  const bRev = isRevisedNote(b.note) ? 1 : 0;
  if (aRev !== bRev) return aRev - bRev;

  const aDate = a.filedDate ?? '';
  const bDate = b.filedDate ?? '';
  if (aDate !== bDate) return aDate.localeCompare(bDate);

  // Tie-breaker: higher filing ID or later source index
  return a.sourceIndex - b.sourceIndex;
}

/**
 * Separates confirmed duplicates, potential duplicates, and revised Accounts filings.
 * Never silently discards any record — every input record appears in `lineage`.
 */
export function deduplicateAndResolveRevisions(
  filings: NormalizedFiling[]
): DeduplicationResult {
  const lineage: FilingLineageRecord[] = [];
  const confirmedDuplicates: FilingLineageRecord[] = [];
  const potentialDuplicates: FilingLineageRecord[] = [];
  const supersededRevisions: FilingLineageRecord[] = [];
  const revisions: RevisionComparison[] = [];

  // Step 1: Detect duplicate IDs (confirmed vs potential)
  const seenById = new Map<string, NormalizedFiling[]>();
  const afterIdDedup: NormalizedFiling[] = [];

  for (const filing of filings) {
    if (!filing.id) {
      afterIdDedup.push(filing);
      continue;
    }

    const existingList = seenById.get(filing.id);
    if (!existingList) {
      seenById.set(filing.id, [filing]);
      afterIdDedup.push(filing);
      continue;
    }

    const sig = contentSignature(filing);
    const exactMatch = existingList.find((prev) => contentSignature(prev) === sig);

    if (exactMatch) {
      // Prefer keeping the ISO-formatted date record as canonical if the earlier one was non-ISO
      if (exactMatch.dateFormat !== 'iso' && filing.dateFormat === 'iso') {
        const swapIdx = afterIdDedup.indexOf(exactMatch);
        if (swapIdx !== -1) afterIdDedup[swapIdx] = filing;
        existingList.push(filing);

        const dupRecord: FilingLineageRecord = {
          filing: exactMatch,
          disposition: 'confirmed-duplicate',
          replacedBySourceIndex: filing.sourceIndex,
          replacedById: filing.id,
          reason: `Identical filing ID (${filing.id}) and normalized content; retained ISO-dated record and preserved non-ISO copy ("${exactMatch.rawFiled}").`,
        };
        confirmedDuplicates.push(dupRecord);
        lineage.push(dupRecord);
      } else {
        const dupRecord: FilingLineageRecord = {
          filing,
          disposition: 'confirmed-duplicate',
          replacedBySourceIndex: exactMatch.sourceIndex,
          replacedById: exactMatch.id,
          reason: `Identical filing ID (${filing.id}) and normalized content matched record #${exactMatch.sourceIndex + 1}.`,
        };
        confirmedDuplicates.push(dupRecord);
        lineage.push(dupRecord);
      }
    } else {
      // Same filing ID, different content -> potential duplicate / conflict (keep in active list but flag)
      const first = existingList[0]!;
      existingList.push(filing);
      const potRecord: FilingLineageRecord = {
        filing,
        disposition: 'potential-duplicate',
        replacedBySourceIndex: first.sourceIndex,
        replacedById: first.id,
        reason: `Filing ID "${filing.id}" appears more than once with differing values. Flagged for review.`,
      };
      potentialDuplicates.push(potRecord);
      lineage.push(potRecord);
      afterIdDedup.push(filing);
    }
  }

  // Step 2: Resolve original vs revised Accounts filings for the same financial year
  const accountsByFy = new Map<string, NormalizedFiling[]>();
  const nonAccountsOrNoFy: NormalizedFiling[] = [];

  for (const filing of afterIdDedup) {
    if (filing.form === 'Accounts' && filing.effectiveFinancialYear) {
      const list = accountsByFy.get(filing.effectiveFinancialYear) ?? [];
      list.push(filing);
      accountsByFy.set(filing.effectiveFinancialYear, list);
    } else {
      nonAccountsOrNoFy.push(filing);
    }
  }

  const canonicalFilings: NormalizedFiling[] = [...nonAccountsOrNoFy];

  for (const [fy, group] of accountsByFy.entries()) {
    if (group.length === 1) {
      canonicalFilings.push(group[0]!);
      continue;
    }

    const sorted = [...group].sort((a, b) => compareRevisionPriority(b, a));
    const winner = sorted[0]!;
    canonicalFilings.push(winner);

    for (let i = 1; i < sorted.length; i++) {
      const older = sorted[i]!;
      const revDelta =
        winner.revenueInr !== null && older.revenueInr !== null
          ? winner.revenueInr - older.revenueInr
          : null;
      const profDelta =
        winner.profitInr !== null && older.profitInr !== null
          ? winner.profitInr - older.profitInr
          : null;

      const reason = isRevisedNote(winner.note)
        ? `Selected ${winner.id ?? 'later filing'} marked "Revised" (filed ${winner.filedDate ?? 'unknown'}) over ${older.id ?? 'earlier filing'} (filed ${older.filedDate ?? 'unknown'}).`
        : `Multiple Accounts filings found for FY ${fy}; selected later filing ${winner.id ?? 'unknown'} (${winner.filedDate ?? 'unknown'}).`;

      revisions.push({
        financialYear: fy,
        original: older,
        revised: winner,
        revenueDeltaInr: revDelta,
        profitDeltaInr: profDelta,
        reason,
      });

      const supRecord: FilingLineageRecord = {
        filing: older,
        disposition: 'superseded-revision',
        replacedBySourceIndex: winner.sourceIndex,
        replacedById: winner.id,
        reason,
      };
      supersededRevisions.push(supRecord);
      // Avoid double-entering a filing that was already recorded as potential-duplicate
      const existingIdx = lineage.findIndex((l) => l.filing.sourceIndex === older.sourceIndex);
      if (existingIdx === -1) {
        lineage.push(supRecord);
      }
    }
  }

  // Record canonical entries in lineage (skip ones already listed as potential-duplicate)
  const potentialIndexes = new Set(potentialDuplicates.map((p) => p.filing.sourceIndex));
  for (const filing of canonicalFilings) {
    if (!potentialIndexes.has(filing.sourceIndex)) {
      lineage.push({ filing, disposition: 'canonical' });
    }
  }

  // Keep canonical list ordered by sourceIndex for stability
  canonicalFilings.sort((a, b) => a.sourceIndex - b.sourceIndex);
  lineage.sort((a, b) => a.filing.sourceIndex - b.filing.sourceIndex);

  return {
    canonicalFilings,
    confirmedDuplicates,
    potentialDuplicates,
    supersededRevisions,
    revisions,
    lineage,
  };
}
