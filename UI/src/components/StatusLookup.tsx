import { useEffect, useRef, useState } from 'react';
import { getBackendErrorMessage } from '../utils/error';
import { InvoiceStatus } from '../types';

const POLL_INTERVAL_MS = 3000;
const TERMINAL_STATUSES = ['paid', 'payment_failed', 'rejected', 'duplicate'];

export function StatusLookup() {
  const [trackingId, setTrackingId] = useState('');
  const [status, setStatus] = useState<InvoiceStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);
  const pollIntervalRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollIntervalRef.current !== null) {
      window.clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    setPolling(false);
  };

  useEffect(() => stopPolling, []);

  const fetchStatus = async (id: string): Promise<string | null> => {
    try {
      const response = await fetch(`/api/invoices/${id}`);
      if (!response.ok) {
        throw new Error(await getBackendErrorMessage(response, 'Invoice lookup failed'));
      }

      const data = await response.json();
      setStatus(data);
      setError(null);
      return data.status as string;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lookup failed');
      return null;
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingId.trim()) return;

    stopPolling();
    setLoading(true);
    setStatus(null);
    setError(null);

    const currentStatus = await fetchStatus(trackingId);
    setLoading(false);

    if (currentStatus && !TERMINAL_STATUSES.includes(currentStatus)) {
      setPolling(true);
      pollIntervalRef.current = window.setInterval(async () => {
        const polledStatus = await fetchStatus(trackingId);
        if (polledStatus && TERMINAL_STATUSES.includes(polledStatus)) {
          stopPolling();
        }
      }, POLL_INTERVAL_MS);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
      case 'auto_approved':
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'checking':
      case 'paying':
        return 'bg-blue-100 text-blue-800';
      case 'pending_review':
      case 'info_requested':
        return 'bg-yellow-100 text-yellow-800';
      case 'payment_failed':
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-4 bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold text-gray-900">Check Status</h2>

      <form onSubmit={handleLookup} className="flex gap-2">
        <input
          type="text"
          placeholder="Enter tracking ID..."
          value={trackingId}
          onChange={(e) => setTrackingId(e.target.value)}
          className="flex-1 border border-gray-300 rounded px-3 py-2"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-gray-600 text-white px-4 py-2 rounded font-medium hover:bg-gray-700 disabled:opacity-50"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <div className="text-red-600 text-sm">{error}</div>}

      {status && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(status.status)}`}>
              {status.status.toUpperCase()}
            </div>
            {polling && <span className="text-xs text-gray-500">Watching for updates...</span>}
          </div>

          {status.reason && (
            <div className="bg-gray-50 p-3 rounded border border-gray-200">
              <p className="text-sm text-gray-600"><strong>Reason:</strong> {status.reason}</p>
            </div>
          )}

          {status.agentReasoning && (
            <div className="bg-blue-50 p-3 rounded border border-blue-200">
              <p className="text-sm text-gray-600"><strong>Agent Reasoning:</strong> {status.agentReasoning}</p>
            </div>
          )}

          {status.reviewedBy && (
            <div className="text-xs text-gray-500">
              <strong>Reviewed by:</strong> {status.reviewedBy} {status.reviewedAt ? `at ${status.reviewedAt}` : ''}
            </div>
          )}

          {status.correlationId && (
            <div className="text-xs text-gray-500">
              <strong>Correlation ID:</strong> {status.correlationId}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
