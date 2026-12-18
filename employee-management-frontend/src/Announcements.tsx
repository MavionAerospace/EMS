import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { Bell, Calendar, Trash2, Plus, Sparkles, Clock, Briefcase, X, AlertTriangle } from 'lucide-react';

export default function Announcements() {
  const { token, user } = useAuth();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [type, setType] = useState('notice');
  const [submitting, setSubmitting] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  const fetchAnnouncements = async () => {
    try {
      const res = await axios.get('/api/announcements', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnnouncements(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAnnouncements(); }, [token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post('/api/announcements', 
        { title, content, date, time, type },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTitle(''); setContent(''); setDate(''); setTime(''); setType('notice');
      fetchAnnouncements();
    } catch (error) {
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await axios.delete(`/api/announcements/${deleteId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDeleteId(null);
      fetchAnnouncements();
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="w-14 h-14 border-4 border-white/30 border-t-orange-500 rounded-full animate-spin mb-5" />
          <p className="text-white font-semibold text-lg drop-shadow-lg">Loading announcements...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Custom Delete Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-slate-900/95 border border-white/20 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-fade-in-up">
            <div className="flex items-center gap-3 mb-4 text-red-400">
              <AlertTriangle size={28} />
              <h3 className="text-lg font-bold text-white">Delete Announcement?</h3>
            </div>
            <p className="text-slate-300 text-sm mb-6">This action cannot be undone. The announcement will be permanently removed.</p>
            <div className="flex gap-3">
              <button onClick={confirmDelete} className="flex-1 bg-red-500 text-white py-2.5 rounded-xl font-bold hover:bg-red-600 transition">Yes, Delete</button>
              <button onClick={() => setDeleteId(null)} className="flex-1 bg-white/10 text-white py-2.5 rounded-xl font-bold hover:bg-white/20 transition">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md flex items-center">
          <Bell className="w-7 h-7 mr-3 text-orange-400" />
          Company Announcements
        </h2>
        <p className="text-slate-200 mt-1 drop-shadow-sm">
          Public holidays and important notices.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        
        {/* Admin Form */}
        {user?.role === 'admin' && (
          <div className="lg:col-span-1">
            <div className="bg-slate-950/75 backdrop-blur-xl p-6 rounded-2xl shadow-xl border border-white/20 relative overflow-hidden">
              <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-orange-500/20 blur-2xl pointer-events-none" />
              
              <div className="relative z-10">
                <h3 className="text-lg font-bold text-white mb-5 flex items-center">
                  <Plus className="w-5 h-5 mr-2 text-orange-400" /> New Announcement
                </h3>
                <form onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Type</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setType('notice')}
                        className={`p-3 rounded-xl text-sm font-bold flex items-center justify-center transition-all ${
                          type === 'notice' 
                            ? 'bg-orange-500 text-white shadow-lg' 
                            : 'bg-white/10 text-slate-300 hover:bg-white/20'
                        }`}
                      >
                        <Briefcase size={16} className="mr-2" /> Notice
                      </button>
                      <button
                        type="button"
                        onClick={() => setType('holiday')}
                        className={`p-3 rounded-xl text-sm font-bold flex items-center justify-center transition-all ${
                          type === 'holiday' 
                            ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-lg' 
                            : 'bg-white/10 text-slate-300 hover:bg-white/20'
                        }`}
                      >
                        <Sparkles size={16} className="mr-2" /> Holiday
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Title</label>
                    <input 
                      type="text" required value={title} onChange={e => setTitle(e.target.value)} 
                      className="w-full bg-white/10 border border-white/20 p-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-white placeholder:text-slate-400 transition-all" 
                      placeholder="e.g., Diwali Holiday" 
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Date</label>
                      <input 
                        type="date" 
                        required 
                        min={todayStr}
                        value={date} 
                        onChange={e => setDate(e.target.value)} 
                        className="w-full bg-white/10 border border-white/20 p-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-white transition-all [color-scheme:dark]" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Time (Optional)</label>
                      <input 
                        type="time" 
                        value={time} 
                        onChange={e => setTime(e.target.value)} 
                        className="w-full bg-white/10 border border-white/20 p-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-white transition-all [color-scheme:dark]" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Message</label>
                    <textarea 
                      required value={content} onChange={e => setContent(e.target.value)} rows={3} 
                      className="w-full bg-white/10 border border-white/20 p-3 rounded-xl focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none text-sm font-medium text-white placeholder:text-slate-400 transition-all" 
                      placeholder="Details about the announcement..." 
                    />
                  </div>

                  <button 
                    type="submit" disabled={submitting}
                    className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold hover:bg-orange-600 hover:shadow-lg hover:shadow-orange-500/30 transition-all duration-300 disabled:opacity-60"
                  >
                    {submitting ? 'Posting...' : 'Post Announcement'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Announcements List */}
        <div className={user?.role === 'admin' ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <div className="space-y-3">
            {announcements.length === 0 ? (
              <div className="bg-slate-950/75 backdrop-blur-xl p-10 rounded-2xl shadow-xl border border-white/20 text-center">
                <div className="w-20 h-20 rounded-2xl bg-orange-500/15 flex items-center justify-center mx-auto mb-5">
                  <Bell className="w-10 h-10 text-orange-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-1">No announcements yet</h3>
                <p className="text-slate-400 text-sm">Company updates and holidays will appear here.</p>
              </div>
            ) : (
              announcements.map((ann) => {
                const isHoliday = ann.type === 'holiday';
                
                return (
                  <div 
                    key={ann.id} 
                    className={`relative overflow-hidden p-4 rounded-xl shadow-lg border backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl ${
                      isHoliday 
                        ? 'bg-slate-950/80 border-orange-500/40 ring-1 ring-orange-400/20' 
                        : 'bg-white/75 border-white/60 hover:bg-white/85'
                    }`}
                  >
                    {isHoliday && (
                      <>
                        <div className="absolute -right-10 -top-10 w-24 h-24 rounded-full bg-orange-500/30 blur-2xl pointer-events-none" />
                        <div className="absolute -left-10 -bottom-10 w-24 h-24 rounded-full bg-pink-500/20 blur-2xl pointer-events-none" />
                      </>
                    )}

                    <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      
                      <div className="flex-1 min-w-0">
                        <h3 className={`text-base font-bold flex items-center gap-2 ${
                          isHoliday ? 'text-white' : 'text-slate-900'
                        }`}>
                          {isHoliday ? <Sparkles className="w-4 h-4 text-orange-400 shrink-0" /> : <Bell className="w-4 h-4 text-orange-500 shrink-0" />}
                          <span className="truncate">{ann.title}</span>
                        </h3>
                        <p className={`text-xs mt-1 line-clamp-1 ${
                          isHoliday ? 'text-slate-300' : 'text-slate-600'
                        }`}>
                          {ann.content}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex flex-col items-end">
                          <span className={`flex items-center text-xs font-bold ${
                            isHoliday ? 'text-slate-300' : 'text-slate-500'
                          }`}>
                            <Calendar className="w-3.5 h-3.5 mr-1.5" />
                            {new Date(ann.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          {ann.time && (
                            <span className={`flex items-center text-[10px] font-bold mt-0.5 ${
                              isHoliday ? 'text-orange-300' : 'text-orange-600'
                            }`}>
                              <Clock className="w-3 h-3 mr-1" /> {ann.time}
                            </span>
                          )}
                        </div>
                        
                        {isHoliday && (
                          <span className="bg-gradient-to-r from-orange-500 to-pink-500 text-white px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm">
                            Holiday
                          </span>
                        )}
                        
                        {user?.role === 'admin' && (
                          <button 
                            onClick={() => setDeleteId(ann.id)} 
                            className={`transition-colors p-1.5 rounded-lg ${
                              isHoliday 
                                ? 'text-red-300 hover:text-red-200 hover:bg-red-500/20' 
                                : 'text-red-400 hover:text-red-600 hover:bg-red-50'
                            }`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>
    </Layout>
  );
}