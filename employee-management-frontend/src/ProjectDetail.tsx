import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import {
  ArrowLeft, Users, CheckCircle, Clock, Plus, Trash2, TrendingUp, MessageSquare, Send
} from 'lucide-react';

export default function ProjectDetail() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const [project, setProject] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState('');

  // Update form states
  const [updateProgress, setUpdateProgress] = useState<number>(0);
  const [updateNote, setUpdateNote] = useState('');
  const [postingUpdate, setPostingUpdate] = useState(false);

  // Admin progress edit
  const [editProgress, setEditProgress] = useState<number>(0);
  const [savingProgress, setSavingProgress] = useState(false);

  const isAdmin = user?.role === 'admin';

  const fetchProject = async () => {
    try {
      const res = await axios.get(`/api/projects/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProject(res.data);
      setUpdateProgress(res.data.progress || 0);
      setEditProgress(res.data.progress || 0);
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

  const postUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateNote.trim()) {
      alert('Please write a progress note.');
      return;
    }
    if (updateProgress < 0 || updateProgress > 100) {
      alert('Progress must be between 0 and 100.');
      return;
    }
    setPostingUpdate(true);
    try {
      await axios.post(
        `/api/projects/${id}/updates`,
        { progress: Number(updateProgress), note: updateNote.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUpdateNote('');
      fetchProject();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to post update');
    } finally {
      setPostingUpdate(false);
    }
  };

  const saveAdminProgress = async () => {
    setSavingProgress(true);
    try {
      await axios.patch(
        `/api/projects/${id}`,
        { progress: Number(editProgress) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      fetchProject();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update progress');
    } finally {
      setSavingProgress(false);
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
  const updates = project.updates || [];
  const progress = project.progress ?? 0;

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-6">
        <Link
          to="/projects"
          className="inline-flex items-center gap-2 text-sm font-bold text-white hover:text-orange-300"
        >
          <ArrowLeft size={16} /> Back to Projects
        </Link>

        {/* Project Header + Overall Progress */}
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
            <div className="flex justify-between text-sm font-bold text-slate-800 mb-1.5">
              <span className="flex items-center gap-1.5">
                <TrendingUp size={16} className="text-orange-500" /> Overall Progress
              </span>
              <span className="text-orange-600">{progress}%</span>
            </div>
            <div className="h-3 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* Admin can directly override progress */}
            {isAdmin && (
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editProgress}
                  onChange={(e) => setEditProgress(Number(e.target.value))}
                  className="w-24 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
                />
                <span className="text-xs text-slate-500">%</span>
                <button
                  onClick={saveAdminProgress}
                  disabled={savingProgress}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-1.5 rounded-lg disabled:opacity-60"
                >
                  {savingProgress ? 'Saving...' : 'Set Progress'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* POST PROGRESS UPDATE (Admin + Project Members) */}
        <div className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/50 shadow-xl p-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <MessageSquare size={18} className="text-orange-500" /> Post Progress Update
          </h2>

          <form onSubmit={postUpdate} className="space-y-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-bold text-slate-700 uppercase">Progress %</label>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={updateProgress}
                onChange={(e) => setUpdateProgress(Number(e.target.value))}
                className="flex-1 accent-orange-500"
              />
              <span className="text-lg font-extrabold text-orange-600 w-14 text-right">
                {updateProgress}%
              </span>
            </div>

            <textarea
              rows={3}
              required
              value={updateNote}
              onChange={(e) => setUpdateNote(e.target.value)}
              placeholder="What was completed? Any blockers? e.g., Deployed staging environment and fixed auth redirect..."
              className="w-full bg-white border border-slate-200 rounded-xl p-3 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-orange-400 resize-y"
            />

            <button
              type="submit"
              disabled={postingUpdate}
              className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-md transition disabled:opacity-60"
            >
              <Send size={15} /> {postingUpdate ? 'Posting...' : 'Post Update'}
            </button>
          </form>
        </div>

        {/* PROGRESS UPDATES FEED */}
        <div className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/50 shadow-xl p-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Clock size={18} className="text-orange-500" /> Progress History ({updates.length})
          </h2>

          {updates.length === 0 ? (
            <p className="text-sm text-slate-500">No progress updates posted yet.</p>
          ) : (
            <div className="space-y-3">
              {updates.map((u: any) => (
                <div
                  key={u.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-sm text-slate-900">
                        {u.employee?.fullName || 'Admin'}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-700">
                        {u.progress}%
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{u.note}</p>
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      {new Date(u.createdAt).toLocaleString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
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
                  .filter((e) => !project.members?.some((m: any) => m.employeeId === e.id))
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

        {/* Linked Tasks */}
        <div className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/50 shadow-xl p-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-4">
            <CheckCircle size={18} className="text-orange-500" /> Linked Tasks ({tasks.length})
          </h2>

          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500">
              No tasks linked to this project yet. (Project updates above track progress.)
            </p>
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
