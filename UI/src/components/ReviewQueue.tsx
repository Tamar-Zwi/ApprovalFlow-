import { useEffect, useState } from 'react';
import { getBackendErrorMessage } from '../utils/error';
import { ReviewItem, ReviewDecision } from '../types';

const QUEUE_POLL_INTERVAL_MS = 5000;
const REVIEWER_NAME = 'admin';

export function ReviewQueue() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchQueue(true);
    const intervalId = window.setInterval(() => fetchQueue(false), QUEUE_POLL_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, []);

  const fetchQueue = async (showLoading: boolean) => {
    if (showLoading) {
      setLoading(true);
    }
    setError(null);

    try {
      const response = await fetch('/api/review/queue');
      if (!response.ok) {
        throw new Error(await getBackendErrorMessage(response, 'Failed to fetch review queue'));
      }

      const data = await response.json();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load queue');
      setItems([]);
    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  };

  const handleDecision = async (id: string, action: 'approve' | 'reject' | 'request_info') => {
    setProcessingId(id);
 
    try {
      const payload: ReviewDecision = { action, reviewer: REVIEWER_NAME };
      const response = await fetch(`/api/review/${id}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
 
      if (!response.ok) {
        throw new Error(await getBackendErrorMessage(response, 'Decision failed'));
      }
 
      if (action !== 'request_info') {
        setItems(prev => prev.filter(item => item.id !== id));
      } else {
        await fetchQueue(true);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Decision failed');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return <div className="text-center py-8 text-gray-600">Loading review queue...</div>;
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded p-4">
        <p className="text-red-800">{error}</p>
        <button
          onClick={() => fetchQueue(true)}
          className="mt-2 bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-green-50 border border-green-200 rounded p-4">
        <p className="text-green-800 font-medium">No items in review queue. All caught up!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold text-gray-900">Review Queue ({items.length})</h2>
        <button
          onClick={() => fetchQueue(true)}
          className="bg-gray-600 text-white px-3 py-1 rounded text-sm hover:bg-gray-700"
        >
          Refresh
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse bg-white rounded-lg shadow overflow-hidden">
          <thead className="bg-gray-100">
            <tr>
              <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900">
                Tracking ID
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900">
                Vendor
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900">
                Total
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900">
                Category
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900">
                Agent Recommendation
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900">
                Confidence
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900">
                Policy Violations
              </th>
              <th className="border border-gray-300 px-4 py-2 text-left text-sm font-semibold text-gray-900">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item.id} className="border-b border-gray-200 hover:bg-gray-50">
                <td className="border border-gray-300 px-4 py-2 text-sm text-gray-700 font-mono">
                  {item.trackingId}
                </td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-gray-700">{item.vendor}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-gray-700">${item.total.toFixed(2)}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-gray-700">{item.category}</td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-gray-700">
                  {item.agentRecommendation || '—'}
                </td>
                <td className="border border-gray-300 px-4 py-2 text-sm text-gray-700">
                  {item.confidence !== undefined ? (item.confidence * 100).toFixed(0) + '%' : '—'}
                </td>
                <td className="border border-gray-300 px-4 py-2 text-sm">
                  {item.policyViolations && item.policyViolations.length > 0 ? (
                    <div className="space-y-1">
                      {item.policyViolations.map((violation, idx) => (
                        <div key={idx} className="text-xs bg-red-50 p-1 rounded border border-red-200">
                          <strong>{violation.rule_id}:</strong> {violation.note}
                        </div>
                      ))}
                    </div>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="border border-gray-300 px-4 py-2 text-sm space-y-2">
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => handleDecision(item.id, 'approve')}
                      disabled={processingId === item.id}
                      className="bg-green-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-green-700 disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleDecision(item.id, 'reject')}
                      disabled={processingId === item.id}
                      className="bg-red-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-red-700 disabled:opacity-50"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleDecision(item.id, 'request_info')}
                      disabled={processingId === item.id}
                      className="bg-yellow-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-yellow-700 disabled:opacity-50"
                    >
                      Request Info
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
