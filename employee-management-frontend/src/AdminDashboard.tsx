import { useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { Users, Briefcase, FileText, Calendar, CheckCircle, FileCheck, Clock, ClipboardList } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';

export default function AdminDashboard() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [allTasks, setAllTasks] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [workLogs, setWorkLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayStats, setTodayStats] = useState({ leave: 0, wfh: 0, absent: 0 });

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

      const logsRes = await axios.get('/api/worklogs/all', { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setWorkLogs(logsRes.data);

      try {
        const attRes = await axios.get(`/api/attendance/daily?date=${new Date().toISOString().split('T')[0]}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const todayAtt = attRes.data;
        
        const total = response.data.totalEmployees;
        const leaveCount = todayAtt.filter((a: any) => a.status === 'leave').length;
        const wfhCount = todayAtt.filter((a: any) => a.status === 'wfh').length;
        const presentCount = todayAtt.filter((a: any) => 
          a.status === 'present' || a.status === 'pending_approval'
        ).length;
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

  const handleTaskApprove = async (taskId: string, action: 'approve' | 'reject') => {
    try {
      await axios.post(`/api/tasks/${taskId}/review`, { action }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchDashboard(); 
    } catch (error) { console.error(error); }
  };

  const handleRequestReview = async (id: string, action: 'approve' | 'reject') => {
    try {
      await axios.post(`/api/requests/${id}/review`, { action }, {
        headers: { Authorization: `Bearer ${token}` }
      });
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

  const pendingTasksCount = allTasks.filter(t => t.status === 'pending_approval').length;
  const pendingEODs = workLogs.filter(log => log.status === 'pending').length;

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

      {/* Top Row: Main Stats (Colorful Gradient Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-6">
        
        {/* Total Employees - Orange */}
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

        {/* Total Interns - Indigo */}
        <div className="relative overflow-hidden rounded-2xl p-5 shadow-xl border border-white/20 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 bg-gradient-to-br from-indigo-500 to-blue-600 text-white">
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none">
            <Briefcase className="w-28 h-28" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-indigo-100">Total Interns</span>
              <Briefcase className="w-5 h-5 text-white" />
            </div>
            <p className="text-4xl font-bold text-white">{data.totalInterns}</p>
          </div>
        </div>

        {/* Departments - Purple */}
        <div className="relative overflow-hidden rounded-2xl p-5 shadow-xl border border-white/20 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 bg-gradient-to-br from-purple-500 to-pink-600 text-white">
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none">
            <ClipboardList className="w-28 h-28" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-purple-100">Departments</span>
              <ClipboardList className="w-5 h-5 text-white" />
            </div>
            <p className="text-4xl font-bold text-white">6</p>
          </div>
        </div>

        {/* Total Tasks - Teal */}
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

      {/* Second Row: Detailed Stats (Colorful Gradient Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        
        {/* 1. Attendance Today - Green */}
        <div className="relative overflow-hidden rounded-2xl p-5 shadow-xl border border-white/20 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 bg-gradient-to-br from-green-500 to-emerald-600 text-white">
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none">
            <CheckCircle className="w-28 h-28" />
          </div>
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-2">
              <p className="text-sm font-bold text-green-100">Attendance Today</p>
              <div className="p-2 bg-white/20 rounded-lg"><CheckCircle className="w-5 h-5 text-white" /></div>
            </div>
            <p className="text-3xl font-bold text-white">{data.presentToday || 0} <span className="text-sm font-medium text-green-100">Checked In</span></p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs font-bold text-white bg-white/20 px-2 py-1 rounded-full">
                {data.pendingAttendanceToday || 0} Pending Approval
              </span>
              <Link to="/attendance" className="text-xs font-bold text-white/90 hover:text-white">View →</Link>
            </div>
          </div>
        </div>

        {/* 2. Leave / WFH / Absent Breakdown - Orange */}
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

        {/* 3. Tasks Pending Approval - Red/Rose */}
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

        {/* 4. Pending EOD Reports - Cyan */}
        <div 
          className="relative overflow-hidden rounded-2xl p-5 shadow-xl border border-white/20 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300 cursor-pointer bg-gradient-to-br from-cyan-500 to-teal-600 text-white"
          onClick={() => navigate('/admin/eod-reports')}
        >
          <div className="absolute -right-6 -bottom-6 opacity-20 pointer-events-none">
            <FileCheck className="w-28 h-28" />
          </div>
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-2">
              <p className="text-sm font-bold text-cyan-100">Pending EODs</p>
              <div className="p-2 bg-white/20 rounded-lg"><FileCheck className="w-5 h-5 text-white" /></div>
            </div>
            <p className="text-3xl font-bold text-white">{pendingEODs}</p>
            <div className="mt-2 text-right">
              <span className="text-xs font-bold text-white/90 hover:text-white hover:underline">View & Approve →</span>
            </div>
          </div>
        </div>
      </div>

      {/* 1. Leave & WFH Requests Table */}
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

      {/* 2. Tasks Pending Approval Table */}
      <div className="mb-8 bg-white/65 backdrop-blur-xl shadow-xl rounded-2xl border border-white/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/40 bg-white/40">
          <h3 className="text-lg font-bold text-slate-900 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-orange-500" /> Tasks Pending Approval
          </h3>
        </div>
        {allTasks.filter(t => t.status === 'pending_approval').length === 0 ? (
          <div className="p-6 text-sm text-slate-500 italic">No tasks pending approval.</div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="min-w-[520px] w-full divide-y divide-slate-200/50">
              <tbody className="divide-y divide-slate-200/50">
                {allTasks.filter(t => t.status === 'pending_approval').map(task => (
                  <tr key={task.id} className="hover:bg-white/40 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-slate-900">{task.title}</div>
                      <div className="text-xs text-slate-600">By: {task.assignedTo.fullName}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-bold">
                      <button onClick={() => handleTaskApprove(task.id, 'approve')} className="text-green-600 hover:text-green-800 mr-4">Approve</button>
                      <button onClick={() => handleTaskApprove(task.id, 'reject')} className="text-red-600 hover:text-red-800">Send Back</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 3. Workload Table */}
      <div className="bg-white/65 backdrop-blur-xl shadow-xl rounded-2xl border border-white/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/40 bg-white/40">
          <h3 className="text-lg font-bold text-slate-900">Current Workload</h3>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="min-w-[520px] w-full divide-y divide-slate-200/50">
            <thead className="bg-slate-900/5">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">Role</th>
                <th className="px-6 py-3 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">Active Tasks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50">
              {data.workload
                .filter((emp: any) => emp.roleTitle !== 'Managing Director')
                .map((emp: any, index: number) => (
                  <tr key={index} className="hover:bg-white/40 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">{emp.fullName}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 font-medium">{emp.roleTitle}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2.5 py-1 inline-flex text-xs font-bold rounded-full ${
                        emp._count.assignedTasks > 0 ? 'bg-orange-100 text-orange-700' : 'bg-slate-200/60 text-slate-600'
                      }`}>
                        {emp._count.assignedTasks}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
