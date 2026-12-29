import { formatMoney, formatNumber } from '../utils/format';
import type {
  BusinessEvent,
  BusinessEventType,
  DisplayUnit,
  NormalizedFiling,
  TimelineResult,
} from './types';

const FORM_TO_EVENT_TYPE: Partial<Record<string, BusinessEventType>> = {
  Incorporation: 'incorporation',
  'Director joined': 'director_joined',
  'Director left': 'director_left',
  'Share allotment': 'share_allotment',
  'Loan registered': 'loan_registered',
  'Loan repaid': 'loan_repaid',
  'Annual return': 'annual_return',
};

function describeEvent(filing: NormalizedFiling, type: BusinessEventType, unit: DisplayUnit): {
  title: string;
  description: string;
  amountInr: number | null;
} {
  switch (type) {
    case 'incorporation': {
      const dirs = filing.directors.length > 0 ? filing.directors.join(', ') : 'not listed';
      const cap = filing.capitalInr !== null ? formatMoney(filing.capitalInr, unit) : 'not listed';
      return {
        title: 'Company incorporated',
        description: `Initial directors: ${dirs}. Authorized/paid-up capital: ${cap}.`,
        amountInr: filing.capitalInr,
      };
    }
    case 'director_joined':
      return {
        title: 'Director appointed',
        description: `${filing.directorName ?? 'Unnamed director'} joined the board.`,
        amountInr: null,
      };
    case 'director_left':
      return {
        title: 'Director resigned',
        description: `${filing.directorName ?? 'Unnamed director'} stepped down from the board.`,
        amountInr: null,
      };
    case 'share_allotment': {
      const raised = filing.raisedInr !== null ? formatMoney(filing.raisedInr, unit) : 'amount unlisted';
      const shareText = filing.shares !== null ? `${formatNumber(filing.shares)} shares` : 'shares unlisted';
      return {
        title: 'Share allotment',
        description: `Issued ${shareText} raising ${raised}.`,
        amountInr: filing.raisedInr,
      };
    }
    case 'loan_registered': {
      const amt = filing.amountInr !== null ? formatMoney(filing.amountInr, unit) : 'amount unlisted';
      return {
        title: 'Loan registered',
        description: `Facility of ${amt} registered with ${filing.lender ?? 'unnamed lender'}.`,
        amountInr: filing.amountInr,
      };
    }
    case 'loan_repaid': {
      const amt = filing.amountInr !== null ? formatMoney(filing.amountInr, unit) : 'amount unlisted';
      return {
        title: 'Loan repaid',
        description: `Repayment of ${amt} recorded for ${filing.lender ?? 'unnamed lender'}.`,
        amountInr: filing.amountInr,
      };
    }
    case 'annual_return': {
      const sh = filing.shareholders !== null ? `${formatNumber(filing.shareholders)} shareholders` : 'shareholder count unlisted';
      return {
        title: `Annual return (FY ${filing.effectiveFinancialYear ?? 'unknown'})`,
        description: `Compliance filing reporting ${sh}.`,
        amountInr: null,
      };
    }
  }
}

/**
 * Extracts chronological business events, board roster progression, shareholder history,
 * missing annual returns, and loan registration/repayment conflict pairs.
 */
