import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { Calendar, Check, X, MapPin, Clock } from 'lucide-react';

export default function Attendance() {
  const { token } = useAuth();
  const [viewMode, setViewMode] = useState<'daily' | 'range'>('daily');
  
  // Daily states
  const [employees, setEmployees] = useState<any[]>([]);
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Range states
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [rangeData, setRangeData] = useState<any[]>([]);
  
  const [_loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Fetch Daily Data
  const fetchDailyData = async () => {
    setLoading(true);
    try {
      const empRes = await axios.get('/api/attendance/employees', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEmployees(empRes.data);

      const attRes = await axios.get(`/api/attendance/daily?date=${selectedDate}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAttendanceData(attRes.data);
    } catch (error) {
      console.error('Error fetching data', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Range Data
  const fetchRangeData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/attendance/range?start=${startDate}&end=${endDate}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRangeData(res.data);
    } catch (error) {
      console.error('Error fetching range data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === 'daily') {
      fetchDailyData();
    } else {
      fetchRangeData();
    }
  }, [viewMode, selectedDate, startDate, endDate, token]);

  const handleMark = async (email: string, status: string) => {
    try {
      await axios.post('/api/attendance/mark', {
        employeeEmail: email,
        status: status,
        checkIn: status === 'present' ? new Date().toISOString() : null
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage(`Marked as ${status} successfully!`);
      fetchDailyData(); 
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Failed to mark attendance', error);
      setMessage('Failed to mark attendance.');
    }
  };

  const getAttendanceRecord = (empEmail: string) => {
    return attendanceData.find(a => a.employee?.email?.toLowerCase() === empEmail?.toLowerCase());
  };

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md">Attendance Register</h2>
          <p className="text-slate-200 mt-1 drop-shadow-sm">View daily attendance or filter by a specific date range.</p>
        </div>
        
        {/* Toggle View Mode */}
        <div className="flex bg-white/80 backdrop-blur-md p-1 rounded-xl border border-white/40 shadow-lg">
          <button 
            onClick={() => setViewMode('daily')}
            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
              viewMode === 'daily' 
                ? 'bg-orange-500 text-white shadow-md' 
                : 'text-slate-600 hover:text-orange-600'
            }`}
          >
            Daily View
          </button>
          <button 
            onClick={() => setViewMode('range')}
            className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
              viewMode === 'range' 
                ? 'bg-orange-500 text-white shadow-md' 
                : 'text-slate-600 hover:text-orange-600'
            }`}
          >
            Date Range
          </button>
        </div>
      </div>

      {message && (
        <div className="mb-6 p-4 bg-green-500/20 text-green-100 rounded-xl border border-green-400/30 font-bold shadow-lg">
          {message}
        </div>
      )}

      {/* Filter Controls */}
      <div className="bg-white/65 backdrop-blur-xl p-5 rounded-2xl shadow-xl border border-white/50 mb-8 flex flex-wrap gap-4 items-center">
        {viewMode === 'daily' ? (
          <div className="flex items-center space-x-3 bg-white/80 px-4 py-2 rounded-xl border border-slate-200">
            <Calendar className="w-5 h-5 text-orange-500" />
            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="focus:outline-none text-slate-800 font-bold bg-transparent"
            />
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex items-center space-x-3 bg-white/80 px-4 py-2 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase">From:</span>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="focus:outline-none text-slate-800 font-bold bg-transparent"
              />
            </div>
            <div className="flex items-center space-x-3 bg-white/80 px-4 py-2 rounded-xl border border-slate-200">
              <span className="text-xs font-bold text-slate-500 uppercase">To:</span>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="focus:outline-none text-slate-800 font-bold bg-transparent"
              />
            </div>
          </div>
        )}
      </div>

      {/* Table with Horizontal Scroll */}
      <div className="bg-white/65 backdrop-blur-xl shadow-xl rounded-2xl border border-white/50 overflow-hidden">
        
        {/* THIS DIV ENABLES HORIZONTAL SCROLL ON MOBILE */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200/60">
            <thead className="bg-slate-900/5">
              <tr>
                {viewMode === 'range' && (
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">Date</th>
                )}
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">Employee</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">Status</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">Time & Location</th>
                {viewMode === 'daily' && (
                  <th className="px-6 py-4 text-right text-xs font-bold text-slate-600 uppercase whitespace-nowrap">Action</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50">
              {viewMode === 'daily' ? (
                employees.filter((emp) => emp.roleTitle !== 'Managing Director').map((emp) => {
                  const record = getAttendanceRecord(emp.email);
                  return (
                    <tr key={emp.id} className="hover:bg-white/40 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-slate-900">{emp.fullName}</div>
                        <div className="text-xs text-slate-600 font-medium">{emp.roleTitle}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        {record?.status === 'present' ? (
                          <span className="px-3 py-1 text-xs font-bold rounded-full bg-green-100 text-green-700">Present</span>
                        ) : record?.status === 'absent' ? (
                          <span className="px-3 py-1 text-xs font-bold rounded-full bg-red-100 text-red-700">Absent</span>
                        ) : record?.status === 'leave' ? (
                          <span className="px-3 py-1 text-xs font-bold rounded-full bg-yellow-100 text-yellow-700">Leave</span>
                        ) : record?.status === 'wfh' ? (
                          <span className="px-3 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-700">WFH</span>
                        ) : record?.status === 'pending_approval' ? (
                          <span className="px-3 py-1 text-xs font-bold rounded-full bg-orange-100 text-orange-700">Pending</span>
                        ) : (
                          <span className="px-3 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-600">Not Marked</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {record?.checkIn ? (
                          <div className="flex flex-col space-y-1 text-xs text-slate-700">
                            <div className="flex items-center font-medium">
                              <Clock className="w-3.5 h-3.5 mr-1.5 text-orange-500" />
                              {new Date(record.checkIn).toLocaleTimeString()}
                            </div>
                            {record.notes && record.notes.includes('Location:') ? (
                              <div className="flex items-center">
                                <MapPin className="w-3.5 h-3.5 mr-1.5 text-blue-500" />
                                <span className="truncate max-w-[200px]" title={record.notes.replace('Location: ', '')}>
                                  {record.notes.replace('Location: ', '')}
                                </span>
                              </div>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        {!record && (
                          <div className="flex justify-end space-x-2">
                            <button onClick={() => handleMark(emp.email, 'present')} className="flex items-center px-3 py-1.5 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg font-bold text-xs transition-colors">
                              <Check className="w-3.5 h-3.5 mr-1" /> Present
                            </button>
                            <button onClick={() => handleMark(emp.email, 'absent')} className="flex items-center px-3 py-1.5 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg font-bold text-xs transition-colors">
                              <X className="w-3.5 h-3.5 mr-1" /> Absent
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                rangeData.map((record) => (
                  <tr key={record.id} className="hover:bg-white/40 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-slate-900">
                      {new Date(record.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-slate-900">{record.employee.fullName}</div>
                      <div className="text-xs text-slate-600 font-medium">{record.employee.roleTitle}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {record.status === 'present' ? (
                        <span className="px-3 py-1 text-xs font-bold rounded-full bg-green-100 text-green-700">Present</span>
                      ) : record.status === 'absent' ? (
                        <span className="px-3 py-1 text-xs font-bold rounded-full bg-red-100 text-red-700">Absent</span>
                      ) : record.status === 'leave' ? (
                        <span className="px-3 py-1 text-xs font-bold rounded-full bg-yellow-100 text-yellow-700">Leave</span>
                      ) : (
                        <span className="px-3 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-700">WFH</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {record.checkIn ? (
                        <div className="flex flex-col space-y-1 text-xs text-slate-700">
                          <div className="flex items-center font-medium">
                            <Clock className="w-3.5 h-3.5 mr-1.5 text-orange-500" />
                            {new Date(record.checkIn).toLocaleTimeString()}
                          </div>
                          {record.notes && record.notes.includes('Location:') ? (
                            <div className="flex items-center">
                              <MapPin className="w-3.5 h-3.5 mr-1.5 text-blue-500" />
                              <span className="truncate max-w-[200px]" title={record.notes.replace('Location: ', '')}>
                                {record.notes.replace('Location: ', '')}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}