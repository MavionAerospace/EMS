
import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  AlertCircle,
  CheckCircle,
  UserPlus,
  Crown,
  Users,
  User,
} from 'lucide-react';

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

  const [status, setStatus] = useState({
    type: '',
    message: '',
  });

  // FETCH EMPLOYEES AND TASKS
  useEffect(() => {
    const fetchData = async () => {
      try {
        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [empRes, taskRes] = await Promise.all([
          axios.get('/api/admin/employees', { headers }),
          axios.get('/api/tasks/all', { headers }),
        ]);

        setEmployees(empRes.data);
        setAllTasks(taskRes.data);
      } catch (error) {
        console.error('Failed to fetch data', error);
      }
    };

    if (token) fetchData();
  }, [token]);

  // SELECT / DESELECT EMPLOYEES
  const toggleAssignee = (email: string) => {
    setSelectedEmails(prev => {
      const updated = prev.includes(email)
        ? prev.filter(e => e !== email)
        : [...prev, email];

      if (!updated.includes(leadEmail)) {
        setLeadEmail('');
      }

      return updated;
    });
  };

  // AUTOMATIC INDIVIDUAL / GROUP IDENTIFICATION
  const isGroupTask = selectedEmails.length > 1;

  // CHECK ACTIVE TASKS
  const getActiveTaskNames = (email: string) => {
    return allTasks
      .filter(task => {
        const active = task.status !== 'completed';

        const assigned = task.assignees?.some(
          (a: any) => a.employee.email === email
        );

        const legacyAssigned = task.assignedTo?.email === email;

        return active && (assigned || legacyAssigned);
      })
      .map(task => task.title);
  };

  // ASSIGN TASK
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedEmails.length === 0) {
      setStatus({
        type: 'error',
        message: 'Please select at least one employee.',
      });
      return;
    }

    // Lead is required only for group tasks
    if (isGroupTask && !leadEmail) {
      setStatus({
        type: 'error',
        message: 'Please select a team lead for the group task.',
      });
      return;
    }

    setStatus({
      type: 'loading',
      message: 'Assigning task...',
    });

    try {
      await axios.post(
        '/api/tasks',
        {
          ...formData,
          assigneeEmails: selectedEmails,
          leadEmail: isGroupTask ? leadEmail : undefined,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setStatus({
        type: 'success',
        message: 'Task assigned successfully!',
      });

      setFormData({
        title: '',
        description: '',
        priority: 'medium',
        dueDate: '',
      });

      setSelectedEmails([]);
      setLeadEmail('');

      setTimeout(() => navigate('/admin'), 1500);

    } catch (error: any) {
      setStatus({
        type: 'error',
        message:
          error.response?.data?.message ||
          'Failed to assign task.',
      });
    }
  };

  const today = new Date().toLocaleDateString('en-CA');

  return (
    <Layout>
      <div className="mb-8 flex items-center">
        <button
          onClick={() => navigate('/admin')}
          className="mr-4 p-2 rounded-xl bg-white/40 hover:bg-white/60 text-slate-700 border border-white/40"
        >
          <ArrowLeft size={20} />
        </button>

        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white">
            Assign a New Task
          </h2>
          <p className="text-slate-200 mt-1">
            Assign individual or collaborative tasks to your team.
          </p>
        </div>
      </div>

      <div className="bg-white/75 backdrop-blur-xl p-6 md:p-8 rounded-2xl shadow-xl border border-white/50 max-w-3xl">

        {status.message && (
          <div className={`p-4 mb-6 rounded-xl font-semibold flex items-center gap-2 ${
            status.type === 'error'
              ? 'bg-red-50 text-red-700'
              : status.type === 'success'
              ? 'bg-green-50 text-green-700'
              : 'bg-blue-50 text-blue-700'
          }`}>
            {status.type === 'success'
              ? <CheckCircle size={18} />
              : <AlertCircle size={18} />
            }
            {status.message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* TASK TITLE */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Task Title *
            </label>

            <input
              type="text"
              required
              value={formData.title}
              onChange={e =>
                setFormData({
                  ...formData,
                  title: e.target.value,
                })
              }
              placeholder="e.g. Complete drone inspection report"
              className="w-full bg-white border border-slate-200 px-4 py-3 rounded-xl text-sm text-slate-800 outline-none focus:ring-2 focus:ring-orange-400"
            />
          </div>

          {/* DESCRIPTION */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Task Description
            </label>

            <textarea
              rows={4}
              value={formData.description}
              onChange={e =>
                setFormData({
                  ...formData,
                  description: e.target.value,
                })
              }
              placeholder="Explain the objective, requirements and expected outcome..."
              className="w-full bg-white border border-slate-200 px-4 py-3 rounded-xl text-sm text-slate-800 outline-none focus:ring-2 focus:ring-orange-400 resize-y"
            />
          </div>

          {/* EMPLOYEE SELECTION */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
              <UserPlus size={17} />
              Assign To
            </label>

            <div className="bg-white border border-slate-200 rounded-xl p-3 max-h-64 overflow-y-auto space-y-2">

              {employees
                .filter(emp => emp.roleTitle !== 'Managing Director')
                .map(emp => {
                  const selected = selectedEmails.includes(emp.email);
                  const activeTasks = getActiveTaskNames(emp.email);

                  return (
                    <label
                      key={emp.id}
                      className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer border transition ${
                        selected
                          ? 'bg-orange-50 border-orange-300'
                          : 'border-transparent hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleAssignee(emp.email)}
                        className="mt-1 accent-orange-500"
                      />

                      <div className="flex-1">
                        <p className="text-sm font-bold text-slate-800">
                          {emp.fullName}
                        </p>

                        <p className="text-xs text-slate-500">
                          {emp.roleTitle} · {emp.department}
                        </p>

                        {activeTasks.length > 0 && (
                          <p className="text-xs text-amber-700 mt-2">
                            Currently assigned: {activeTasks.join(', ')}
                          </p>
                        )}
                      </div>
                    </label>
                  );
                })}
            </div>
          </div>

          {/* TASK TYPE PREVIEW */}
          {selectedEmails.length > 0 && (
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">

              <div className="flex items-center gap-3">
                <div className="bg-white p-2 rounded-lg text-orange-600">
                  {isGroupTask
                    ? <Users size={22} />
                    : <User size={22} />
                  }
                </div>

                <div>
                  <p className="font-bold text-slate-800">
                    {isGroupTask ? 'Group Task' : 'Individual Task'}
                  </p>

                  <p className="text-xs text-slate-600">
                    {selectedEmails.length} employee(s) selected
                  </p>
                </div>
              </div>

              {/* TEAM LEAD DROPDOWN: ONLY FOR GROUP TASKS */}
              {selectedEmails.length > 1 && (
                <div className="mt-4">

                  <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                    <Crown size={16} className="text-orange-500" />
                    Select Team Lead *
                  </label>

                  <select
                    value={leadEmail}
                    onChange={e => setLeadEmail(e.target.value)}
                    required
                    className="w-full bg-white border border-slate-200 px-4 py-3 rounded-xl text-sm text-slate-800 outline-none focus:ring-2 focus:ring-orange-400"
                  >
                    <option value="">
                      Select a team lead...
                    </option>

                    {selectedEmails.map(email => {
                      const emp = employees.find(
                        e => e.email === email
                      );

                      return emp ? (
                        <option key={email} value={email}>
                          {emp.fullName} ({emp.roleTitle})
                        </option>
                      ) : null;
                    })}
                  </select>

                  <p className="text-xs text-slate-500 mt-2">
                    The team lead will coordinate the group and submit the final task report.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* PRIORITY AND DUE DATE */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Priority
              </label>

              <select
                value={formData.priority}
                onChange={e =>
                  setFormData({
                    ...formData,
                    priority: e.target.value,
                  })
                }
                className="w-full bg-white border border-slate-200 px-4 py-3 rounded-xl text-sm text-slate-800"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Due Date
              </label>

              <input
                type="date"
                value={formData.dueDate}
                min={today}
                onChange={e =>
                  setFormData({
                    ...formData,
                    dueDate: e.target.value,
                  })
                }
                className="w-full bg-white border border-slate-200 px-4 py-3 rounded-xl text-sm text-slate-800"
              />
            </div>

          </div>

          {/* SUBMIT */}
          <button
            type="submit"
            disabled={status.type === 'loading'}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3.5 rounded-xl font-bold shadow-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Briefcase size={18} />
            {status.type === 'loading'
              ? 'Assigning Task...'
              : 'Assign Task'
            }
          </button>

        </form>
      </div>
    </Layout>
  );
}
