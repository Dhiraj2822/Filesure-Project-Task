import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

function createJsonFile(payload: unknown, fileName: string): File {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const file = new File([text], fileName, { type: 'application/json' });
  Object.defineProperty(file, 'text', {
    value: async () => text,
    configurable: true,
  });
  return file;
}

const OTHER_COMPANY_FIXTURE = {
  company: 'Acme Robotics Private Limited',
  note: 'Internal fictional fixture note that must NOT render in UI.',
  filings: [
    {
      id: 'R101',
      form: 'Incorporation',
      filed: '2021-04-01',
      financial_year: null,
      directors: ['Riya Sen'],
      capital_inr: 500000,
    },
    {
      id: 'R102',
      form: 'Accounts',
      filed: '2022-09-20',
      financial_year: '2021-22',
      unit: 'lakhs',
      revenue: 55.2,
      profit: -4.2,
    },
    {
      id: 'R103',
      form: 'Annual return',
      filed: '2022-10-15',
      financial_year: '2021-22',
      shareholders: 3,
    },
    {
      id: 'R104',
      form: 'Accounts',
      filed: '2023-09-25',
      financial_year: '2022-23',
      unit: 'lakhs',
      revenue: 82.0,
      profit: 9.1,
    },
    {
      id: 'R105',
      form: 'Annual return',
      filed: '2023-10-12',
      financial_year: '2022-23',
      shareholders: 4,
    },
  ],
};

