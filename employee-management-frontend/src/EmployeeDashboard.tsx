import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import TaskSubmissionForm from './TaskSubmissionForm';
import axios from 'axios';
import {
  Clock,
  CheckCircle,
  CalendarDays,
  FileText,
  Briefcase,
  Send,
  Globe,
  AlertCircle,
  ClipboardList,
  Sparkles,
  Crown,
  MessageSquare
} from 'lucide-react';

export default function EmployeeDashboard() {
  const { token, user } = useAuth();
  const [todayHoliday] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [attendanceStatus, setAttendanceStatus] = useState<string | null>(null);
  const [attendanceCheckIn, setAttendanceCheckIn] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [clockInMessage, setClockInMessage] = useState('');
  const [clockingIn, setClockingIn] = useState(false);
  const [showLogForm, setShowLogForm] = useState(false);
  const [logDesc, setLogDesc] = useState('');
  const [logTaskTitle, setLogTaskTitle] = useState('');
  const [logAssignedBy, setLogAssignedBy] = useState('');
  const [logRemarks, setLogRemarks] = useState('');
  const [logSuccess, setLogSuccess] = useState(false);
  const [submittingLog, setSubmittingLog] = useState(false);

  const [updateTaskId, setUpdateTaskId] = useState<string | null>(null);
  const [updateMessage, setUpdateMessage] = useState('');
  const [sendingUpdate, setSendingUpdate] = useState(false);

  const fetchMyTasks = async () => {
    try {
      const response = await axios.get('/api/tasks/my-tasks', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTasks(response.data);
    } catch (error) {
      console.error('Failed to fetch tasks', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceStatus = async () => {
    try {
      const attRes = await axios.get('/api/attendance/today-status', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (attRes.data.status) setAttendanceStatus(attRes.data.status);
      if (attRes.data.checkIn) setAttendanceCheckIn(attRes.data.checkIn);
    } catch (error) {
      console.error('Failed to check attendance status', error);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchMyTasks();

    const checkDailyStatuses = async () => {
      try {
        await fetchAttendanceStatus();

        const logRes = await axios.get('/api/worklogs/today-status', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (logRes.data.submitted) setLogSuccess(true);
      } catch (error) {
        console.error('Failed to check statuses', error);
      }
    };
    checkDailyStatuses();
  }, [token]);

  const handleSendUpdate = async (taskId: string) => {
    if (!updateMessage.trim()) return;
    setSendingUpdate(true);
    try {
      await axios.post(`/api/tasks/${taskId}/update`, { message: updateMessage }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUpdateMessage('');
      setUpdateTaskId(null);
      fetchMyTasks();
    } catch (error) {
      console.error('Failed to send update', error);
    } finally {
      setSendingUpdate(false);
    }
  };

  const handleClockIn = async () => {
    if (clockingIn) return;
    setClockingIn(true);
    setClockInMessage('Fetching location...');

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          try {
            const response = await fetch(
              `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
            );
            const data = await response.json();
            const addressParts = [data.locality, data.city, data.principalSubdivision].filter(Boolean);
            const perfectAddress = addressParts.join(', ');
            await sendClockInRequest(perfectAddress || `${lat}, ${lon}`);
          } catch (error) {
            await sendClockInRequest(`${lat}, ${lon}`);
          }
        },
        async () => await sendClockInRequest('Location Denied'),
        { timeout: 10000, enableHighAccuracy: true }
      );
    } else {
      await sendClockInRequest('Location Not Supported');
    }
  };

  const sendClockInRequest = async (locationString: string) => {
    try {
      await axios.post('/api/attendance/self-clock-in',
        { location: locationString },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      await fetchAttendanceStatus();
      setAttendanceCheckIn((prev) => prev ?? new Date().toISOString());

      if (attendanceStatus !== 'wfh') {
        setAttendanceStatus('present');
      }
      setClockInMessage('');
    } catch (error: any) {
      setClockInMessage(error.response?.data?.message || 'Failed to clock in.');
    } finally {
      setClockingIn(false);
    }
  };

  const submitWorkLog = async () => {
    if (!logTaskTitle.trim()) {
      alert('Please enter the Task Title.');
      return;
    }
    if (!logAssignedBy.trim()) {
      alert('Please enter who Assigned the task.');
      return;
    }
    if (!logDesc.trim()) {
      alert('Please write a description of your work.');
      return;
    }
    if (!logRemarks.trim()) {
      alert('Please enter Remarks.');
      return;
    }
    if (!attendanceStatus) {
      alert('You must mark your attendance before submitting an EOD report.');
      return;
    }
    if (submittingLog) return;
    setSubmittingLog(true);

    try {
      await axios.post(
        '/api/worklogs/submit',
        {
          description: logDesc,
          taskTitle: logTaskTitle,
          assignedBy: logAssignedBy,
          remarks: logRemarks,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setShowLogForm(false);
      setLogDesc('');
      setLogTaskTitle('');
      setLogAssignedBy('');
      setLogRemarks('');
      setLogSuccess(true);
    } catch (error: any) {
      console.error('Failed to submit log', error);
      alert(error.response?.data?.message || 'Failed to submit EOD report');
    } finally {
      setSubmittingLog(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getAttendanceMessage = () => {
    if (attendanceStatus === 'present') return 'You have successfully marked your attendance.';
    if (attendanceStatus === 'leave') return 'You are on approved leave today.';
    if (attendanceStatus === 'wfh') {
      if (attendanceCheckIn) return 'You are approved to Work From Home — attendance recorded.';
      return 'You are approved to Work From Home. Please mark your attendance.';
    }
    return 'Mark your attendance to start your day.';
  };

  const getAttendanceColor = () => {
    if (attendanceStatus === 'present') return 'text-green-600';
    if (attendanceStatus === 'leave') return 'text-orange-600';
    if (attendanceStatus === 'wfh') return 'text-blue-600';
    return 'text-orange-500';
  };

  const isWfhPendingClockIn = attendanceStatus === 'wfh' && !attendanceCheckIn;

  if (loading) {
    return (
      <Layout>
        {todayHoliday && (
          <div className="mb-6 bg-gradient-to-r from-orange-500 to-pink-500 rounded-2xl p-6 text-white shadow-xl flex items-center gap-4 animate-fade-in-up">
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold">Today is a Holiday!</h3>
              <p className="text-orange-100">{todayHoliday.holidayTitle}</p>
            </div>
          </div>
        )}
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="w-14 h-14 border-4 border-white/30 border-t-orange-500 rounded-full animate-spin mb-5" />
          <p className="text-white font-semibold text-lg drop-shadow-lg">Loading your workspace...</p>
          <p className="text-white/70 text-sm mt-2">Preparing your dashboard</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* WELCOME HERO SECTION */}
      <div className="mb-8 rounded-3xl overflow-hidden relative shadow-2xl border border-slate-700/50 min-h-[260px] md:min-h-[300px] flex items-center">
        <div
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/bg-welcome.png')" }}
        ></div>
        <div className="absolute inset-0 z-10 bg-gradient-to-r from-slate-950/95 via-slate-900/80 to-transparent"></div>
        <div className="absolute right-0 bottom-0 z-20 h-full w-1/2 md:w-[45%] pointer-events-none flex justify-end">
          <img
            src="/girl-welcome.png"
            alt="Welcome"
            className="h-full md:h-[110%] object-contain object-bottom transition-transform duration-700 group-hover:scale-105"
          />
        </div>
        <div className="relative z-30 p-6 md:p-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-orange-500/20 border border-orange-400/40 rounded-full px-4 py-1.5 mb-5 backdrop-blur-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-400 animate-pulse" />
            <span className="text-orange-300 text-[11px] md:text-xs font-bold tracking-widest uppercase">Employee Workspace</span>
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-4 tracking-tight leading-tight">
            {getGreeting()},{' '}
            <span className="text-orange-400">{(user?.name?.trim().split(/\s+/).pop()) || 'Employee'}!</span>
          </h2>
          <p className="text-slate-300 max-w-md text-sm md:text-base leading-relaxed mb-6 font-medium">
            Welcome to your workspace. Let's make today productive. Don't forget to mark your attendance and submit your EOD report.
          </p>
          <div className="flex items-center gap-2 text-xs md:text-sm text-slate-300 font-medium bg-white/10 w-fit px-3 py-1.5 rounded-lg backdrop-blur-sm border border-white/10">
            <CalendarDays size={16} className="text-orange-400" />
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* ACTION CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 mb-8">
        {/* DAILY ATTENDANCE */}
        <div className="relative overflow-hidden p-5 md:p-7 rounded-2xl bg-white/65 backdrop-blur-xl border border-white/50 shadow-xl transition-all duration-300 hover:bg-white/75 hover:-translate-y-1 hover:shadow-2xl">
          <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-orange-400/20 blur-2xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-xl bg-orange-500/15 flex items-center justify-center">
                <Clock className={`w-6 h-6 ${getAttendanceColor()}`} />
              </div>
              <div>
                <h3 className="text-lg md:text-xl font-bold text-slate-900">Daily Attendance</h3>
                <p className="text-xs text-slate-500">Attendance tracking</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mb-5 min-h-[40px]">{getAttendanceMessage()}</p>

            {attendanceCheckIn && (
              <div className="mb-3 text-xs font-medium text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2 flex items-center gap-2">
                <Clock size={14} className="text-orange-500" />
                Clocked in at {new Date(attendanceCheckIn).toLocaleTimeString()}
              </div>
            )}

            {clockInMessage && (
              <div className="flex items-center gap-2 text-xs font-medium text-red-600 bg-red-50 p-2 rounded-lg mb-3">
                <AlertCircle size={15} /> {clockInMessage}
              </div>
            )}

            {!attendanceStatus || isWfhPendingClockIn ? (
              <button
                onClick={handleClockIn}
                disabled={clockingIn}
                className="w-full bg-orange-500 text-white px-4 py-3 rounded-xl text-sm font-bold hover:bg-orange-600 hover:shadow-lg hover:shadow-orange-500/30 transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {clockingIn
                  ? <><Clock size={17} className="animate-spin" /> Marking Attendance...</>
                  : <><CalendarDays size={17} /> {attendanceStatus === 'wfh' ? 'Mark Attendance (WFH)' : 'Mark Attendance'}</>}
              </button>
            ) : attendanceStatus === 'leave' ? (
              <div className="w-full text-center bg-orange-100 text-orange-700 px-4 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                <CalendarDays size={18} /> On Leave
              </div>
            ) : attendanceStatus === 'wfh' ? (
              <div className="w-full text-center bg-blue-100 text-blue-700 px-4 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                <CheckCircle size={18} /> Marked Successfully
              </div>
            ) : (
              <div className="w-full text-center bg-green-100 text-green-700 px-4 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                <CheckCircle size={18} /> Attended Successfully
              </div>
            )}
          </div>
        </div>

        {/* EOD REPORT */}
        <div className={`relative overflow-hidden p-5 md:p-7 rounded-2xl bg-white/65 backdrop-blur-xl border border-white/50 shadow-xl transition-all duration-300 hover:bg-white/75 hover:-translate-y-1 hover:shadow-2xl ${attendanceStatus === 'leave' ? 'opacity-60 cursor-not-allowed' : ''}`}>
          <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-blue-400/20 blur-2xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-xl bg-blue-500/15 flex items-center justify-center">
                <FileText className={`w-6 h-6 ${logSuccess ? 'text-green-600' : 'text-blue-600'}`} />
              </div>
              <div>
                <h3 className="text-lg md:text-xl font-bold text-slate-900">EOD Report</h3>
                <p className="text-xs text-slate-500">End of day submission</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mb-5 min-h-[40px]">
              {attendanceStatus === 'leave' ? 'You cannot submit a report while on leave.' : logSuccess ? 'Your daily report has been submitted successfully.' : 'Submit your daily work output before logging out.'}
            </p>
            {!logSuccess && attendanceStatus !== 'leave' && (
              <button onClick={() => setShowLogForm(!showLogForm)} className="w-full bg-slate-900 text-white px-4 py-3 rounded-xl text-sm font-bold hover:bg-slate-800 hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2">
                <Send size={17} /> {showLogForm ? 'Close Form' : 'Submit Report'}
              </button>
            )}
            {logSuccess && (
              <div className="w-full text-center bg-green-100 text-green-700 px-4 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2">
                <CheckCircle size={18} /> Report Submitted
              </div>
            )}
          </div>
        </div>
      </div>

      {/* EOD REPORT FORM */}
      {showLogForm && !logSuccess && attendanceStatus !== 'leave' && (
        <div className="bg-white/75 backdrop-blur-xl p-5 md:p-7 rounded-2xl border border-white/50 shadow-xl mb-8 animate-fade-in-up">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-11 h-11 rounded-xl bg-orange-500/15 flex items-center justify-center">
              <FileText className="text-orange-600" size={22} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">What did you accomplish today?</h3>
              <p className="text-sm text-slate-500">Share your work progress and daily achievements.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Task Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={logTaskTitle}
                onChange={(e) => setLogTaskTitle(e.target.value)}
                placeholder="e.g., EOD Reports page"
                className="w-full bg-white/80 border border-slate-200 rounded-xl p-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Assigned By <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={logAssignedBy}
                onChange={(e) => setLogAssignedBy(e.target.value)}
                placeholder="e.g., Admin"
                className="w-full bg-white/80 border border-slate-200 rounded-xl p-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Remarks <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={logRemarks}
                onChange={(e) => setLogRemarks(e.target.value)}
                placeholder="e.g., Completed on time"
                className="w-full bg-white/80 border border-slate-200 rounded-xl p-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>
          </div>

          <label className="block text-xs font-bold text-slate-700 mb-1">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            className="w-full bg-white/80 border border-slate-200 rounded-xl p-4 mb-4 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 transition-all resize-y"
            rows={4}
            required
            placeholder="e.g., I developed the new login page..."
            value={logDesc}
            onChange={(e) => setLogDesc(e.target.value)}
          />
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
            <p className="text-xs text-slate-500">All fields marked <span className="text-red-500">*</span> are required.</p>
            <button onClick={submitWorkLog} disabled={submittingLog} className="w-full sm:w-auto bg-orange-500 text-white px-7 py-3 rounded-xl text-sm font-bold hover:bg-orange-600 hover:shadow-lg hover:shadow-orange-500/30 transition-all duration-300 disabled:opacity-60 flex items-center justify-center gap-2">
              {submittingLog ? <><Clock size={17} className="animate-spin" /> Submitting...</> : <><Send size={17} /> Submit Log</>}
            </button>
          </div>
        </div>
      )}

      {/* MY TASKS */}
      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-xl md:text-2xl font-bold text-white flex items-center drop-shadow-md">
          <Briefcase className="w-6 h-6 mr-3 text-orange-400" /> My Tasks
        </h3>
        <span className="text-xs md:text-sm text-white/80 font-medium">
          {tasks.length} {tasks.length === 1 ? 'Task' : 'Tasks'}
        </span>
      </div>

      {tasks.length === 0 ? (
        <div className="bg-white/65 backdrop-blur-xl p-8 md:p-12 rounded-2xl border border-white/50 shadow-xl text-center">
          <div className="w-16 h-16 rounded-2xl bg-green-500/15 flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={35} className="text-green-600" />
          </div>
          <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-2">You're all caught up!</h3>
          <p className="text-sm text-slate-600">You have no tasks assigned right now.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 gap-5 md:gap-6">
          {tasks.map((task) => {
            const myEmail = user?.email?.toLowerCase();
            const assignees = task.assignees || [];
            const isGroupTask = assignees.length > 1;
            const taskLeadEmail = task.lead?.email?.toLowerCase();
            const assignedToEmail = task.assignedTo?.email?.toLowerCase();
            const isLead = taskLeadEmail
              ? taskLeadEmail === myEmail
              : assignedToEmail === myEmail;
            const canSubmit = task.status === 'pending' || task.status === 'in_progress';

            return (
              <div key={task.id} className="relative overflow-hidden bg-white/65 backdrop-blur-xl rounded-2xl border border-white/50 shadow-xl p-5 md:p-6 flex flex-col h-full hover:bg-white/80 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300">
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${task.status === 'completed' ? 'bg-green-500' : task.priority === 'high' ? 'bg-red-500' : 'bg-orange-500'}`} />
                <div className="flex items-start justify-between gap-3 mb-4 pl-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 shrink-0 rounded-xl bg-orange-500/15 flex items-center justify-center">
                      <Globe size={22} className="text-orange-600" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm md:text-base font-bold text-slate-900 leading-tight break-words">{task.title}</h3>
                      <p className="text-xs text-slate-500 mt-1">{isGroupTask ? 'Group Task' : 'Individual Task'}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 px-3 py-1 text-[10px] md:text-xs font-bold rounded-full ${task.priority === 'high' ? 'bg-red-100 text-red-700' : task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' : 'bg-blue-100 text-blue-700'}`}>
                    {task.priority.toUpperCase()}
                  </span>
                </div>

                <p className="text-xs md:text-sm text-slate-600 mb-3 pl-2 flex-grow leading-relaxed">{task.description}</p>

                {assignees.length > 0 && (
                  <div className="pl-2 mb-3 flex flex-wrap gap-1">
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
                )}

                {task.feedback && (
                  <div className="mb-3 pl-2">
                    <div className="flex items-start gap-1.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2">
                      <MessageSquare size={13} className="mt-0.5 shrink-0" />
                      <span><strong>Admin feedback:</strong> {task.feedback}</span>
                    </div>
                  </div>
                )}

                <div className="flex items-center text-xs md:text-sm text-slate-600 pl-2 mb-3">
                  <Clock size={16} className="mr-2 text-orange-500" />
                  {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
                </div>

                {isLead && task.status !== 'completed' && (
                  <div className="pl-2 mt-auto space-y-2">
                    {canSubmit && (
                      <button
                        onClick={() => setSelectedTask(task)}
                        className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-5 py-3 rounded-xl font-bold text-sm shadow-lg hover:shadow-orange-500/40 hover:scale-[1.02] transition-all duration-300"
                      >
                        <Send size={16} /> Submit Task
                      </button>
                    )}
                    {task.status === 'pending_approval' && (
                      <div className="w-full bg-orange-100 text-orange-700 px-3 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5">
                        <ClipboardList size={14} /> Pending Approval
                      </div>
                    )}
                    {task.updateRequested && (
                      <button
                        onClick={() => setUpdateTaskId(task.id)}
                        className="w-full flex items-center justify-center gap-2 bg-blue-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-blue-600 transition-all"
                      >
                        <MessageSquare size={14} /> Send Update
                      </button>
                    )}
                  </div>
                )}

                {!isLead && (
                  <div className="pl-2 mt-auto">
                    <span className={`inline-flex items-center justify-center gap-1.5 font-semibold capitalize px-3 py-2 rounded-lg text-xs ${task.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                      {task.status === 'completed' ? <CheckCircle size={14} /> : <ClipboardList size={14} />}
                      {task.status.replace('_', ' ')}
                    </span>
                  </div>
                )}

                {updateTaskId === task.id && (
                  <div className="mt-3 pl-2">
                    <textarea
                      value={updateMessage}
                      onChange={(e) => setUpdateMessage(e.target.value)}
                      rows={2}
                      placeholder="Write your update..."
                      className="w-full bg-white/90 border border-blue-300 rounded-lg p-2 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-400"
                    />
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => handleSendUpdate(task.id)}
                        disabled={sendingUpdate}
                        className="bg-blue-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-600 disabled:opacity-60"
                      >
                        {sendingUpdate ? 'Sending...' : 'Send'}
                      </button>
                      <button
                        onClick={() => { setUpdateTaskId(null); setUpdateMessage(''); }}
                        className="bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TASK SUBMISSION MODAL */}
      {selectedTask && createPortal(
        <div className="fixed inset-0 z-[999] bg-black/60 backdrop-blur-sm p-4 flex items-center justify-center overflow-y-auto">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <TaskSubmissionForm
              task={selectedTask}
              onCancel={() => setSelectedTask(null)}
              onSubmitted={() => {
                setSelectedTask(null);
                fetchMyTasks();
              }}
            />
          </div>
        </div>,
        document.body
      )}
    </Layout>
  );
}
