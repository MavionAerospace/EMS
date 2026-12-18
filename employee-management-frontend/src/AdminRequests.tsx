import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { CheckCircle, XCircle, Clock } from 'lucide-react';

export default function AdminRequests() {
  const { token } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const res = await axios.get('/api/requests/pending', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); }, [token]);

  const handleReview = async (id: string, action: 'approve' | 'reject') => {
    try {
      await axios.post(`/api/requests/${id}/review`, { action }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchRequests();
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="w-14 h-14 border-4 border-white/30 border-t-orange-500 rounded-full animate-spin mb-5" />
          <p className="text-white font-semibold text-lg drop-shadow-lg">Loading requests...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md flex items-center">
          <Clock className="w-7 h-7 mr-3 text-orange-400" />
          HR Requests
        </h2>
        <p className="text-slate-200 mt-1 drop-shadow-sm">
          Review and manage employee leave and WFH requests.
        </p>
      </div>

      <div className="bg-white/65 backdrop-blur-xl shadow-xl rounded-2xl border border-white/50 overflow-hidden">
        {requests.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-16 h-16 rounded-2xl bg-orange-500/15 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-orange-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">No pending requests</h3>
            <p className="text-slate-600 text-sm">All leave and WFH requests have been processed.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/50">
              <tbody className="divide-y divide-slate-200/50">
                {requests.map(req => (
                  <tr key={req.id} className="hover:bg-white/40 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-slate-900">{req.employee.fullName}</div>
                      <div className="text-xs text-slate-700 capitalize font-medium mt-0.5">
                        {req.type} • {new Date(req.startDate).toLocaleDateString()} to {new Date(req.endDate).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">Reason: {req.reason}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex flex-col sm:flex-row items-end sm:items-center justify-end gap-2">
                        <button 
                          onClick={() => handleReview(req.id, 'approve')} 
                          className="w-full sm:w-auto flex items-center justify-center bg-orange-500 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-orange-600 shadow-md transition-all duration-300"
                        >
                          <CheckCircle className="w-3.5 h-3.5 mr-1.5"/> Grant
                        </button>
                        <button 
                          onClick={() => handleReview(req.id, 'reject')} 
                          className="w-full sm:w-auto flex items-center justify-center bg-red-500/10 text-red-600 border border-red-300/50 px-4 py-2 rounded-xl text-xs font-bold hover:bg-red-500/20 transition-all duration-300"
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1.5"/> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}