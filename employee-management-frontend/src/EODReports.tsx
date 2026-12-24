import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { CheckCircle, XCircle, FileCheck } from 'lucide-react';

export default function EODReports() {
  const { token } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      const res = await axios.get('/api/worklogs/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLogs(res.data);
    } catch (error) {
      console.error('Failed to fetch logs', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [token]);

  const handleReview = async (logId: string, status: 'approved' | 'rejected') => {
    try {
      await axios.patch(`/api/worklogs/${logId}/review`, { status }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchLogs();
    } catch (error) {
      console.error('Failed to review log', error);
      alert('Failed to review log.');
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="w-14 h-14 border-4 border-white/30 border-t-orange-500 rounded-full animate-spin mb-5" />
          <p className="text-white font-semibold text-lg drop-shadow-lg">Loading reports...</p>
        </div>
      </Layout>
    );
  }

  const pendingLogs = logs.filter(log => log.status === 'pending');

  return (
    <Layout>
      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md flex items-center">
          <FileCheck className="w-7 h-7 mr-3 text-orange-400" />
          EOD Reports
        </h2>
        <p className="text-slate-200 mt-1 drop-shadow-sm">
          View and optionally approve daily work reports. Attendance is already marked present on clock-in.
        </p>
      </div>

      {pendingLogs.length === 0 ? (
        <div className="bg-white/65 backdrop-blur-xl p-10 rounded-2xl shadow-xl border border-white/50 text-center">
          <div className="w-20 h-20 rounded-2xl bg-green-500/15 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">All caught up!</h3>
          <p className="text-slate-600 text-sm">No pending EOD reports to review.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingLogs.map(log => (
            <div 
              key={log.id} 
              className="bg-white/65 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-white/50 flex flex-col md:flex-row gap-6 items-start hover:bg-white/75 hover:-translate-y-0.5 transition-all duration-300"
            >
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="font-bold text-slate-900 text-lg">{log.employee.fullName}</span>
                  <span className="px-2.5 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold">
                    {log.employee.roleTitle}
                  </span>
                  <span className="text-xs font-medium text-slate-500 ml-auto">
                    {new Date(log.date).toLocaleString('en-IN', { 
                      weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' 
                    })}
                  </span>
                </div>
                
                <div className="bg-white/50 p-4 rounded-xl border border-white/40 mb-5">
                  <p className="text-sm text-slate-700 font-medium whitespace-pre-wrap leading-relaxed">
                    {log.description}
                  </p>
                </div>
                
                <div className="flex flex-wrap gap-3">
                  <button 
                    onClick={() => handleReview(log.id, 'approved')} 
                    className="flex items-center bg-orange-500 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-orange-600 shadow-lg hover:shadow-orange-500/30 transition-all duration-300"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" /> Mark as Reviewed
                  </button>
                  <button 
                    onClick={() => handleReview(log.id, 'rejected')} 
                    className="flex items-center bg-red-500/10 text-red-600 border border-red-300/50 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-red-500/20 transition-all duration-300"
                  >
                    <XCircle className="w-4 h-4 mr-2" /> Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}