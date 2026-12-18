import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import Layout from './Layout';
import axios from 'axios';
import { User, Mail, Briefcase, Users, Phone, Camera, Lock, Download, FileText } from 'lucide-react';

export default function Profile() {
  const { token } = useAuth();
  
  const [profileData, setProfileData] = useState<any>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [personalEmail, setPersonalEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passMessage, setPassMessage] = useState('');

  const fetchProfileData = async () => {
    try {
      const res = await axios.get('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfileData(res.data);
      setPersonalEmail(res.data.personalEmail || '');
      setPhone(res.data.phone || '');
      setPhotoUrl(res.data.photoUrl || '');

      // Fetch employee documents
      try {
        const docRes = await axios.get(`/api/documents/employee/${res.data.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setDocuments(docRes.data);
      } catch (docError) {
        console.error('Failed to fetch documents', docError);
      }

    } catch (error) {
      console.error('Failed to fetch profile', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [token]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    try {
      await axios.patch('/api/auth/me', 
        { personalEmail, phone, photoUrl }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Profile updated successfully!');
      await fetchProfileData(); 
    } catch (error) {
      console.error('Failed to update profile', error);
      alert('Failed to update profile.');
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) {
      setPassMessage('Password must be at least 6 characters long.');
      return;
    }

    try {
      await axios.patch('/api/auth/change-password', 
        { oldPassword, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPassMessage('Password updated successfully!');
      setOldPassword('');
      setNewPassword('');
      setTimeout(() => {
        setPassMessage('');
        setShowPasswordForm(false);
      }, 3000);
    } catch (error: any) {
      setPassMessage(error.response?.data?.message || 'Failed to change password');
    }
  };

  // DOWNLOAD DOCUMENT WITH AUTH HEADER
  const handleDownloadDocument = async (docId: string, docName: string) => {
    try {
      const res = await axios.get(`/api/documents/file/${docId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // The fileData is a Base64 string
      let fileUrl = res.data.fileData;
      if (!fileUrl.startsWith('data:')) {
        fileUrl = `data:application/pdf;base64,${fileUrl}`;
      }

      // Trigger download without leaving the page
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = docName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
    } catch (error) {
      console.error('Failed to download document', error);
      alert('Failed to download document.');
    }
  };

  if (loading || !profileData) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="w-14 h-14 border-4 border-white/30 border-t-orange-500 rounded-full animate-spin mb-5" />
          <p className="text-white font-semibold text-lg drop-shadow-lg">Loading profile...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md">My Profile</h2>
        <p className="text-slate-200 mt-1 drop-shadow-sm">Manage your personal information and security.</p>
      </div>

      <div className="bg-white/65 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 p-6 md:p-8 max-w-3xl relative overflow-hidden animate-fade-in-up">
        
        {/* Decorative Glow */}
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-orange-400/20 blur-2xl pointer-events-none" />

        <div className="relative z-10">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start mb-8 pb-8 border-b border-slate-300/50 gap-6">
            <div className="relative">
              {photoUrl || profileData.photoUrl ? (
                <img 
                  src={photoUrl || profileData.photoUrl} 
                  alt="Profile" 
                  className="w-28 h-28 rounded-full object-cover border-4 border-white/80 shadow-lg" 
                />
              ) : (
                <div className="w-28 h-28 bg-orange-100 rounded-full flex items-center justify-center shadow-lg border-4 border-white/80">
                  <User className="w-14 h-14 text-orange-600" />
                </div>
              )}
              
              <label className="absolute bottom-0 right-0 bg-orange-500 p-2 rounded-full cursor-pointer hover:bg-orange-600 shadow-md transition-transform hover:scale-105">
                <Camera className="w-4 h-4 text-white" />
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            </div>
            <div className="text-center sm:text-left">
              <h3 className="text-3xl font-bold text-slate-900">{profileData.fullName}</h3>
              <p className="text-lg text-orange-600 font-semibold mt-1">{profileData.roleTitle}</p>
            </div>
          </div>

          {/* Official Details (Read Only) */}
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center">
            <span className="w-1.5 h-4 bg-orange-500 rounded-full mr-2"></span>
            Official Details
          </h4>
          <div className="space-y-3 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center text-slate-700 bg-white/40 p-3 rounded-xl border border-white/40 gap-1 sm:gap-3">
              <div className="flex items-center sm:w-44 shrink-0">
                <Mail className="w-5 h-5 mr-3 text-orange-500" />
                <span className="font-bold text-slate-800">Official Email:</span> 
              </div>
              <span className="text-slate-600 font-medium break-all">{profileData.email}</span>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center text-slate-700 bg-white/40 p-3 rounded-xl border border-white/40 gap-1 sm:gap-3">
              <div className="flex items-center sm:w-44 shrink-0">
                <Briefcase className="w-5 h-5 mr-3 text-orange-500" />
                <span className="font-bold text-slate-800">Role:</span> 
              </div>
              <span className="text-slate-600 font-medium">{profileData.roleTitle}</span>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center text-slate-700 bg-white/40 p-3 rounded-xl border border-white/40 gap-1 sm:gap-3">
              <div className="flex items-center sm:w-44 shrink-0">
                <Users className="w-5 h-5 mr-3 text-orange-500" />
                <span className="font-bold text-slate-800">Department:</span> 
              </div>
              <span className="text-slate-600 font-medium">{profileData.department}</span>
            </div>
          </div>

          {/* Personal Details (Editable) */}
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center">
            <span className="w-1.5 h-4 bg-orange-500 rounded-full mr-2"></span>
            Personal Details
          </h4>
          <div className="space-y-4 mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center text-slate-700 gap-2">
              <div className="flex items-center sm:w-44 shrink-0">
                <Mail className="w-5 h-5 mr-3 text-slate-400" />
                <span className="font-bold text-slate-800">Personal Email:</span> 
              </div>
              <input 
                type="email" 
                value={personalEmail} 
                onChange={(e) => setPersonalEmail(e.target.value)}
                className="bg-white/80 border border-slate-200 rounded-xl px-4 py-2.5 flex-1 focus:ring-2 focus:ring-orange-400 focus:border-orange-400 text-sm font-medium text-slate-800 outline-none transition-all"
                placeholder="Enter personal email"
              />
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center text-slate-700 gap-2">
              <div className="flex items-center sm:w-44 shrink-0">
                <Phone className="w-5 h-5 mr-3 text-slate-400" />
                <span className="font-bold text-slate-800">Phone Number:</span> 
              </div>
              <input 
                type="text" 
                value={phone} 
                onChange={(e) => setPhone(e.target.value)}
                className="bg-white/80 border border-slate-200 rounded-xl px-4 py-2.5 flex-1 focus:ring-2 focus:ring-orange-400 focus:border-orange-400 text-sm font-medium text-slate-800 outline-none transition-all"
                placeholder="Enter phone number"
              />
            </div>
          </div>

          {/* Save Button */}
          <div className="flex space-x-4 mb-8 pb-8 border-b border-slate-300/50">
            <button 
              onClick={handleSaveProfile} 
              className="bg-orange-500 text-white px-8 py-3 rounded-xl font-bold hover:bg-orange-600 hover:shadow-lg hover:shadow-orange-500/30 transition-all duration-300"
            >
              Save Changes
            </button>
          </div>

          {/* DOCUMENTS SECTION */}
          <div className="mb-8 pb-8 border-b border-slate-300/50">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center">
              <span className="w-1.5 h-4 bg-orange-500 rounded-full mr-2"></span>
              My Documents
            </h4>
            {documents.length === 0 ? (
              <p className="text-sm text-slate-500 italic">No documents uploaded yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {documents.map(doc => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleDownloadDocument(doc.id, doc.name);
                    }}
                    className="flex items-center justify-between p-4 bg-white/50 border border-white/50 rounded-xl hover:bg-white/70 transition-all group w-full text-left shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 group-hover:text-orange-600">{doc.name}</p>
                        <p className="text-xs text-slate-500 capitalize">{doc.type} • {new Date(doc.uploadedAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <Download className="w-5 h-5 text-slate-400 group-hover:text-orange-600" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Security / Password Section */}
          <div>
            {!showPasswordForm ? (
              <button 
                onClick={() => setShowPasswordForm(true)}
                className="flex items-center text-sm font-bold text-slate-600 hover:text-orange-600 transition-colors bg-white/40 px-4 py-2.5 rounded-xl border border-white/40"
              >
                <Lock className="w-4 h-4 mr-2" />
                Change Password
              </button>
            ) : (
              <div className="bg-slate-950/80 p-6 rounded-2xl border border-white/20 shadow-inner">
                <h4 className="text-md font-bold text-white mb-4 flex items-center">
                  <Lock className="w-5 h-5 mr-2 text-orange-400" /> Security Settings
                </h4>
                
                {passMessage && (
                  <div className={`p-3 mb-4 rounded-lg text-sm font-bold ${
                    passMessage.includes('success') 
                      ? 'bg-green-500/20 text-green-300 border border-green-500/30' 
                      : 'bg-red-500/20 text-red-300 border border-red-500/30'
                  }`}>
                    {passMessage}
                  </div>
                )}

                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Current Password</label>
                    <input 
                      type="password" 
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-xl p-3 text-sm text-white focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition-all"
                      placeholder="Enter current password"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 uppercase mb-1">New Password</label>
                    <input 
                      type="password" 
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-white/10 border border-white/20 rounded-xl p-3 text-sm text-white focus:ring-2 focus:ring-orange-400 focus:border-orange-400 outline-none transition-all"
                      placeholder="Enter new password (min 6 chars)"
                    />
                  </div>
                  <div className="flex space-x-3 pt-2">
                    <button 
                      onClick={handleChangePassword} 
                      className="bg-orange-500 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-orange-600 transition-colors shadow-sm"
                    >
                      Update Password
                    </button>
                    <button 
                      onClick={() => { setShowPasswordForm(false); setPassMessage(''); }} 
                      className="bg-white/10 border border-white/20 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-white/20 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </Layout>
  );
}