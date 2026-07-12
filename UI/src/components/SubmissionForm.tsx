import { useState } from 'react';
import sampleInvoices from '../../../sample-invoices.json';
import { getBackendErrorMessage } from '../utils/error';
import { InvoiceSubmission, SubmissionResponse } from '../types';

const DEPARTMENT_OPTIONS = Object.keys(sampleInvoices.budgets) as string[];

interface SubmissionFormProps {
  onSuccess: (response: SubmissionResponse) => void;
}

type ValidationResult = {
  errors: string[];
  warnings: string[];
};

function validateInvoice(form: InvoiceSubmission): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const total = Number(form.total);
  const category = form.category.trim().toLowerCase();
  const receiptPresent = Boolean(form.receiptPresent);
  const attendees = form.attendees;
  const businessJustification = form.businessJustification?.trim();
  const clientName = form.clientName?.trim();

  if (Number.isNaN(total) || total <= 0) {
    errors.push('Total amount must be a positive number.');
  }

  if (total > 25 && !receiptPresent) {
    errors.push('Receipt is required for invoices over $25.');
  }

  if (category === 'meals') {
    if (attendees === undefined || attendees === null || attendees <= 0) {
      errors.push('Attendee count is required for meal expenses.');
    }
  }

  if (category === 'entertainment' && total > 500) {
    if (!businessJustification) {
      errors.push('Business justification is required for entertainment invoices over $500.');
    }
    if (!clientName) {
      errors.push('Client name is required for entertainment invoices over $500.');
    }
  }

  if (category === 'hardware' && total > 1000) {
    warnings.push('Hardware over $1000 always requires manager approval.');
  }

  if (category === 'travel' && total > 1500) {
    warnings.push('Travel over $1500 always requires manager approval.');
  }

  if (total > 250) {
    warnings.push('Amount exceeds autonomy ceiling – will require human review.');
  }

  if (!form.department) {
    errors.push('Department must be selected.');
  }

  return { errors, warnings };
}

export function SubmissionForm({ onSuccess }: SubmissionFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [form, setForm] = useState<InvoiceSubmission>({
    vendor: '',
    invoiceNumber: '',
    total: 0,
    currency: 'USD',
    category: '',
    department: '',
    receiptPresent: false,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const nextValue =
      type === 'checkbox'
        ? (e.target as HTMLInputElement).checked
        : type === 'number'
        ? value === ''
          ? undefined
          : Number(value)
        : value;

    const nextForm = {
      ...form,
      [name]: nextValue,
    } as InvoiceSubmission;

    setForm(nextForm);
    const validation = validateInvoice(nextForm);
    setValidationErrors(validation.errors);
    setValidationWarnings(validation.warnings);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const validation = validateInvoice(form);
    setValidationErrors(validation.errors);
    setValidationWarnings(validation.warnings);

    if (validation.errors.length > 0) {
      setLoading(false);
      return;
    }

    try {
      const payload = {
        ...form,
        total: parseFloat(form.total.toString()),
      };

      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(await getBackendErrorMessage(response, 'Invoice submission failed'));
      }

      const data = await response.json();
      onSuccess(data);
      
      // Reset form
      setForm({
        vendor: '',
        invoiceNumber: '',
        total: 0,
        currency: 'USD',
        category: '',
        department: '',
        receiptPresent: false,
      });
      setValidationErrors([]);
      setValidationWarnings([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-lg shadow">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Vendor</label>
          <input
            type="text"
            name="vendor"
            value={form.vendor}
            onChange={handleChange}
            required
            className="mt-1 block w-full border border-gray-300 rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Invoice Number</label>
          <input
            type="text"
            name="invoiceNumber"
            value={form.invoiceNumber}
            onChange={handleChange}
            required
            className="mt-1 block w-full border border-gray-300 rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Total Amount</label>
          <input
            type="number"
            name="total"
            value={form.total}
            onChange={handleChange}
            step="0.01"
            required
            className="mt-1 block w-full border border-gray-300 rounded px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Currency</label>
          <select
            name="currency"
            value={form.currency}
            onChange={handleChange}
            className="mt-1 block w-full border border-gray-300 rounded px-3 py-2"
          >
            <option>USD</option>
            <option>EUR</option>
            <option>GBP</option>
            <option>JPY</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Category</label>
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            required
            className="mt-1 block w-full border border-gray-300 rounded px-3 py-2"
          >
            <option value="">Select a category</option>
            <option value="meals">Meals</option>
            <option value="entertainment">Entertainment</option>
            <option value="hardware">Hardware</option>
            <option value="travel">Travel</option>
            <option value="saas">SaaS</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Department</label>
          <select
            name="department"
            value={form.department}
            onChange={handleChange}
            required
            className="mt-1 block w-full border border-gray-300 rounded px-3 py-2"
          >
            <option value="">Select a department</option>
            {DEPARTMENT_OPTIONS.map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center">
        <input
          type="checkbox"
          name="receiptPresent"
          checked={form.receiptPresent}
          onChange={handleChange}
          className="h-4 w-4 text-blue-600 border-gray-300 rounded"
        />
        <label className="ml-2 text-sm font-medium text-gray-700">Receipt Present</label>
      </div>

      {form.category === 'meals' && (
        <div>
          <label className="block text-sm font-medium text-gray-700">Attendee Count</label>
          <input
            type="number"
            name="attendees"
            value={form.attendees ?? ''}
            onChange={handleChange}
            min="1"
            className="mt-1 block w-full border border-gray-300 rounded px-3 py-2"
          />
        </div>
      )}

      {form.category === 'entertainment' && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700">Business Justification</label>
            <input
              type="text"
              name="businessJustification"
              value={form.businessJustification ?? ''}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Client Name</label>
            <input
              type="text"
              name="clientName"
              value={form.clientName ?? ''}
              onChange={handleChange}
              className="mt-1 block w-full border border-gray-300 rounded px-3 py-2"
            />
          </div>
        </>
      )}

      {validationErrors.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="font-semibold text-red-800">Please fix the following before submitting:</p>
          <ul className="mt-2 list-disc list-inside text-red-700 text-sm">
            {validationErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      {validationWarnings.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="font-semibold text-amber-900">Warnings:</p>
          <ul className="mt-2 list-disc list-inside text-amber-800 text-sm">
            {validationWarnings.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      )}

      {error && <div className="text-red-600 text-sm">{error}</div>}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 text-white py-2 rounded font-medium hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? 'Submitting...' : 'Submit Invoice'}
      </button>
    </form>
  );
}
