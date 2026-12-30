import { useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import axios from 'axios';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import { Download, Calendar, FileText } from 'lucide-react';

interface EodReport {
  id: string;
  date: string;
  remarks?: string;
  status?: string;
  completedAt?: string;
  employee: {
    employeeCode?: string;
    fullName: string;
    roleTitle: string;
  };
  task?: {
    title: string;
    description?: string;
  };
  assignedBy?: {
    fullName: string;
  };
}

// 👇 Set the email of the ONLY employee who should see the download button
const ALLOWED_DOWNLOAD_EMAILS = [
  'accountant@mavionaerospace.com', // change this to the actual employee's email
];

export default function EodReports() {
  const { token, user } = useAuth();
  const [reports, setReports] = useState<EodReport[]>([]);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const tableRef = useRef<HTMLDivElement>(null);

  // Check if the logged-in user is the allowed employee
  const canDownload = ALLOWED_DOWNLOAD_EMAILS.includes(
    (user?.email || '').toLowerCase()
  );

  const fetchReports = async (date: string) => {
    setLoading(true);
    try {
      const res = await axios.get(`/api/worklogs/daily?date=${date}`, {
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

  const handleDownloadImage = async () => {
    if (!tableRef.current || !canDownload) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(tableRef.current, {
        cacheBust: true,
        backgroundColor: '#ffffff',
        pixelRatio: 2,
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

            {/* 👇 Download button only visible to the specific employee */}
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
            No EOD reports submitted on {selectedDate}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div
              ref={tableRef}
              className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 min-w-[1100px]"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">
                    Mavion Aerospace — Daily EOD Report
                  </h2>
                  <p className="text-sm text-slate-500">Date: {selectedDate}</p>
                </div>
                <div className="text-sm text-slate-500">
                  Total Records: <strong>{reports.length}</strong>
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
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r, index) => (
                    <tr key={r.id} className="text-sm text-slate-800">
                      <td className="p-3 border border-slate-200 text-center">
                        {index + 1}
                      </td>
                      <td className="p-3 border border-slate-200 font-semibold">
                        {r.employee?.fullName || '-'}
                      </td>
                      <td className="p-3 border border-slate-200 text-slate-600">
                        {r.employee?.roleTitle || '-'}
                      </td>
                      <td className="p-3 border border-slate-200">
                        {r.task?.title || '-'}
                      </td>
                      <td className="p-3 border border-slate-200 text-slate-600 max-w-xs whitespace-pre-wrap">
                        {r.task?.description || r.remarks || '-'}
                      </td>
                      <td className="p-3 border border-slate-200">
                        {r.assignedBy?.fullName || '-'}
                      </td>
                      <td className="p-3 border border-slate-200">
                        <span className="px-2 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
                          {r.status || 'Submitted'}
                        </span>
                      </td>
                      <td className="p-3 border border-slate-200 whitespace-nowrap">
                        {r.completedAt
                          ? new Date(r.completedAt).toLocaleDateString('en-IN')
                          : r.date
                          ? new Date(r.date).toLocaleDateString('en-IN')
                          : '-'}
                      </td>
                      <td className="p-3 border border-slate-200 text-slate-600 max-w-xs whitespace-pre-wrap">
                        {r.remarks || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
