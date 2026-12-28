import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from './AuthContext';
import axios from 'axios';
import { Mail, Briefcase, Key, X, Upload, FileText, UserPlus, Building2 } from 'lucide-react';

export default function EmployeesList() {
  const { token } = useAuth();
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newEmp, setNewEmp] = useState({
    fullName: '',
    email: '',
    roleTitle: '',
    department: '',
    isIntern: false
  });
  const [submitting, setSubmitting] = useState(false);

  const [showDocModal, setShowDocModal] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('offer');
  const [docFile, setDocFile] = useState<string | null>(null);

  useEffect(() => {
    if (showAddModal || showDocModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [showAddModal, showDocModal]);

  const fetchEmployees = async () => {
    try {
      const res = await axios.get('/api/admin/employees', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEmployees(res.data);
    } catch (error) {
      console.error('Failed to fetch employees', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [token]);

  const handleResetPassword = async (userId: string, name: string) => {
    if (window.confirm(`Reset password for ${name} to 'Password123!'?`)) {
      try {
        await axios.post(
          `/api/admin/employees/${userId}/reset-password`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert('Password reset successfully!');
      } catch (error) {
        alert('Failed to reset password.');
      }
    }
  };

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post('/api/admin/employees', newEmp, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Employee created! Default password: Password123!');
      setShowAddModal(false);
      setNewEmp({ fullName: '', email: '', roleTitle: '', department: '', isIntern: false });
      fetchEmployees();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to create employee.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDocFile(reader.result as string);
        if (!docName) setDocName(file.name);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUploadDoc = async () => {
    if (!selectedEmpId || !docName || !docFile) {
      alert('Please fill all fields and select a file.');
      return;
    }
    try {
      await axios.post(
        '/api/documents/upload',
        { employeeId: selectedEmpId, name: docName, type: docType, fileData: docFile },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Document uploaded!');
      setShowDocModal(false);
      setDocName('');
      setDocFile(null);
    } catch (error) {
      alert('Failed to upload document.');
    }
  };

  if (loading) {
    return <div className="text-center mt-20 text-white">Loading employees...</div>;
  }

  // Filter out MD, then sort by ID ascending (numeric sort if possible)
  const filteredAndSorted = employees
    .filter((emp) => emp.roleTitle !== 'Managing Director')
    .sort((a, b) => {
      const aId = a.id ?? '';
      const bId = b.id ?? '';
      return aId.localeCompare(bId);
    });

  return (
    <div>
      {/* Header with Add Button */}
      <div className="mb-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white drop-shadow-md">Employee Directory</h2>
          <p className="text-slate-200 text-sm sm:text-base">
            Manage all team members and their documents.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="w-full sm:w-auto bg-orange-500 text-white px-5 py-3 sm:py-2.5 rounded-xl font-bold hover:bg-orange-600 shadow-lg flex items-center justify-center whitespace-nowrap transition"
        >
          <UserPlus className="w-5 h-5 mr-2 shrink-0" />
          <span>Add Employee</span>
        </button>
      </div>

      {/* Employee Table */}
      <div className="bg-white/65 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="min-w-[960px] w-full divide-y divide-slate-200/60">
            <thead className="bg-slate-900/5">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">
                  Employee ID
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">
                  Name
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">
                  Department
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">
                  Role
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase whitespace-nowrap">
                  Contact
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-slate-600 uppercase whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50">
              {filteredAndSorted.map((emp) => (
                <tr key={emp.id} className="hover:bg-white/40 transition-colors">
                  {/* Employee ID */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded-md"
                      title={emp.id}
                    >
                      {emp.id?.slice(0, 8)}…
                    </span>
                  </td>

                  {/* Name */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-700 font-bold mr-4 shrink-0">
                        {emp.fullName.charAt(0)}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">{emp.fullName}</div>
                        {emp.isIntern && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                            Intern
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Department */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-slate-700 font-medium">
                      <Building2 className="w-4 h-4 mr-2 text-teal-500 shrink-0" />
                      {emp.department || '—'}
                    </div>
                  </td>

                  {/* Role */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-slate-700 font-medium">
                      <Briefcase className="w-4 h-4 mr-2 text-orange-500 shrink-0" />
                      {emp.roleTitle}
                    </div>
                  </td>

                  {/* Contact */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center text-sm text-slate-600">
                      <Mail className="w-4 h-4 mr-2 text-slate-400 shrink-0" />
                      {emp.email}
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <button
                      onClick={() => {
                        setSelectedEmpId(emp.id);
                        setShowDocModal(true);
                      }}
                      className="inline-flex items-center text-purple-600 hover:text-purple-800 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg transition-colors"
                      title="Upload Document"
                    >
                      <FileText className="w-4 h-4 mr-1" /> Docs
                    </button>

                    <button
                      onClick={() => handleResetPassword(emp.userId || emp.id, emp.fullName)}
                      className="inline-flex items-center text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <Key className="w-4 h-4 mr-1" /> Reset Pass
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD EMPLOYEE MODAL */}
      {showAddModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setShowAddModal(false)}
          >
            <div
              className="bg-slate-900/95 border border-white/20 rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-lg font-bold text-white">Add New Employee</h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddEmployee} className="space-y-4">
                <input
                  type="text"
                  placeholder="Full Name"
                  required
                  value={newEmp.fullName}
                  onChange={(e) => setNewEmp({ ...newEmp, fullName: e.target.value })}
                  className="w-full bg-white/10 border border-white/20 p-3 rounded-xl text-white text-sm outline-none focus:ring-2 focus:ring-orange-400"
                />
                <input
                  type="email"
                  placeholder="Official Email"
                  required
                  value={newEmp.email}
                  onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })}
                  className="w-full bg-white/10 border border-white/20 p-3 rounded-xl text-white text-sm outline-none focus:ring-2 focus:ring-orange-400"
                />
                <input
                  type="text"
                  placeholder="Role Title (e.g., Full Stack Dev)"
                  required
                  value={newEmp.roleTitle}
                  onChange={(e) => setNewEmp({ ...newEmp, roleTitle: e.target.value })}
                  className="w-full bg-white/10 border border-white/20 p-3 rounded-xl text-white text-sm outline-none focus:ring-2 focus:ring-orange-400"
                />
                <input
                  type="text"
                  placeholder="Department"
                  required
                  value={newEmp.department}
                  onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })}
                  className="w-full bg-white/10 border border-white/20 p-3 rounded-xl text-white text-sm outline-none focus:ring-2 focus:ring-orange-400"
                />
                <div className="flex items-center bg-orange-500/15 p-3 rounded-xl border border-orange-400/30">
                  <input
                    type="checkbox"
                    id="isIntern"
                    checked={newEmp.isIntern}
                    onChange={(e) => setNewEmp({ ...newEmp, isIntern: e.target.checked })}
                    className="w-4 h-4 text-orange-600 rounded"
                  />
                  <label htmlFor="isIntern" className="ml-2 text-sm font-bold text-orange-200">
                    This is an Intern
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold hover:bg-orange-600 transition disabled:opacity-60"
                >
                  {submitting ? 'Creating Account...' : 'Create Employee & Login'}
                </button>
                <p className="text-xs text-center text-slate-400">
                  Default login password will be <strong>Password123!</strong>
                </p>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* UPLOAD DOCUMENT MODAL */}
      {showDocModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            onClick={() => setShowDocModal(false)}
          >
            <div
              className="bg-slate-900/95 border border-white/20 rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-5">
                <h3 className="text-lg font-bold text-white">Upload Document</h3>
                <button
                  onClick={() => setShowDocModal(false)}
                  className="text-slate-400 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-2">
                    Document Type
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 p-3 rounded-xl text-white text-sm outline-none"
                  >
                    <option value="offer" className="bg-slate-900">Offer Letter</option>
                    <option value="payslip" className="bg-slate-900">Payslip</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-2">
                    Document Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Offer_Letter_Triveni.pdf"
                    value={docName}
                    onChange={(e) => setDocName(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 p-3 rounded-xl text-white text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-2">
                    Select PDF File
                  </label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="w-full bg-white/10 border border-white/20 p-2 rounded-xl text-slate-300 text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-bold file:bg-orange-500 file:text-white"
                  />
                </div>

                <button
                  onClick={handleUploadDoc}
                  className="w-full bg-orange-500 text-white py-3 rounded-xl font-bold hover:bg-orange-600 transition flex items-center justify-center"
                >
                  <Upload className="w-4 h-4 mr-2" /> Upload Document
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
