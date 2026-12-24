import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, AlertCircle, CheckCircle, UserPlus, Crown } from 'lucide-react';

export default function AssignTask() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [employees, setEmployees] = useState<any[]>([]);
  const [allTasks, setAllTasks] = useState<any[]>([]);
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [leadEmail, setLeadEmail] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    dueDate: '',
  });
  const [status, setStatus] = useState({ type: '', message: '' });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const empRes = await axios.get('/api/admin/employees', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEmployees(empRes.data);

        const taskRes = await axios.get('/api/tasks/all', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAllTasks(taskRes.data);
      } catch (error) {
        console.error('Failed to fetch data', error);
      }
    };
    fetchData();
  }, [token]);

  const toggleAssignee = (email: string) => {
    setSelectedEmails(prev =>
      prev.includes(email) ? prev.filter(e => e !== email) : [...prev, email]
    );
    if (leadEmail === email) setLeadEmail('');
  };

  // Busy check: employee has an active task (not completed)
  const isBusy = (email: string) => {
    return allTasks.some(task => {
      const isActive = task.status !== 'completed';
      const inAssignees = task.assignees?.some((a: any) => a.employee.email === email);
      const isLead = task.lead?.email === email;
      const isAssignedTo = task.assignedTo?.email === email;
      return isActive && (inAssignees || isLead || isAssignedTo);
    });
  };

  const getActiveTaskNames = (email: string) => {
    return allTasks
      .filter(task => {
        const isActive = task.status !== 'completed';
        const inAssignees = task.assignees?.some((a: any) => a.employee.email === email);
        const isLead = task.lead?.email === email;
        const isAssignedTo = task.assignedTo?.email === email;
        return isActive && (inAssignees || isLead || isAssignedTo);
      })
      .map(t => t.title);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEmails.length === 0) {
      setStatus({ type: 'error', message: 'Please select at least one employee.' });
      return;
    }
    if (!leadEmail) {
      setStatus({ type: 'error', message: 'Please select a lead from the assignees.' });
      return;
    }
    setStatus({ type: 'loading', message: 'Assigning task...' });

    try {
      await axios.post('/api/tasks', {
        ...formData,
        assigneeEmails: selectedEmails,
        leadEmail,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStatus({ type: 'success', message: 'Task assigned successfully!' });
      setFormData({ title: '', description: '', priority: 'medium', dueDate: '' });
      setSelectedEmails([]);
      setLeadEmail('');
      setTimeout(() => navigate('/admin'), 2000);
    } catch (error: any) {
      setStatus({ type: 'error', message: error.response?.data?.message || 'Failed to assign task' });
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <Layout>
      <div className="mb-8 flex items-center">
        <button
          onClick={() => navigate('/admin')}
          className="mr-4 p-2 rounded-xl bg-white/40 hover:bg-white/60 text-slate-700 transition-all border border-white/40"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md">Assign a New Task</h2>
          <p className="text-slate-200 mt-1 drop-shadow-sm">Create and assign group tasks to your team.</p>
        </div>
      </div>

      <div className="bg-white/65 backdrop-blur-xl p-6 md:p-8 rounded-2xl shadow-xl border border-white/50 max-w-2xl relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-orange-400/20 blur-2xl pointer-events-none" />

        <div className="relative z-10">
          {status.message && (
            <div className={`p-4 mb-6 rounded-xl font-bold flex items-center gap-2 ${
              status.type === 'error'
                ? 'bg-red-50 text-red-700 border border-red-200'
                : status.type === 'success'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
            }`}>
              {status.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
              {status.message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Title */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Task Title</label>
              <input
                type="text" required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-white/80 border border-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 placeholder:text-slate-400 transition-all"
                placeholder="e.g., Update UAV flight logs"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Description</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-white/80 border border-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 placeholder:text-slate-400 transition-all resize-y"
                placeholder="Provide details about the task..."
              />
            </div>

            {/* Assignees (multi-select) */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center">
                <UserPlus size={14} className="mr-1" /> Assign To (select one or more)
              </label>
              <div className="bg-white/80 border border-slate-200 rounded-xl p-2 max-h-52 overflow-y-auto space-y-1">
                {employees.filter(e => e.roleTitle !== 'Managing Director').map(emp => {
                  const busy = isBusy(emp.email);
                  const activeTasks = getActiveTaskNames(emp.email);
                  const selected = selectedEmails.includes(emp.email);
                  return (
                    <label
                      key={emp.id}
                      className={`flex items-start gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                        selected ? 'bg-orange-50 border border-orange-200' : 'hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleAssignee(emp.email)}
                        className="mt-1 w-4 h-4 text-orange-500 rounded"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-800">{emp.fullName}</span>
                          <span className="text-[10px] text-slate-500">{emp.roleTitle}</span>
                        </div>
                        {busy && (
                          <div className="mt-1 text-[10px] text-red-600 font-medium flex items-start gap-1">
                            <AlertCircle size={11} className="mt-0.5 shrink-0" />
                            <span>Already working on: {activeTasks.join(', ')}</span>
                          </div>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Lead dropdown */}
            {selectedEmails.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2 flex items-center">
                  <Crown size={14} className="mr-1 text-orange-500" /> Task Lead (must be one of the assignees)
                </label>
                <select
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  required
                  className="w-full bg-white/80 border border-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 transition-all"
                >
                  <option value="">Select a lead...</option>
                  {selectedEmails.map(email => {
                    const emp = employees.find(e => e.email === email);
                    return emp ? <option key={email} value={email}>{emp.fullName} ({emp.roleTitle})</option> : null;
                  })}
                </select>
              </div>
            )}

            {/* Priority & Due Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Priority</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full bg-white/80 border border-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 transition-all"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Due Date</label>
                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  min={today}
                  className="w-full bg-white/80 border border-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={status.type === 'loading'}
              className="w-full bg-orange-500 text-white py-3.5 px-4 rounded-xl font-bold hover:bg-orange-600 hover:shadow-lg hover:shadow-orange-500/30 transition-all duration-300 disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {status.type === 'loading' ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  Assigning...
                </>
              ) : (
                <>
                  <Briefcase size={18} /> Assign Task
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}