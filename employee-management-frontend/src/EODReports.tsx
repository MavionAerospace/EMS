import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import { Download, Calendar, FileText, Pencil, Check, X } from 'lucide-react';

const ALLOWED_DOWNLOAD_EMAILS = ['accounts@mavionaerospace.com'];

interface EodRow {
  employeeId: string;
  employeeCode: string;
  fullName: string;
  roleTitle: string;
  department: string;
  isIntern: boolean;
  submitted: boolean;
  logId: string | null;
  taskTitle: string | null;
  description: string | null;
  assignedBy: string | null;
  remarks: string | null;
  submittedAt: string | null;
  status: string | null;
}

export default function EODReports() {
  const { token, user } = useAuth();
  const [reports, setReports] = useState<EodRow[]>([]);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  // Editing state
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editAssignedBy, setEditAssignedBy] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const emailLower = (user?.email || '').toLowerCase();
  const isAdmin = user?.role === 'admin';
  const isSpecialAccountant = ALLOWED_DOWNLOAD_EMAILS.includes(emailLower);

  const canDownload = isAdmin || isSpecialAccountant;
  const canEdit = isAdmin || isSpecialAccountant;

  const fetchReports = async (date: string) => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/worklogs/by-date?date=${date}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReports(res.data);
    } catch (err) {
      console.error('Failed to fetch EOD reports', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchReports(selectedDate);
  }, [selectedDate, token]);

  const startEdit = (r: EodRow) => {
    if (!r.logId) return;
    setEditingLogId(r.logId);
    setEditTaskTitle(r.taskTitle || '');
    setEditAssignedBy(r.assignedBy || '');
    setEditDescription(r.description || '');
    setEditRemarks(r.remarks || '');
  };

  const cancelEdit = () => {
    setEditingLogId(null);
    setEditTaskTitle('');
    setEditAssignedBy('');
    setEditDescription('');
    setEditRemarks('');
  };

  const saveEdit = async (logId: string) => {
    if (!editTaskTitle.trim() || !editAssignedBy.trim() || !editDescription.trim() || !editRemarks.trim()) {
      alert('All fields are required.');
      return;
    }
    setSaving(true);
    try {
      await axios.patch(
        `/api/worklogs/${logId}`,
        {
          taskTitle: editTaskTitle,
          assignedBy: editAssignedBy,
          description: editDescription,
          remarks: editRemarks,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await fetchReports(selectedDate);
      cancelEdit();
    } catch (err: any) {
      console.error('Failed to update EOD report', err);
      alert(err.response?.data?.message || 'Failed to update EOD report');
    } finally {
      setSaving(false);
    }
  };

  const loadToPng = async () => {
    if ((window as any).htmlToImage) return (window as any).htmlToImage.toPng;
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src =
        'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.min.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load html-to-image'));
      document.body.appendChild(script);
    });
    return (window as any).htmlToImage.toPng;
  };

 
        const handleDownloadImage = async () => {
    if (!tableRef.current || !canDownload) return;
    setDownloading(true);
    try {
      const toPng = await loadToPng();
      const dataUrl = await toPng(tableRef.current, {
        cacheBust: true,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
        filter: (node: HTMLElement) => {
          // Hide elements with class "no-export" (like the Edit column)
          if (node instanceof HTMLElement && node.classList.contains('no-export')) {
            return false;
          }
          return true;
        },
      });
      const link = document.createElement('a');
      link.download = `EOD-Reports-${selectedDate}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to download image', err);
      alert('Could not generate image. Please try again.');
    } finally {
      setDownloading(false);
    }
  };
  return (
    <Layout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Controls */}
        <div className="bg-white/65 backdrop-blur-xl p-6 rounded-2xl border border-white/50 shadow-xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="text-orange-500" /> Daily EOD Reports
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              View and download employee End-of-Day reports.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2">
              <Calendar size={16} className="text-orange-500" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-sm text-slate-800 outline-none"
              />
            </div>

            {canDownload && (
              <button
                onClick={handleDownloadImage}
                disabled={downloading || reports.length === 0}
                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow-md transition disabled:opacity-50"
              >
                <Download size={17} />
                {downloading ? 'Generating...' : 'Download Image'}
              </button>
            )}
          </div>
        </div>

        {/* Report Table */}
        {loading ? (
          <p className="text-center text-white py-10">Loading reports...</p>
        ) : reports.length === 0 ? (
          <div className="bg-white/65 backdrop-blur-xl p-10 rounded-2xl text-center text-slate-600 border border-white/50">
            No employees found for {selectedDate}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div
              ref={tableRef}
              className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 min-w-[1200px]"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Mavion Aerospace — Daily EOD Report
                  </h2>
                  <p className="text-sm text-slate-500">Date: {selectedDate}</p>
                </div>
                <div className="text-sm text-slate-500">
                  Total Employees: <strong>{reports.length}</strong>
                </div>
              </div>

              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-xs uppercase tracking-wider">
                    <th className="p-3 border border-slate-200">S.No</th>
                    <th className="p-3 border border-slate-200">Employee Name</th>
                    <th className="p-3 border border-slate-200">Designation</th>
                    <th className="p-3 border border-slate-200">Task Title</th>
                    <th className="p-3 border border-slate-200">Task Description</th>
                    <th className="p-3 border border-slate-200">Assigned By</th>
                    <th className="p-3 border border-slate-200">Status</th>
                    <th className="p-3 border border-slate-200">Completion Date</th>
                    <th className="p-3 border border-slate-200">Remarks</th>
                    {canEdit && <th className="p-3 border border-slate-200 no-export">Edit</th>}
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r, index) => {
                    const isEditing = editingLogId === r.logId && !!r.logId;

                    return (
                      <tr key={r.employeeId} className="text-sm text-slate-800">
                        <td className="p-3 border border-slate-200 text-center">
                          {index + 1}
                        </td>
                        <td className="p-3 border border-slate-200 font-semibold">
                          {r.fullName || '-'}
                        </td>
                        <td className="p-3 border border-slate-200 text-slate-600">
                          {r.roleTitle || '-'}
                        </td>

                        {/* Task Title */}
                        <td className="p-3 border border-slate-200">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editTaskTitle}
                              onChange={(e) => setEditTaskTitle(e.target.value)}
                              className="w-full bg-white border border-orange-300 rounded-lg px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-orange-400"
                            />
                          ) : (
                            r.taskTitle || '-'
                          )}
                        </td>

                        {/* Description */}
                        <td className="p-3 border border-slate-200 text-slate-600 max-w-xs whitespace-pre-wrap">
                          {isEditing ? (
                            <textarea
                              rows={2}
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              className="w-full bg-white border border-orange-300 rounded-lg px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-orange-400 resize-y"
                            />
                          ) : (
                            r.description || '-'
                          )}
                        </td>

                        {/* Assigned By */}
                        <td className="p-3 border border-slate-200">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editAssignedBy}
                              onChange={(e) => setEditAssignedBy(e.target.value)}
                              className="w-full bg-white border border-orange-300 rounded-lg px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-orange-400"
                            />
                          ) : (
                            r.assignedBy || '-'
                          )}
                        </td>

                        {/* Status */}
                        <td className="p-3 border border-slate-200">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-bold ${
                              r.submitted
                                ? 'bg-green-100 text-green-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {r.submitted ? 'Submitted' : 'Not Submitted'}
                          </span>
                        </td>

                        {/* Completion Date */}
                        <td className="p-3 border border-slate-200 whitespace-nowrap">
                          {r.submittedAt
                            ? new Date(r.submittedAt).toLocaleDateString('en-IN')
                            : '-'}
                        </td>

                        {/* Remarks */}
                        <td className="p-3 border border-slate-200 text-slate-600 max-w-xs whitespace-pre-wrap">
                          {isEditing ? (
                            <textarea
                              rows={2}
                              value={editRemarks}
                              onChange={(e) => setEditRemarks(e.target.value)}
                              className="w-full bg-white border border-orange-300 rounded-lg px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-orange-400 resize-y"
                            />
                          ) : (
                            r.remarks || '-'
                          )}
                        </td>

                        {/* Edit Actions */}
                        {canEdit && (
                          <td className="p-3 border border-slate-200 whitespace-nowrap no-export">
                            {r.logId ? (
                              isEditing ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => saveEdit(r.logId!)}
                                    disabled={saving}
                                    className="p-1.5 rounded-lg bg-green-500 hover:bg-green-600 text-white disabled:opacity-60"
                                    title="Save"
                                  >
                                    <Check size={14} />
                                  </button>
                                  <button
                                    onClick={cancelEdit}
                                    disabled={saving}
                                    className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 disabled:opacity-60"
                                    title="Cancel"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => startEdit(r)}
                                  className="p-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white"
                                  title="Edit"
                                >
                                  <Pencil size={14} />
                                </button>
                              )
                            ) : (
                              <span className="text-xs text-slate-400">-</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