export function buildTimeline(
  canonicalFilings: NormalizedFiling[],
  recordedAndMissingYears: string[],
  displayUnit: DisplayUnit = 'lakhs'
): TimelineResult {
  const events: BusinessEvent[] = [];

  for (const filing of canonicalFilings) {
    const type = FORM_TO_EVENT_TYPE[filing.form];
    if (!type) continue;
    const { title, description, amountInr } = describeEvent(filing, type, displayUnit);
    events.push({
      id: `${filing.id ?? 'NOID'}-${filing.sourceIndex}`,
      sourceIndex: filing.sourceIndex,
      filingId: filing.id,
      type,
      form: filing.form,
      filedDate: filing.filedDate,
      rawFiled: filing.rawFiled,
      financialYear: filing.effectiveFinancialYear,
      financialYearSource: filing.financialYearSource,
      title,
      description,
      amountInr,
      shareholders: filing.shareholders,
      shares: filing.shares,
      directors: filing.directors,
      directorName: filing.directorName,
      lender: filing.lender,
      hasChronologyConflict: false,
    });
  }

  // Sort chronologically by ISO filing date; undated events placed at end in source order
  events.sort((a, b) => {
    if (a.filedDate && b.filedDate && a.filedDate !== b.filedDate) {
      return a.filedDate.localeCompare(b.filedDate);
    }
    if (a.filedDate && !b.filedDate) return -1;
    if (!a.filedDate && b.filedDate) return 1;
    return a.sourceIndex - b.sourceIndex;
  });

  // Track loan register/repay pairs and flag chronological conflicts
  const loanPairs: TimelineResult['loanPairs'] = [];
  const registeredLoans = events.filter((e) => e.type === 'loan_registered');
  const repaidLoans = events.filter((e) => e.type === 'loan_repaid');
  const matchedRepaidIds = new Set<string>();

  for (const reg of registeredLoans) {
    const match = repaidLoans.find(
      (rep) =>
        !matchedRepaidIds.has(rep.id) &&
        (rep.lender ?? '').toLowerCase() === (reg.lender ?? '').toLowerCase() &&
        (rep.amountInr === null || reg.amountInr === null || rep.amountInr === reg.amountInr)
    );
    if (match) {
      matchedRepaidIds.add(match.id);
      const conflict = Boolean(reg.filedDate && match.filedDate && match.filedDate < reg.filedDate);
      if (conflict) {
        reg.hasChronologyConflict = true;
        match.hasChronologyConflict = true;
      }
      loanPairs.push({
        lender: reg.lender ?? 'Unknown lender',
        amountInr: reg.amountInr ?? match.amountInr,
        registered: reg,
        repaid: match,
        hasChronologyConflict: conflict,
      });
    } else {
      loanPairs.push({
        lender: reg.lender ?? 'Unknown lender',
        amountInr: reg.amountInr,
        registered: reg,
        repaid: null,
        hasChronologyConflict: false,
      });
    }
  }

  for (const rep of repaidLoans) {
    if (!matchedRepaidIds.has(rep.id)) {
      loanPairs.push({
        lender: rep.lender ?? 'Unknown lender',
        amountInr: rep.amountInr,
        registered: null,
        repaid: rep,
        hasChronologyConflict: false,
      });
    }
  }

  // Reconstruct active director roster
  const directorSet = new Set<string>();
  for (const ev of events) {
    if (ev.type === 'incorporation') {
      ev.directors.forEach((d) => directorSet.add(d));
    } else if (ev.type === 'director_joined' && ev.directorName) {
      directorSet.add(ev.directorName);
    } else if (ev.type === 'director_left' && ev.directorName) {
      directorSet.delete(ev.directorName);
    }
  }

  // Shareholder progression from annual returns
  const shareholderHistory: TimelineResult['shareholderHistory'] = [];
  const annualReturnYears = new Set<string>();
  for (const ev of events) {
    if (ev.type === 'annual_return' && ev.financialYear) {
      annualReturnYears.add(ev.financialYear);
      if (ev.shareholders !== null) {
        shareholderHistory.push({
          financialYear: ev.financialYear,
          count: ev.shareholders,
          filedDate: ev.filedDate,
        });
      }
    }
  }
  shareholderHistory.sort((a, b) => a.financialYear.localeCompare(b.financialYear));

  const missingAnnualReturnYears = recordedAndMissingYears.filter(
    (fy) => !annualReturnYears.has(fy)
  );

  return {
    events,
    currentDirectors: Array.from(directorSet),
    shareholderHistory,
    missingAnnualReturnYears,
    loanPairs,
  };
}
