import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('Dashboard UI integration', () => {
  it('renders Tarangini Packaging story, charts, timeline, and quality report by default in Lakhs', async () => {
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /Tarangini Packaging Private Limited/i })
    ).toBeInTheDocument();

    const unitSelect = screen.getByLabelText(/display financial unit/i) as HTMLSelectElement;
    expect(unitSelect.value).toBe('lakhs');

    // Confirms NO hypothetical preview toggle exists
    expect(screen.queryByText(/preview if/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/hypothetical/i)).not.toBeInTheDocument();

    // Latest revenue displayed in Lakhs by default
    expect(screen.getAllByText(/₹1,124\.60 L/).length).toBeGreaterThan(0);

    // Switch dropdown to Crores
    fireEvent.change(unitSelect, { target: { value: 'crores' } });
    expect(screen.getAllByText(/₹11\.25 Cr/).length).toBeGreaterThan(0);

    // Switch dropdown to Rupees
    fireEvent.change(unitSelect, { target: { value: 'rupees' } });
    expect(screen.getAllByText(/₹11,24,60,000/).length).toBeGreaterThan(0);
  });

  it('rejects non-json file uploads with user-friendly error log', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Tarangini Packaging Private Limited/i });

    fireEvent.click(screen.getByRole('button', { name: /upload json/i }));

    const fileInput = screen.getByLabelText(/choose json file/i);
    const badFile = new File(['col1,col2\n1,2'], 'notes.csv', { type: 'text/csv' });

    fireEvent.change(fileInput, { target: { files: [badFile] } });

    await waitFor(() => {
      expect(screen.getByText(/only \.json files are allowed/i)).toBeInTheDocument();
    });
  });

  it('filters anomalies and toggles the raw-vs-normalized audit trail', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: /Tarangini Packaging Private Limited/i });

    fireEvent.click(screen.getByRole('button', { name: /^critical/i }));
    expect(
      screen.getByRole('heading', { name: /suspected unit mismatch/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /loan repaid dated before loan registered/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /show raw vs\. normalized audit trail/i }));
    expect(screen.getByText(/29\/10\/2019/)).toBeInTheDocument();
  });
});
