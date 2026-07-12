import { useState } from 'react';
import { AdminLogin } from '../components/AdminLogin';
import { ReviewQueue } from '../components/ReviewQueue';
import { useNavigate } from 'react-router-dom';

export function AdminScreen() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <AdminLogin onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600 mt-1">Review Queue & Decision Management</p>
          </div>
          <div className="space-x-2">
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-slate-700 text-white px-4 py-2 rounded font-medium hover:bg-slate-800"
            >
              Dashboard
            </button>
            <button
              onClick={() => navigate('/')}
              className="bg-gray-600 text-white px-4 py-2 rounded font-medium hover:bg-gray-700"
            >
              Back to User
            </button>
            <button
              onClick={handleLogout}
              className="bg-red-600 text-white px-4 py-2 rounded font-medium hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Review Queue */}
        <div className="bg-white p-6 rounded-lg shadow">
          <ReviewQueue />
        </div>
      </div>
    </div>
  );
}
