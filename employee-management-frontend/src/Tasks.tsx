import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { Clock, CheckCircle, XCircle, MessageSquare, Crown, Users, Send } from 'lucide-react';

export default function Tasks() {
  const { token } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = async () => {
    try {
      const res = await axios.get('/api/tasks/all', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTasks(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTasks(); }, [token]);

  const askUpdate = async (taskId: string) => {
    try {
      await axios.post(`/api/tasks/${taskId}/request-update`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchTasks();
    } catch (error) { console.error(error); }
  };

  const review = async (taskId: string, action: 'approve' | 'reject', feedback?: string) => {
    try {
      await axios.post(`/api/tasks/${taskId}/review`, { action, feedback }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchTasks();
    } catch (error) { console.error(error); }
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="w-14 h-14 border-4 border-white/30 border-t-orange-500 rounded-full animate-spin mb-5" />
          <p className="text-white font-semibold text-lg drop-shadow-lg">Loading tasks...</p>
        </div>
      </Layout>
    );
  }

  const activeTasks = tasks.filter(t => t.status !== 'completed');
  const pendingApproval = tasks.filter(t => t.status === 'pending_approval');
  const completedTasks = tasks.filter(t => t.status === 'completed');

  return (
    <Layout>
      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md flex items-center">
          <Clock className="w-7 h-7 mr-3 text-orange-400" /> All Tasks
        </h2>
        <p className="text-slate-200 mt-1 drop-shadow-sm">Manage all tasks — ask for updates, approve submissions.</p>
      </div>

      {/* PENDING APPROVAL */}
      {pendingApproval.length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-bold text-white mb-4">Pending Approval ({pendingApproval.length})</h3>
          <div className="space-y-3">
            {pendingApproval.map(task => (
              <div key={task.id} className="bg-white/65 backdrop-blur-xl p-5 rounded-2xl shadow-xl border border-orange-300/50">
                <div className="flex justify-between items-start gap-4 mb-3">
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900">{task.title}</h4>
                    <p className="text-xs text-slate-600 mt-1">{task.description}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {task.assignees?.map((a: any) => (
                        <span key={a.id} className={`text-[10px] px-2 py-0.5 rounded-full ${a.isLead ? 'bg-orange-100 text-orange-700 font-bold' : 'bg-slate-100 text-slate-600'}`}>
                          {a.isLead && <Crown size={9} className="inline mr-0.5" />}
                          {a.employee.fullName}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Assigned by: {task.assignedBy?.email}</p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => review(task.id, 'approve')}
                      className="flex items-center gap-1 bg-green-500 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-green-600"
                    >
                      <CheckCircle size={14} /> Approve & Close
                    </button>
                    <button
                      onClick={() => {
                        const fb = prompt('Feedback for rejection:');
                        if (fb) review(task.id, 'reject', fb);
                      }}
                      className="flex items-center gap-1 bg-red-500 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-red-600"
                    >
                      <XCircle size={14} /> Reject with feedback
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ACTIVE TASKS */}
      {activeTasks.filter(t => t.status !== 'pending_approval').length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-bold text-white mb-4">Active Tasks</h3>
          <div className="space-y-3">
            {activeTasks.filter(t => t.status !== 'pending_approval').map(task => (
              <div key={task.id} className="bg-white/65 backdrop-blur-xl p-5 rounded-2xl shadow-xl border border-white/50">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <h4 className="font-bold text-slate-900">{task.title}</h4>
                    <p className="text-xs text-slate-600 mt-1">{task.description}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {task.assignees?.map((a: any) => (
                        <span key={a.id} className={`text-[10px] px-2 py-0.5 rounded-full ${a.isLead ? 'bg-orange-100 text-orange-700 font-bold' : 'bg-slate-100 text-slate-600'}`}>
                          {a.isLead && <Crown size={9} className="inline mr-0.5" />}
                          {a.employee.fullName}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 mt-2">Assigned by: {task.assignedBy?.email}</p>
                    {task.updateRequested && (
                      <span className="inline-block mt-2 text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                        Update requested
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => askUpdate(task.id)}
                    className="flex items-center gap-1 bg-blue-500 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-blue-600"
                  >
                    <MessageSquare size={14} /> Ask Update
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COMPLETED */}
      {completedTasks.length > 0 && (
        <div>
          <h3 className="text-lg font-bold text-white mb-4">Completed ({completedTasks.length})</h3>
          <div className="space-y-3">
            {completedTasks.map(task => (
              <div key={task.id} className="bg-white/50 backdrop-blur-xl p-4 rounded-2xl shadow-md border border-green-300/50 opacity-80">
                <h4 className="font-bold text-slate-800 line-through">{task.title}</h4>
                <p className="text-xs text-slate-500 mt-1">Completed · Assigned by {task.assignedBy?.email}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
}