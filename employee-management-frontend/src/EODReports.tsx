import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { FileCheck, Calendar, CheckCircle } from 'lucide-react';

export default function EODReports() {
  const { token } = useAuth();
  const [eodDate, setEodDate] = useState(new Date().toISOString().split('T')[0]);
  const [eodByDate, setEodByDate] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchByDate = async (date: string) => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/worklogs/by-date?date=${date}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEodByDate(res.data);
    } catch (error) {
      console.error('Failed to fetch EODs by date', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchByDate(eodDate);
  }, [eodDate, token]);

  const submittedCount = eodByDate.filter(e => e.submitted).length;
  const totalForDate = eodByDate.length;

  const todayStr = new Date().toISOString().split('T')[0];
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = yesterdayDate.toISOString().split('T')[0];

  return (
    <Layout>
      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md flex items-center">
          <FileCheck className="w-7 h-7 mr-3 text-orange-400" />
          EOD Reports
        </h2>
        <p className="text-slate-200 mt-1 drop-shadow-sm">
          View all submitted EOD reports by date — every employee, submitted or not.
        </p>
      </div>

      {/* Date controls */}
      <div className="bg-white/65 backdrop-blur-xl p-5 rounded-2xl shadow-xl border border-white/50 mb-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="flex items-center gap-3 bg-white/80 px-4 py-2 rounded-xl border border-slate-200">
          <Calendar className="w-5 h-5 text-orange-500" />
          <input
            type="date"
            value={eodDate}
            max={todayStr}
            onChange={(e) => setEodDate(e.target.value)}
            className="focus:outline-none text-slate-800 font-bold bg-transparent"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setEodDate(todayStr)}
            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
              eodDate === todayStr
                ? 'bg-orange-500 text-white shadow-md'
                : 'bg-white/80 text-slate-600 hover:text-orange-600'
            }`}
          >
            Today
          </button>
          <button
            onClick={() => setEodDate(yesterdayStr)}
            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
              eodDate === yesterdayStr
                ? 'bg-orange-500 text-white shadow-md'
                : 'bg-white/80 text-slate-600 hover:text-orange-600'
            }`}
          >
            Yesterday
          </button>
        </div>
      </div>

      {/* Summary bar */}
      <div className="mb-4 px-2 flex items-center justify-between text-xs font-bold text-slate-200">
        <span className="drop-shadow-sm">
          {new Date(eodDate).toLocaleDateString('en-IN', {
            weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
          })}
        </span>
        <span className="flex items-center gap-2 drop-shadow-sm">
          <span className="text-green-300">{submittedCount} submitted</span>
          <span className="text-slate-400">·</span>
          <span>{totalForDate - submittedCount} not submitted</span>
        </span>
      </div>

      {loading ? (
        <div className="min-h-[40vh] flex flex-col items-center justify-center">
          <div className="w-14 h-14 border-4 border-white/30 border-t-orange-500 rounded-full animate-spin mb-5" />
          <p className="text-white font-semibold text-lg drop-shadow-lg">Loading reports...</p>
        </div>
      ) : eodByDate.length === 0 ? (
        <div className="bg-white/65 backdrop-blur-xl p-10 rounded-2xl shadow-xl border border-white/50 text-center">
          <div className="w-20 h-20 rounded-2xl bg-green-500/15 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No employees found</h3>
          <p className="text-slate-600 text-sm">Nothing to show for this date.</p>
        </div>
      ) : (
        <div className="bg-white/65 backdrop-blur-xl shadow-xl rounded-2xl border border-white/50 overflow-hidden">
          <div className="divide-y divide-slate-200/50">
            {eodByDate.map((entry) => (
              <div
                key={entry.employeeId}
                className={`p-5 transition-colors ${entry.submitted ? 'hover:bg-white/40' : 'bg-slate-50/40'}`}
              >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                    {entry.employeeCode || '—'}
                  </span>
                  <span className="text-sm font-bold text-slate-900">{entry.fullName}</span>
                  <span className="text-xs text-slate-500">· {entry.roleTitle}</span>
                  <span className="text-xs text-slate-500">· {entry.department || '—'}</span>
                  {entry.isIntern && (
                    <span className="text-[10px] font-bold uppercase bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                      Intern
                    </span>
                  )}
                  {entry.submitted ? (
                    <span className="ml-auto text-xs text-slate-400">
                      Submitted at {new Date(entry.submittedAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit', minute: '2-digit'
                      })}
                    </span>
                  ) : (
                    <span className="ml-auto text-[10px] font-bold uppercase bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                      Not Submitted
                    </span>
                  )}
                </div>

                {entry.submitted ? (
                  <div className="bg-white/70 border border-slate-200 rounded-xl p-4 mt-2">
                    <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                      {entry.description}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-slate-400 italic mt-2 pl-1">
                    No EOD report submitted for this date.
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
}
