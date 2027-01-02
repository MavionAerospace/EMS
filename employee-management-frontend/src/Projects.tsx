import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import { FolderKanban, Plus, Calendar, Users, CheckCircle } from 'lucide-react';

export default function Projects() {
  const { token, user } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProjects = async () => {
    try {
      const res = await axios.get('/api/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProjects(res.data);
    } catch (err) {
      console.error('Failed to load projects', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchProjects();
  }, [token]);

  // Use real project.progress (synced by updates). Fallback to task calculation if missing.
  const getProgress = (p: any) => {
    if (typeof p.progress === 'number') return p.progress;
    const tasks = p.tasks || [];
    if (tasks.length === 0) return 0;
    const done = tasks.filter((t: any) => t.status === 'completed').length;
    return Math.round((done / tasks.length) * 100);
  };

  const statusColor = (status: string) => {
    if (status === 'completed') return 'bg-green-100 text-green-700';
    if (status === 'on_hold') return 'bg-amber-100 text-amber-700';
    if (status === 'planning') return 'bg-blue-100 text-blue-700';
    return 'bg-orange-100 text-orange-700';
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white/65 backdrop-blur-xl p-6 rounded-2xl border border-white/50 shadow-xl flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <FolderKanban className="text-orange-500" /> Projects
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {user?.role === 'admin'
                ? 'All company projects and their progress.'
                : 'Projects you are assigned to.'}
            </p>
          </div>
          {user?.role === 'admin' && (
            <Link
              to="/admin/projects/new"
              className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-md transition"
            >
              <Plus size={17} /> New Project
            </Link>
          )}
        </div>

        {loading ? (
          <p className="text-center text-white py-10">Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className="bg-white/65 backdrop-blur-xl p-10 rounded-2xl text-center text-slate-600 border border-white/50">
            No projects yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((p) => {
              const progress = getProgress(p);
              return (
                <Link
                  key={p.id}
                  to={`/projects/${p.id}`}
                  className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/50 shadow-xl p-5 hover:-translate-y-1 hover:shadow-2xl transition-all"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="text-lg font-bold text-slate-900 leading-tight">{p.name}</h3>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${statusColor(p.status)}`}>
                      {p.status.replace('_', ' ')}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 mb-4 min-h-[32px]">
                    {p.description || 'No description'}
                  </p>

                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full transition-all duration-500"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-xs font-bold text-slate-700 mb-4">{progress}% complete</p>

                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <Users size={13} className="text-orange-500" />
                      {p.members?.length || 0} members
                    </span>
                    <span className="flex items-center gap-1.5">
                      <CheckCircle size={13} className="text-orange-500" />
                      {p.tasks?.length || 0} tasks
                    </span>
                  </div>

                  {p.endDate && (
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar size={13} className="text-orange-500" />
                      Due {new Date(p.endDate).toLocaleDateString('en-IN')}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
