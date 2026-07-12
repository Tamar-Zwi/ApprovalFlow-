import { useState } from 'react';
import { SubmissionForm } from '../components/SubmissionForm';
import { StatusLookup } from '../components/StatusLookup';
import { SubmissionResponse } from '../types';
import { useNavigate } from 'react-router-dom';

export function UserScreen() {
  const navigate = useNavigate();
  const [submission, setSubmission] = useState<SubmissionResponse | null>(null);

  const handleSuccess = (response: SubmissionResponse) => {
    setSubmission(response);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">ApprovalFlow</h1>
            <p className="text-gray-600 mt-1">Invoice Submission & Tracking</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-slate-700 text-white px-4 py-2 rounded font-medium hover:bg-slate-800"
            >
              Dashboard
            </button>
            <button
              onClick={() => navigate('/admin')}
              className="bg-indigo-600 text-white px-4 py-2 rounded font-medium hover:bg-indigo-700"
            >
              Admin
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Submission Form */}
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Submit Invoice</h2>
            <SubmissionForm onSuccess={handleSuccess} />
          </div>

          {/* Submission Result or Status Lookup */}
          <div className="space-y-4">
            {submission && (
              <div className="bg-white p-6 rounded-lg shadow border-l-4 border-green-500">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Submission Received</h3>
                <div className="bg-green-50 p-4 rounded border border-green-200">
                  <p className="text-sm text-gray-600 mb-2">Your tracking ID:</p>
                  <p className="text-lg font-mono font-bold text-green-700 break-all">{submission.trackingId}</p>
                </div>
                <p className="text-sm text-gray-600 mt-4">
                  Save this ID to check your invoice status below.
                </p>
              </div>
            )}

            <StatusLookup />
          </div>
        </div>
      </div>
    </div>
  );
}
