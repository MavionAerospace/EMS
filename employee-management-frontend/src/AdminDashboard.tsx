import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import {
  Users, FileText, Calendar, CheckCircle, Clock,
  MessageSquare, Crown, Send, AlertCircle, FileCheck
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [allTasks, setAllTasks] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayStats, setTodayStats] = useState({ leave: 0, wfh: 0, absent: 0 });

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | ''; text: string }>({ type: '', text: '' });

  const [feedbackTaskId, setFeedbackTaskId] = useState<string | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [sendingFeedback, setSendingFeedback] = useState(false);

  // NEW — EOD by date
  const [eodDate, setEodDate] = useState(new Date().toISOString().split('T')[0]);
  const [eodByDate, setEodByDate] = useState<any[]>([]);
  const [loadingEod, setLoadingEod] = useState(false);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/admin/dashboard', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(response.data);

      const tasksRes = await axios.get('/api/tasks/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAllTasks(tasksRes.data);

      const reqRes = await axios.get('/api/requests/pending', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRequests(reqRes.data);

      try {
        const attRes = await axios.get(`/api/attendance/daily?date=${new Date().toISOString().split('T')[0]}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const todayAtt = attRes.data;

        const total = response.data.totalEmployees;
        const leaveCount = todayAtt.filter((a: any) => a.status === 'leave').length;
        const wfhCount = todayAtt.filter((a: any) => a.status === 'wfh').length;
        const presentCount = todayAtt.filter((a: any) => a.status === 'present').length;
        const absentCount = total - (leaveCount + wfhCount + presentCount);

        setTodayStats({ leave: leaveCount, wfh: wfhCount, absent: absentCount > 0 ? absentCount : 0 });
      } catch (attErr) {
        console.error('Failed to fetch today attendance breakdown', attErr);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [token]);

  const fetchEodByDate = async (date: string) => {
    setLoadingEod(true);
    try {
      const res = await axios.get(`/api/worklogs/by-date?date=${date}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEodByDate(res.data);
    } catch (error) {
      console.error('Failed to fetch EODs by date', error);
    } finally {
      setLoadingEod(false);
    }
  };

  useEffect(() => {
    if (token) fetchEodByDate(eodDate);
  }, [eodDate, token]);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg({ type: '', text: '' }), 4000);
  };

  const handleTaskApprove = async (taskId: string, action: 'approve' | 'reject', feedback?: string) => {
    try {
      await axios.post(`/api/tasks/${taskId}/review`, { action, feedback }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (action === 'approve') {
        showStatus('success', 'Task approved successfully! It has been moved to completed.');
      } else {
        showStatus('success', 'Feedback sent to the team. They will need to revise and resubmit.');
      }
      fetchDashboard();
    } catch (error: any) {
      showStatus('error', error.response?.data?.message || 'Failed to review task.');
    }
  };

  const submitFeedback = async () => {
    if (!feedbackTaskId) return;
    if (!feedbackText.trim()) {
      showStatus('error', 'Please write feedback before sending.');
      return;
    }
    setSendingFeedback(true);
    try {
      await handleTaskApprove(feedbackTaskId, 'reject', feedbackText.trim());
      setFeedbackTaskId(null);
      setFeedbackText('');
    } finally {
      setSendingFeedback(false);
    }
  };

  const handleRequestReview = async (id: string, action: 'approve' | 'reject') => {
    try {
      await axios.post(`/api/requests/${id}/review`, { action }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showStatus('success', action === 'approve' ? 'Request approved.' : 'Request rejected.');
      fetchDashboard();
    } catch (error) { console.error(error); }
  };

  if (loading || !data) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="w-14 h-14 border-4 border-white/30 border-t-orange-500 rounded-full animate-spin mb-5" />
          <p className="text-white font-semibold text-lg drop-shadow-lg">Loading dashboard...</p>
        </div>
      </Layout>
    );
  }

  const pendingTasks = allTasks.filter(t => t.status === 'pending_approval');
  const pendingTasksCount = pendingTasks.length;

  const submittedCount = eodByDate.filter(e => e.submitted).length;
  const totalForDate = eodByDate.length;

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md">Welcome, Admin</h2>
          <p className="text-slate-200 mt-1 drop-shadow-sm">Here's what's happening with your team today.</p>
        </div>
        <div className="bg-white/80 backdrop-blur-md px-4 py-2 rounded-xl border border-white/40 shadow-lg flex items-center text-slate-800 font-bold text-sm">
          <Calendar className="w-4 h-4 mr-2 text-orange-500" />
          {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
        </div>
      </div>

      {statusMsg.text && (
        <div className={`mb-6 p-4 rounded-xl font-bold flex items-center gap-2 shadow-lg ${
          statusMsg.type === 'success'
            ? 'bg-green-500/20 text-green-100 border border-green-400/30'
            : 'bg-red-500/20 text-red-100 border border-red-400/30'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          {statusMsg.text}
        </div>
      )}

      {/* Top Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
        <div className="relative overflow-hidden rounded-2xl p-5 shadow-xl border border-white/20 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 bg-gradient-to-br from-orange-400 to-amber-600 text-white">
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none">
            <Users className="w-28 h-28" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-orange-100">Total Employees</span>
              <Users className="w-5 h-5 text-white" />
            </div>
            <p className="text-4xl font-bold text-white">{data.totalEmployees}</p>
            <Link to="/admin/employees-list" className="mt-4 inline-block text-xs font-bold text-white/90 hover:text-white hover:underline">
              View List →
            </Link>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-5 shadow-xl border border-white/20 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 bg-gradient-to-br from-teal-400 to-emerald-600 text-white">
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none">
            <FileText className="w-28 h-28" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-teal-100">Total Tasks</span>
              <FileText className="w-5 h-5 text-white" />
            </div>
            <p className="text-4xl font-bold text-white">{data.totalTasks}</p>
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
        <div className="relative overflow-hidden rounded-2xl p-5 shadow-xl border border-white/20 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 bg-gradient-to-br from-green-500 to-emerald-600 text-white">
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none">
            <CheckCircle className="w-28 h-28" />
          </div>
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-2">
              <p className="text-sm font-bold text-green-100">Attendance Today</p>
              <div className="p-2 bg-white/20 rounded-lg"><CheckCircle className="w-5 h-5 text-white" /></div>
            </div>
            <p className="text-3xl font-bold text-white">{data.presentToday || 0} <span className="text-sm font-medium text-green-100">Present</span></p>
            <div className="mt-2 flex items-center justify-end">
              <Link to="/attendance" className="text-xs font-bold text-white/90 hover:text-white">View →</Link>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-5 shadow-xl border border-white/20 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 bg-gradient-to-br from-amber-500 to-orange-600 text-white">
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none">
            <Calendar className="w-28 h-28" />
          </div>
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-2">
              <p className="text-sm font-bold text-orange-100">Today's Breakdown</p>
              <div className="p-2 bg-white/20 rounded-lg"><Calendar className="w-5 h-5 text-white" /></div>
            </div>
            <div className="flex items-center justify-between mt-2">
              <div className="text-center">
                <p className="text-xl font-bold text-white">{todayStats.leave}</p>
                <p className="text-[10px] font-bold text-orange-100 uppercase">Leave</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-white">{todayStats.wfh}</p>
                <p className="text-[10px] font-bold text-orange-100 uppercase">WFH</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-white">{todayStats.absent}</p>
                <p className="text-[10px] font-bold text-orange-100 uppercase">Absent</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl p-5 shadow-xl border border-white/20 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 bg-gradient-to-br from-rose-500 to-red-600 text-white">
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none">
            <Clock className="w-28 h-28" />
          </div>
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-2">
              <p className="text-sm font-bold text-rose-100">Tasks Pending</p>
              <div className="p-2 bg-white/20 rounded-lg"><Clock className="w-5 h-5 text-white" /></div>
            </div>
            <p className="text-3xl font-bold text-white">{pendingTasksCount}</p>
            <div className="mt-2 text-right">
              <span className="text-xs font-bold text-rose-100">Needs Approval</span>
            </div>
          </div>
        </div>
      </div>

      {/* Leave & WFH Requests */}
      <div className="mb-8 bg-white/65 backdrop-blur-xl shadow-xl rounded-2xl border border-white/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/40 bg-white/40">
          <h3 className="text-lg font-bold text-slate-900 flex items-center">
            <Calendar className="w-5 h-5 mr-2 text-orange-500" /> Leave & WFH Requests
          </h3>
        </div>
        {requests.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 italic">No pending requests.</div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="min-w-[520px] w-full divide-y divide-slate-200/50">
              <tbody className="divide-y divide-slate-200/50">
                {requests.map(req => (
                  <tr key={req.id} className="hover:bg-white/40 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-slate-900">{req.employee.fullName}</div>
                      <div className="text-xs text-slate-600 capitalize font-medium">
                        {req.type} - {new Date(req.startDate).toLocaleDateString()} to {new Date(req.endDate).toLocaleDateString()}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">Reason: {req.reason}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold">
                      <button onClick={() => handleRequestReview(req.id, 'approve')} className="text-green-600 hover:text-green-800 mr-4">Grant</button>
                      <button onClick={() => handleRequestReview(req.id, 'reject')} className="text-red-600 hover:text-red-800">Reject</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Tasks Pending Approval */}
      <div className="mb-8 bg-white/65 backdrop-blur-xl shadow-xl rounded-2xl border border-white/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/40 bg-white/40">
          <h3 className="text-lg font-bold text-slate-900 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-orange-500" /> Tasks Pending Approval
          </h3>
        </div>
        {pendingTasks.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 italic">No tasks pending approval.</div>
        ) : (
          <div className="divide-y divide-slate-200/50">
            {pendingTasks.map(task => {
              const latestSubmission = task.submissions?.[0];
              const assignees = task.assignees || [];
              const isGroup = assignees.length > 1;
              const assignerName = task.assignedBy?.employee?.fullName || task.assignedBy?.email || 'Unknown';
              const assignerRole = task.assignedBy?.employee?.roleTitle || '';

              return (
                <div key={task.id} className="p-6 hover:bg-white/40 transition-colors">
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-base font-bold text-slate-900">{task.title}</h4>
                      <p className="text-xs text-slate-600 mt-0.5">{task.description}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                        task.priority === 'high' ? 'bg-red-100 text-red-700'
                        : task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-blue-100 text-blue-700'
                      }`}>
                        {task.priority.toUpperCase()}
                      </span>
                      <span className="px-2.5 py-1 text-[10px] font-bold rounded-full bg-orange-100 text-orange-700">
                        {isGroup ? 'GROUP TASK' : 'INDIVIDUAL'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600 mb-3">
                    <div className="flex items-center gap-1.5">
                      <Send size={12} className="text-orange-500" />
                      <span className="font-medium">Assigned by:</span>
                      <span className="font-bold text-slate-800">{assignerName}</span>
                      {assignerRole && <span className="text-slate-500">({assignerRole})</span>}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Crown size={12} className="text-orange-500" />
                      <span className="font-medium">Lead:</span>
                      <span className="font-bold text-slate-800">{task.lead?.fullName || 'N/A'}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-4">
                    {assignees.map((a: any) => (
                      <span
                        key={a.id}
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          a.isLead ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {a.isLead && <Crown size={9} className="inline mr-0.5" />}
                        {a.employee.fullName}
                      </span>
                    ))}
                  </div>

                  {latestSubmission ? (
                    <div className="bg-white/70 border border-slate-200 rounded-xl p-4 mb-4 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                        <MessageSquare size={14} className="text-orange-500" />
                        SUBMISSION FROM LEAD
                        <span className="text-slate-400 font-normal">
                          · {new Date(latestSubmission.createdAt).toLocaleString('en-IN', {
                            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                          })}
                        </span>
                      </div>

                      <div className="text-xs text-slate-700">
                        <strong className="text-slate-900">Summary:</strong> {latestSubmission.summary}
                      </div>
                      <div className="text-xs text-slate-700">
                        <strong className="text-slate-900">Work completed:</strong> {latestSubmission.workCompleted}
                      </div>
                      {latestSubmission.challenges && (
                        <div className="text-xs text-slate-700">
                          <strong className="text-slate-900">Challenges:</strong> {latestSubmission.challenges}
                        </div>
                      )}

                      {latestSubmission.contributions && latestSubmission.contributions.length > 0 && (
                        <div className="pt-2 border-t border-slate-200">
                          <p className="text-xs font-bold text-slate-700 mb-2">What each member did:</p>
                          <div className="space-y-1.5">
                            {latestSubmission.contributions.map((c: any, idx: number) => (
                              <div key={idx} className="flex items-start gap-2 text-xs">
                                <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded-full font-bold shrink-0">
                                  {c.employeeName}
                                </span>
                                <span className="text-slate-700">{c.work}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 italic mb-4">No submission details available.</div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleTaskApprove(task.id, 'approve')}
                      className="flex items-center gap-1.5 bg-green-500 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-green-600 shadow-md transition-all"
                    >
                      <CheckCircle size={14} /> Approve
                    </button>
                    <button
                      onClick={() => {
                        setFeedbackTaskId(task.id);
                        setFeedbackText('');
                      }}
                      className="flex items-center gap-1.5 bg-orange-500 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-orange-600 shadow-md transition-all"
                    >
                      <MessageSquare size={14} /> Send Feedback
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* NEW: EOD Reports by Date — all 13 employees, submitted or not */}
      <div className="mb-8 bg-white/65 backdrop-blur-xl shadow-xl rounded-2xl border border-white/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/40 bg-white/40 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <h3 className="text-lg font-bold text-slate-900 flex items-center">
            <FileCheck className="w-5 h-5 mr-2 text-teal-500" /> EOD Reports by Date
          </h3>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 bg-white/80 px-3 py-1.5 rounded-xl border border-slate-200">
              <Calendar className="w-4 h-4 text-orange-500" />
              <input
                type="date"
                value={eodDate}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => setEodDate(e.target.value)}
                className="text-slate-800 font-bold bg-transparent focus:outline-none text-sm"
              />
            </div>
            <button
              onClick={() => setEodDate(new Date().toISOString().split('T')[0])}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg ${
                eodDate === new Date().toISOString().split('T')[0]
                  ? 'bg-orange-500 text-white'
                  : 'bg-white/60 text-slate-600 hover:bg-white/80'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => {
                const y = new Date();
                y.setDate(y.getDate() - 1);
                setEodDate(y.toISOString().split('T')[0]);
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg ${
                eodDate === (() => { const y = new Date(); y.setDate(y.getDate() - 1); return y.toISOString().split('T')[0]; })()
                  ? 'bg-orange-500 text-white'
                  : 'bg-white/60 text-slate-600 hover:bg-white/80'
              }`}
            >
              Yesterday
            </button>
          </div>
        </div>

        <div className="px-6 py-3 bg-slate-900/5 border-b border-slate-200/50 flex items-center justify-between text-xs font-bold text-slate-600">
          <span>
            {new Date(eodDate).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
          <span className="flex items-center gap-2">
            <span className="text-green-700">{submittedCount} submitted</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600">{totalForDate - submittedCount} not submitted</span>
          </span>
        </div>

        {loadingEod ? (
          <div className="p-6 text-center text-sm text-slate-500">Loading reports...</div>
        ) : eodByDate.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 italic">No employees found.</div>
        ) : (
          <div className="divide-y divide-slate-200/50">
            {eodByDate.map((entry) => (
              <div key={entry.employeeId} className={`p-5 transition-colors ${entry.submitted ? 'hover:bg-white/40' : 'bg-slate-50/50'}`}>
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
                      Submitted at {new Date(entry.submittedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  ) : (
                    <span className="ml-auto text-[10px] font-bold uppercase bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                      Not Submitted
                    </span>
                  )}
                </div>
                {entry.submitted ? (
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {entry.description}
                  </p>
                ) : (
                  <p className="text-sm text-slate-400 italic">No EOD report submitted for this date.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Feedback Modal — via portal */}
      {feedbackTaskId && createPortal(
        <div className="fixed inset-0 z-[999] bg-black/60 backdrop-blur-sm p-4 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="text-orange-500" size={22} />
              <h3 className="text-lg font-bold text-slate-900">Send Feedback</h3>
            </div>
            <p className="text-xs text-slate-600 mb-3">
              This feedback will be sent to the entire team. They will need to revise and resubmit.
            </p>
            <textarea
              rows={4}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Write your feedback here..."
              className="w-full border border-slate-300 rounded-xl p-3 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-orange-400 mb-4 resize-y"
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => { setFeedbackTaskId(null); setFeedbackText(''); }}
                disabled={sendingFeedback}
                className="px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-bold text-sm hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={submitFeedback}
                disabled={sendingFeedback}
                className="px-4 py-2 rounded-lg bg-orange-500 text-white font-bold text-sm hover:bg-orange-600 disabled:opacity-60 flex items-center gap-1.5"
              >
                {sendingFeedback ? 'Sending...' : <><Send size={14} /> Send Feedback</>}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </Layout>
  );
}
