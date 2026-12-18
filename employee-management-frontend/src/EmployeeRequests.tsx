import { useState } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { CheckCircle, Send, CalendarDays, FileText } from 'lucide-react';

export default function EmployeeRequests() {
  const { token } = useAuth();
  const [reqType, setReqType] = useState('leave');
  const [reqStart, setReqStart] = useState('');
  const [reqEnd, setReqEnd] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  const submitRequest = async () => {
    if (!reqStart || !reqEnd) {
      alert("Please select start and end dates.");
      return;
    }
    setSubmitting(true);
    try {
      await axios.post('/api/requests', 
        { type: reqType, startDate: reqStart, endDate: reqEnd, reason: reqReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setRequestSuccess(true);
      setReqStart('');
      setReqEnd('');
      setReqReason('');
    } catch (error) {
      console.error(error);
      alert('Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md">
          HR & Requests
        </h2>
        <p className="text-slate-200 mt-1 drop-shadow-sm">
          Submit and manage your time-off requests.
        </p>
      </div>

      {/* Main Glass Card */}
      <div className="bg-white/65 backdrop-blur-xl p-6 md:p-8 rounded-2xl shadow-xl border border-white/50 max-w-2xl relative overflow-hidden transition-all duration-300 hover:bg-white/75">
        
        {/* Decorative Glow */}
        <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-orange-400/20 blur-2xl pointer-events-none" />

        <div className="relative z-10">
          {requestSuccess ? (
            <div className="text-center py-10 animate-fade-in-up">
              <div className="w-20 h-20 rounded-2xl bg-green-500/15 flex items-center justify-center mx-auto mb-5">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">Request Submitted!</h3>
              <p className="text-slate-600 mb-6">Your request has been sent to HR for approval.</p>
              <button 
                onClick={() => setRequestSuccess(false)} 
                className="text-orange-600 font-bold hover:text-orange-700 transition-colors bg-orange-500/10 px-5 py-2.5 rounded-xl"
              >
                Submit another request
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-orange-500/15 flex items-center justify-center">
                  <FileText className="text-orange-600" size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">Submit Leave / WFH Request</h3>
                  <p className="text-sm text-slate-500">Fill in the details below to apply.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Request Type</label>
                  <select 
                    value={reqType} 
                    onChange={e => setReqType(e.target.value)} 
                    className="w-full bg-white/80 border border-slate-200 p-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 transition-all"
                  >
                    <option value="leave">Leave</option>
                    <option value="wfh">Work From Home (WFH)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Reason</label>
                  <input 
                    type="text" 
                    value={reqReason} 
                    onChange={e => setReqReason(e.target.value)} 
                    placeholder="e.g., Family function" 
                    className="w-full bg-white/80 border border-slate-200 p-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 placeholder:text-slate-400 transition-all" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Start Date</label>
                  <input 
                    type="date" 
                    value={reqStart} 
                    min={todayStr} 
                    onChange={e => setReqStart(e.target.value)} 
                    className="w-full bg-white/80 border border-slate-200 p-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 transition-all" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">End Date</label>
                  <input 
                    type="date" 
                    value={reqEnd} 
                    min={reqStart || todayStr} 
                    onChange={e => setReqEnd(e.target.value)} 
                    className="w-full bg-white/80 border border-slate-200 p-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 transition-all" 
                  />
                </div>
              </div>

              <button 
                onClick={submitRequest} 
                disabled={submitting}
                className="flex items-center justify-center bg-orange-500 text-white px-8 py-3.5 rounded-xl text-sm font-bold hover:bg-orange-600 shadow-lg hover:shadow-orange-500/30 transition-all duration-300 w-full md:w-auto disabled:opacity-60"
              >
                {submitting ? (
                  <>Processing...</>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" /> Submit Request
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}