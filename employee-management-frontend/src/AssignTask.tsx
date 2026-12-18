import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, Calendar, FileText, AlertCircle, CheckCircle } from 'lucide-react';

export default function AssignTask() {
  const { token } = useAuth();
  const navigate = useNavigate();
  
  const [employees, setEmployees] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assignedToEmail: '',
    priority: 'medium',
    dueDate: ''
  });
  const [status, setStatus] = useState({ type: '', message: '' });

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await axios.get('/api/admin/employees', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setEmployees(res.data);
        if (res.data.length > 0) {
          setFormData(prev => ({ ...prev, assignedToEmail: res.data[0].email }));
        }
      } catch (error) {
        console.error('Failed to fetch employees', error);
      }
    };
    fetchEmployees();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({ type: 'loading', message: 'Assigning task...' });
    
    try {
      await axios.post('/api/tasks', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStatus({ type: 'success', message: 'Task assigned successfully!' });
      
      setFormData({
        title: '',
        description: '',
        assignedToEmail: employees[0]?.email || '',
        priority: 'medium',
        dueDate: ''
      });

      setTimeout(() => navigate('/admin'), 2000);
      
    } catch (error: any) {
      setStatus({ type: 'error', message: error.response?.data?.message || 'Failed to assign task' });
    }
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8 flex items-center">
        <button 
          onClick={() => navigate('/admin')} 
          className="mr-4 p-2 rounded-xl bg-white/40 hover:bg-white/60 text-slate-700 transition-all border border-white/40"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md">Assign a New Task</h2>
          <p className="text-slate-200 mt-1 drop-shadow-sm">Create and assign tasks to your team.</p>
        </div>
      </div>

      {/* Main Glass Card */}
      <div className="bg-white/65 backdrop-blur-xl p-6 md:p-8 rounded-2xl shadow-xl border border-white/50 max-w-2xl relative overflow-hidden animate-fade-in-up">
        
        {/* Decorative Glow */}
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
            
            {/* Task Title */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Task Title</label>
              <input 
                type="text" 
                required
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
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
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="w-full bg-white/80 border border-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 placeholder:text-slate-400 transition-all resize-y"
                placeholder="Provide details about the task..."
              />
            </div>

            {/* Assign To & Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Assign To</label>
                <select 
                  value={formData.assignedToEmail}
                  onChange={(e) => setFormData({...formData, assignedToEmail: e.target.value})}
                  className="w-full bg-white/80 border border-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 transition-all"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.email}>
                      {emp.fullName} ({emp.roleTitle})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Priority</label>
                <select 
                  value={formData.priority}
                  onChange={(e) => setFormData({...formData, priority: e.target.value})}
                  className="w-full bg-white/80 border border-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 transition-all"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            {/* Due Date */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">Due Date</label>
              <input 
                type="date" 
                value={formData.dueDate}
                onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                min={today}
                className="w-full bg-white/80 border border-slate-200 px-4 py-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-slate-800 transition-all"
              />
            </div>

            {/* Submit Button */}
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
                  <Briefcase size={18} />
                  Assign Task
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}