describe('Dashboard UI integration', () => {
  it('presents the one-minute business story without technical jargon or disclaimers', async () => {
    render(<App />);

    expect(
      await screen.findByRole('heading', { level: 1, name: /Tarangini Packaging Private Limited/i })
    ).toBeInTheDocument();

    // Actual filename displayed dynamically
    expect(screen.getByText('filings.json')).toBeInTheDocument();

    // Connected story paragraph visible immediately (pure business story, no issue reasoning)
    const storyCard = screen.getByText(/One-Minute Business Story/i).parentElement!;
    expect(
      within(storyCard).getByText(/began reporting accounts in FY 2016-17/i)
    ).toBeInTheDocument();
    expect(
      within(storyCard).queryByText(/earlier than the loan registration/i)
    ).not.toBeInTheDocument();
    expect(
      within(storyCard).queryByText(/unusually low/i)
    ).not.toBeInTheDocument();

    // Summary card count matches the exact Things to Check heading count
    const issuesSection = screen
      .getByRole('heading', { name: /^Things to Check \(/i })
      .closest('section')!;
    const headingMatch = issuesSection
      .querySelector('h2')
      ?.textContent?.match(/\((\d+)\)/);
    expect(headingMatch).not.toBeNull();
    const expectedCount = Number(headingMatch![1]);
    expect(screen.getByText(`See all ${expectedCount} items`)).toBeInTheDocument();

    // Technical jargon & disclaimers completely absent
    expect(screen.queryByText(/This company and every figure are made up/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Deterministic client-side analysis/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/audit notices/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/verbatim/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sample company/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sample data/i)).not.toBeInTheDocument();

    // Latest revenue warns before comparing against flagged FY 2023-24
    expect(screen.getByText(/Check FY 2023-24 before comparing/i)).toBeInTheDocument();

    // Default unit dropdown is Lakhs, switching works
    const unitSelect = screen.getByLabelText(/display financial unit/i) as HTMLSelectElement;
    expect(unitSelect.value).toBe('lakhs');
    expect(screen.getAllByText(/₹1,124\.60 L/).length).toBeGreaterThan(0);

    fireEvent.change(unitSelect, { target: { value: 'crores' } });
    expect(screen.getAllByText(/₹11\.25 Cr/).length).toBeGreaterThan(0);

    fireEvent.change(unitSelect, { target: { value: 'rupees' } });
    expect(screen.getAllByText(/₹11,24,60,000/).length).toBeGreaterThan(0);
  });

  it('uses "Loss" wording instead of negative profit in the collapsible year-by-year table', async () => {
    render(<App />);
    const toggleBtn = await screen.findByRole('button', { name: /view year-by-year numbers/i });

    fireEvent.click(toggleBtn);
    const table = screen.getByRole('table');
    expect(within(table).getByText(/Loss of ₹3\.10 L/i)).toBeInTheDocument();
    expect(within(table).getByText(/Loss of ₹22\.60 L/i)).toBeInTheDocument();
    expect(within(table).getByText(/Unreliable \(check prior year\)/i)).toBeInTheDocument();
  });

  it('switches completely to another company JSON with zero stale state', async () => {
    render(<App />);
    await screen.findByRole('heading', { level: 1, name: /Tarangini Packaging Private Limited/i });

    const fileInput = screen.getByLabelText(/upload filings file/i);
    fireEvent.change(fileInput, {
      target: { files: [createJsonFile(OTHER_COMPANY_FIXTURE, 'acme-robotics.json')] },
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: /Acme Robotics Private Limited/i })
    ).toBeInTheDocument();
    expect(screen.getByText('acme-robotics.json')).toBeInTheDocument();
    expect(screen.getByText('FY 2021-22 – FY 2022-23')).toBeInTheDocument();
    expect(screen.getAllByText(/₹82\.00 L/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Riya Sen/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Acme Robotics Private Limited began reporting/i)).toBeInTheDocument();
    expect(screen.queryByText(/Internal fictional fixture note/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tarangini Packaging/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Meera Joshi/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /Tarangini Packaging Private Limited/i })
    ).toBeInTheDocument();
    expect(screen.getByText('filings.json')).toBeInTheDocument();
  });

  it('expands interactive "Things to Check" items and toggles the Company Filings table', async () => {
    render(<App />);
    await screen.findByRole('heading', { level: 1, name: /Tarangini Packaging Private Limited/i });

    const issuesHeading = screen.getByRole('heading', { name: /^Things to Check/i });
    const issuesSection = issuesHeading.closest('section')!;
    fireEvent.click(
      within(issuesSection).getByRole('button', { name: /FY 2023-24 revenue is unusually low/i })
    );
    expect(within(issuesSection).getByText(/What we found:/i)).toBeInTheDocument();
    expect(within(issuesSection).getByText(/What we did:/i)).toBeInTheDocument();

    // Expand revised accounts item and verify both original & revised filing details
    fireEvent.click(
      within(issuesSection).getByRole('button', { name: /Revised accounts were filed for FY 2021-22/i })
    );
    expect(within(issuesSection).getAllByText(/Original filing \(S1166\)/i).length).toBeGreaterThan(0);
    expect(within(issuesSection).getAllByText(/Revised filing \(S1171\)/i).length).toBeGreaterThan(0);
    expect(within(issuesSection).getByText(/Kept for audit/i)).toBeInTheDocument();
    expect(within(issuesSection).getByText(/Used in financial view/i)).toBeInTheDocument();

    fireEvent.click(within(issuesSection).getByRole('button', { name: /view company filings/i }));
    expect(within(issuesSection).getAllByText('S1081', { selector: 'td' })).toHaveLength(2);
    expect(within(issuesSection).getByText('Used (Revised)')).toBeInTheDocument();
    expect(within(issuesSection).getByText('Original (Audit only)')).toBeInTheDocument();
  });

  it('rejects non-json and invalid json uploads without breaking the active dashboard', async () => {
    render(<App />);
    await screen.findByRole('heading', { level: 1, name: /Tarangini Packaging Private Limited/i });

    const fileInput = screen.getByLabelText(/upload filings file/i);

    fireEvent.change(fileInput, {
      target: { files: [new File(['a,b\n1,2'], 'notes.csv', { type: 'text/csv' })] },
    });
    await waitFor(() => {
      expect(screen.getByText(/"notes\.csv" isn't supported yet/i)).toBeInTheDocument();
    });

    fireEvent.change(fileInput, {
      target: { files: [createJsonFile('{ broken json', 'broken.json')] },
    });
    await waitFor(() => {
      expect(screen.getByText(/couldn't open "broken\.json"/i)).toBeInTheDocument();
    });
    expect(
      screen.getByRole('heading', { level: 1, name: /Tarangini Packaging Private Limited/i })
    ).toBeInTheDocument();
  });
});
