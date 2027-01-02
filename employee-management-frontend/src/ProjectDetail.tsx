import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import {
  ArrowLeft, Calendar, Users, CheckCircle, Clock, Plus, Trash2,
} from 'lucide-react';

export default function ProjectDetail() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const [project, setProject] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState('');

  const isAdmin = user?.role === 'admin';

  const fetchProject = async () => {
    try {
      const res = await axios.get(`/api/projects/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProject(res.data);
    } catch (err) {
      console.error('Failed to load project', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    if (!isAdmin) return;
    try {
      const res = await axios.get('/api/admin/employees', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEmployees(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProject();
      fetchEmployees();
    }
  }, [token, id]);

  const addMember = async () => {
    if (!selectedEmployee) return;
    try {
      await axios.post(
        `/api/projects/${id}/members`,
        { employeeId: selectedEmployee },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSelectedEmployee('');
      fetchProject();
    } catch (err) {
      console.error(err);
    }
  };

  const removeMember = async (employeeId: string) => {
    try {
      await axios.delete(`/api/projects/${id}/members/${employeeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchProject();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading || !project) {
    return (
      <Layout>
        <p className="text-center text-white py-10">Loading project...</p>
      </Layout>
    );
  }

  const tasks = project.tasks || [];
  const done = tasks.filter((t: any) => t.status === 'completed').length;
  const progress = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-sm font-bold text-white hover:text-orange-300"
        >
          <ArrowLeft size={16} /> Back to Projects
        </Link>

        <div className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/50 shadow-xl p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">{project.name}</h1>
              <p className="text-sm text-slate-600 mt-1">{project.description || 'No description'}</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-orange-100 text-orange-700">
              {project.status.replace('_', ' ')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
            <div className="bg-white/70 border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-bold text-slate-500 uppercase">Manager</p>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {project.manager?.fullName || '-'}
              </p>
            </div>
            <div className="bg-white/70 border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-bold text-slate-500 uppercase">Start Date</p>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {project.startDate ? new Date(project.startDate).toLocaleDateString('en-IN') : '-'}
              </p>
            </div>
            <div className="bg-white/70 border border-slate-200 rounded-xl p-4">
              <p className="text-xs font-bold text-slate-500 uppercase">Due Date</p>
              <p className="text-sm font-bold text-slate-900 mt-1">
                {project.endDate ? new Date(project.endDate).toLocaleDateString('en-IN') : '-'}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
              <span>Progress</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Members */}
        <div className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/50 shadow-xl p-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Users size={18} className="text-orange-500" /> Members ({project.members?.length || 0})
          </h2>

          <div className="flex flex-wrap gap-2 mb-4">
            {project.members?.map((m: any) => (
              <div
                key={m.id}
                className="flex items-center gap-2 bg-white border border-slate-200 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                {m.employee?.fullName}
                {isAdmin && (
                  <button
                    onClick={() => removeMember(m.employeeId)}
                    className="text-red-400 hover:text-red-600"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            ))}
            {(!project.members || project.members.length === 0) && (
              <p className="text-sm text-slate-500">No members yet.</p>
            )}
          </div>

          {isAdmin && (
            <div className="flex items-center gap-2">
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-orange-400"
              >
                <option value="">Select employee to add...</option>
                {employees
                  .filter(
                    (e) => !project.members?.some((m: any) => m.employeeId === e.id)
                  )
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.fullName} — {e.roleTitle}
                    </option>
                  ))}
              </select>
              <button
                onClick={addMember}
                className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold px-4 py-2 rounded-xl"
              >
                <Plus size={15} /> Add
              </button>
            </div>
          )}
        </div>

        {/* Tasks */}
        <div className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/50 shadow-xl p-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <CheckCircle size={18} className="text-orange-500" /> Project Tasks ({tasks.length})
          </h2>

          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500">No tasks linked to this project yet.</p>
          ) : (
            <div className="space-y-3">
              {tasks.map((t: any) => (
                <div
                  key={t.id}
                  className="flex items-start justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900">{t.title}</p>
                    <p className="text-xs text-slate-600 mt-1">{t.description}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {t.assignees?.map((a: any) => (
                        <span
                          key={a.id}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-orange-100 text-orange-700"
                        >
                          {a.employee?.fullName}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                        t.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {t.status.replace('_', ' ')}
                    </span>
                    {t.dueDate && (
                      <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1 justify-end">
                        <Clock size={11} /> {new Date(t.dueDate).toLocaleDateString('en-IN')}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
