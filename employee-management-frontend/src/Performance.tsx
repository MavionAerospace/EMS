import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { Search, User, Calendar, CheckCircle, XCircle, Clock, MapPin, Home, Plane, BarChart2, ClipboardList } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';

// Helper: local YYYY-MM-DD (timezone-safe)
function localDateStr(d: any): string {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export default function Performance() {
  const { token, user } = useAuth();
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');

  const currentMonthStr = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchPerformance = async (id: string, month: string) => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await axios.get(`/api/admin/performance/${id}?month=${month}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setData(res.data);
    } catch (error) {
      console.error('Failed to fetch performance data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initPage = async () => {
      try {
        if (user?.role === 'admin') {
          const res = await axios.get('/api/admin/employees', {
            headers: { Authorization: `Bearer ${token}` }
          });
          setEmployees(res.data);
          setLoading(false);
        } else {
          const profileRes = await axios.get('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` }
          });
          const myEmployeeId = profileRes.data.id;
          setSelectedEmployeeId(myEmployeeId);
          await fetchPerformance(myEmployeeId, selectedMonth);
        }
      } catch (error) {
        console.error('Failed to initialize page', error);
        setLoading(false);
      }
    };
    initPage();
  }, [token, user]);

  const handleSearch = (id: string) => {
    setSelectedEmployeeId(id);
    fetchPerformance(id, selectedMonth);
  };

  const handleMonthChange = (month: string) => {
    setSelectedMonth(month);
    if (selectedEmployeeId) {
      fetchPerformance(selectedEmployeeId, month);
    }
  };

  const chartData = data ? [
    { name: 'Present', count: data.stats.present, fill: '#22c55e' },
    { name: 'Absent', count: data.stats.absent, fill: '#ef4444' },
    { name: 'Leave', count: data.stats.leave, fill: '#eab308' },
    { name: 'WFH', count: data.stats.wfh, fill: '#3b82f6' },
  ] : [];

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="w-14 h-14 border-4 border-white/30 border-t-orange-500 rounded-full animate-spin mb-5" />
          <p className="text-white font-semibold text-lg drop-shadow-lg">Loading performance data...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md">
            {user?.role === 'admin' ? 'Employee Performance' : 'My Performance'}
          </h2>
          <p className="text-slate-200 mt-1 drop-shadow-sm">
            {user?.role === 'admin' ? 'Search and analyze individual employee data.' : 'View your personal attendance and activity overview.'}
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-white/80 backdrop-blur-md px-4 py-2 rounded-xl border border-white/40 shadow-lg">
          <Calendar className="w-5 h-5 text-orange-500" />
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => handleMonthChange(e.target.value)}
            className="focus:outline-none text-slate-800 font-bold bg-transparent"
          />
        </div>
      </div>

      {/* Search Bar - Admin Only */}
      {user?.role === 'admin' && (
        <div className="bg-white/65 backdrop-blur-xl p-5 rounded-2xl shadow-xl border border-white/50 mb-8 flex items-center space-x-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3" />
            <select
              className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white/80 text-slate-800 font-medium"
              value={selectedEmployeeId}
              onChange={(e) => handleSearch(e.target.value)}
            >
              <option value="">Select an employee...</option>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.fullName}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Admin Empty State */}
      {!loading && user?.role === 'admin' && !data && (
        <div className="bg-white/65 backdrop-blur-xl p-12 rounded-2xl shadow-xl border border-white/50 text-center mt-8">
          <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900">No Employee Selected</h3>
          <p className="text-slate-600">Please select an employee from the dropdown above.</p>
        </div>
      )}

      {/* Data Display */}
      {!loading && data && (
        <div className="space-y-8">

          {/* Profile & Chart Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white/65 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-white/50 transition-all duration-300 hover:bg-white/75 hover:-translate-y-1 md:col-span-1">
              <div className="flex items-center mb-5">
                <div className="w-16 h-16 bg-orange-500/20 rounded-2xl flex items-center justify-center mr-4 border border-orange-200/50">
                  <User className="w-8 h-8 text-orange-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{data.profile.fullName}</h3>
                  <p className="text-sm text-slate-500 font-medium">{data.profile.roleTitle}</p>
                </div>
              </div>
              <div className="space-y-3 text-sm text-slate-700 pt-4 border-t border-slate-300/50">
                <p><strong className="text-slate-900">Department:</strong> {data.profile.department}</p>
                <p><strong className="text-slate-900">Email:</strong> {data.profile.email}</p>
              </div>
            </div>

            <div className="bg-white/65 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-white/50 md:col-span-2 transition-all duration-300 hover:bg-white/75">
              <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
                <BarChart2 className="w-5 h-5 mr-2 text-orange-500" /> Attendance Overview
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontWeight: 600, fontSize: 12 }} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 12 }} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255, 255, 255, 0.4)' }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)', fontWeight: 'bold' }}
                    />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} animationDuration={1500} animationEasing="ease-out">
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Daily Activity Table */}
          <div className="bg-white/65 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 overflow-hidden">
            <div className="px-6 py-5 border-b border-white/40 bg-white/40">
              <h3 className="text-lg font-bold text-slate-900 flex items-center">
                <ClipboardList className="w-5 h-5 mr-2 text-orange-500" /> Daily Activity Record
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200/60">
                <thead className="bg-slate-900/5">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">Date</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">Mode</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">Login Time</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">Location</th>
                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">EOD Report</th>
                    <th className="px-6 py-4 text-center text-xs font-bold text-slate-600 uppercase tracking-wider whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/50">
                  {data.attendance.map((att: any) => {
                    // TIMEZONE-SAFE MATCH: local YYYY-MM-DD
                    const attDateStr = localDateStr(att.date);
                    const matchingLog = data.workLogs.find((log: any) => localDateStr(log.date) === attDateStr);

                    const isApproved = matchingLog && matchingLog.status === 'approved';
                    const isLeave = att.status === 'leave';
                    const isWFH = att.status === 'wfh';
                    const isAbsent = att.status === 'absent';
                    const isHoliday = att.status === 'holiday';

                    let modeText = "Office";
                    let modeIcon = <MapPin className="w-4 h-4 mr-1" />;
                    let modeColor = "text-slate-600";
                    if (isLeave) {
                      modeText = "Leave"; modeIcon = <Plane className="w-4 h-4 mr-1" />; modeColor = "text-yellow-600";
                    } else if (isWFH) {
                      modeText = "WFH"; modeIcon = <Home className="w-4 h-4 mr-1" />; modeColor = "text-blue-600";
                    } else if (isHoliday) {
                      modeText = "Holiday"; modeIcon = <Calendar className="w-4 h-4 mr-1" />; modeColor = "text-purple-600";
                    }

                    return (
                      <tr key={att.id} className="hover:bg-white/40 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-800">
                          {new Date(att.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`flex items-center font-semibold ${modeColor}`}>
                            {modeIcon} {modeText}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-700">
                          {!isLeave && !isAbsent && !isHoliday && att.checkIn ? (
                            <div className="flex items-center font-medium">
                              <Clock className="w-4 h-4 mr-1 text-slate-400" />
                              {new Date(att.checkIn).toLocaleTimeString()}
                            </div>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-700 max-w-xs truncate">
                          {!isLeave && !isAbsent && !isHoliday && att.notes && att.notes.includes('Location') ? (
                            <div className="flex items-center font-medium">
                              <MapPin className="w-4 h-4 mr-1 text-slate-400 flex-shrink-0" />
                              <span className="truncate">{att.notes.replace('Location: ', '')}</span>
                            </div>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-700">
                          {isLeave || isAbsent || isHoliday ? (
                            <span className="text-slate-400 italic">-</span>
                          ) : matchingLog ? (
                            <div>
                              <p className="line-clamp-2 font-medium">{matchingLog.description}</p>
                              {isApproved && <span className="text-xs text-green-600 font-bold">Approved by HR</span>}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">No report</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className={`px-3 py-1.5 text-xs font-bold rounded-full flex items-center justify-center w-32 mx-auto ${
                            isLeave ? 'bg-yellow-100 text-yellow-800' :
                            isWFH ? 'bg-blue-100 text-blue-800' :
                            isHoliday ? 'bg-purple-100 text-purple-800' :
                            isApproved ? 'bg-green-100 text-green-800' :
                            isAbsent ? 'bg-red-100 text-red-800' :
                            'bg-slate-100 text-slate-800'
                          }`}>
                            {isLeave ? 'ON LEAVE' :
                             isWFH ? 'WFH' :
                             isHoliday ? 'HOLIDAY' :
                             isApproved ? <><CheckCircle className="w-3 h-3 mr-1" /> PRESENT</> :
                             isAbsent ? <><XCircle className="w-3 h-3 mr-1" /> ABSENT</> :
                             'PENDING'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}
    </Layout>
  );
}