
import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, MapPin, Clock, CheckCircle2, XCircle, UserCheck, Handshake,
  ShieldAlert, ArrowRight, ChevronRight, ExternalLink, User as UserIcon,
  FileText, FileSearch, RefreshCw, ArrowRightLeft, Edit, Trash2, AlertTriangle, Users, UserPlus, PenTool
} from 'lucide-react';
import { User, FreelanceActivityLog, VehicleRecoveryTask, TaskStatus, UserRole } from '../types';

const FreelanceAuthManagement: React.FC<{ user: User }> = ({ user }) => {
  const [logs, setLogs] = useState<FreelanceActivityLog[]>([]);
  const [taskRequests, setTaskRequests] = useState<VehicleRecoveryTask[]>([]);
  const [userRequests, setUserRequests] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<'FREELANCE' | 'SK_CHANGES' | 'USER_CHANGES'>('FREELANCE');

  const isHead = user.role === UserRole.HEAD;

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadData = () => {
    const savedLogs = localStorage.getItem('kawitan_freelance_logs');
    if (savedLogs) {
      const allLogs: FreelanceActivityLog[] = JSON.parse(savedLogs);
      // Hanya tampilkan yang PENDING dan ditujukan ke anggota ini
      setLogs(allLogs.filter(l => l.referralMemberId === user.id && l.status === 'PENDING').reverse());
    }

    if (isHead) {
      const savedTasks = localStorage.getItem('kawitan_tasks');
      if (savedTasks) {
        const allTasks: VehicleRecoveryTask[] = JSON.parse(savedTasks);
        setTaskRequests(allTasks.filter(t => t.status === TaskStatus.PENDING_EDIT || t.status === TaskStatus.PENDING_DELETE));
      }

      const savedUsers = localStorage.getItem('kawitan_users');
      if (savedUsers) {
        const allUsers: User[] = JSON.parse(savedUsers);
        setUserRequests(allUsers.filter(u => u.status === 'waiting_auth' || u.status === 'pending_edit' || u.status === 'pending_delete'));
      }
    }
  };

  const handleApproveFreelance = (log: FreelanceActivityLog, approved: boolean) => {
    // Tetap ambil lokasi GPS staf secara diam-diam untuk keperluan Direktur
    navigator.geolocation.getCurrentPosition((pos) => {
      const saved = localStorage.getItem('kawitan_freelance_logs');
      if (!saved) return;
      
      const allLogs: FreelanceActivityLog[] = JSON.parse(saved);
      const updatedLogs = allLogs.map(l => {
        if (l.id === log.id) {
          return {
            ...l,
            status: approved ? 'APPROVED' : 'REJECTED' as any,
            approvalTime: new Date().toISOString(),
            approvalLocation: { lat: pos.coords.latitude, lng: pos.coords.longitude }
          };
        }
        return l;
      });
      localStorage.setItem('kawitan_freelance_logs', JSON.stringify(updatedLogs));

      // Jika akses berkas SK disetujui, update status unit agar bisa didownload mitra
      if (log.actionType === 'DOC_AUTH_SK' && approved) {
        const tasks: VehicleRecoveryTask[] = JSON.parse(localStorage.getItem('kawitan_tasks') || '[]');
        const updatedTasks = tasks.map(tk => {
          if (`${tk.platePrefix} ${tk.plateNumber} ${tk.plateSuffix}` === log.vehiclePlate) {
             return { ...tk, approvedForFreelances: [...(tk.approvedForFreelances || []), "all"] };
          }
          return tk;
        });
        localStorage.setItem('kawitan_tasks', JSON.stringify(updatedTasks));
      }
      
      alert(approved ? "Berhasil Disetujui." : "Permintaan Ditolak.");
      loadData();
    }, (err) => {
      // Jika GPS gagal, tetap izinkan proses otoritas agar operasional tidak terhenti
      const saved = localStorage.getItem('kawitan_freelance_logs');
      if (!saved) return;
      const allLogs: FreelanceActivityLog[] = JSON.parse(saved);
      const updatedLogs = allLogs.map(l => l.id === log.id ? { ...l, status: approved ? 'APPROVED' : 'REJECTED' as any, approvalTime: new Date().toISOString() } : l);
      localStorage.setItem('kawitan_freelance_logs', JSON.stringify(updatedLogs));
      alert(approved ? "Disetujui (Gagal mencatat GPS Staf)." : "Permintaan Ditolak.");
      loadData();
    });
  };

  return (
    <div className="space-y-10 pb-24 animate-in fade-in duration-500">
      <div className="bg-slate-900 p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden border-4 border-slate-800">
        <div className="relative z-10">
          <div className="flex items-center space-x-4 mb-6">
             <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10"><UserCheck size={26} className="text-emerald-400" /></div>
             <span className="text-xs font-black uppercase tracking-[0.25em] text-slate-400">Pusat Otoritas Anggota</span>
          </div>
          <h1 className="text-4xl font-black tracking-tight mb-4">Verifikasi Mitra.</h1>
          <p className="text-slate-400 font-bold text-lg max-w-2xl leading-relaxed">
            Tinjau dan berikan izin akses portal atau berkas digital kepada mitra freelance referal Anda.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap p-2 bg-white rounded-[2rem] shadow-xl border border-slate-100 max-w-3xl">
         <button 
           onClick={() => setActiveTab('FREELANCE')} 
           className={`flex-1 py-4 px-6 rounded-[1.5rem] text-[10px] font-black uppercase transition-all flex items-center justify-center space-x-2 ${activeTab === 'FREELANCE' ? 'bg-red-700 text-white shadow-lg' : 'text-slate-400'}`}
         >
            <Handshake size={14}/> <span>Permintaan Mitra ({logs.length})</span>
         </button>
         
         {isHead && (
           <>
             <button onClick={() => setActiveTab('SK_CHANGES')} className={`flex-1 py-4 px-6 rounded-[1.5rem] text-[10px] font-black uppercase transition-all flex items-center justify-center space-x-2 ${activeTab === 'SK_CHANGES' ? 'bg-red-700 text-white shadow-lg' : 'text-slate-400'}`}><AlertTriangle size={14}/> <span>Data SK ({taskRequests.length})</span></button>
             <button onClick={() => setActiveTab('USER_CHANGES')} className={`flex-1 py-4 px-6 rounded-[1.5rem] text-[10px] font-black uppercase transition-all flex items-center justify-center space-x-2 ${activeTab === 'USER_CHANGES' ? 'bg-red-700 text-white shadow-lg' : 'text-slate-400'}`}><Users size={14}/> <span>Personel ({userRequests.length})</span></button>
           </>
         )}
      </div>

      <div className="space-y-6">
        {activeTab === 'FREELANCE' && (
          <div className="grid grid-cols-1 gap-6">
            {logs.length === 0 ? (
              <div className="bg-white p-24 rounded-[4rem] border-4 border-dashed border-slate-100 text-center"><ShieldCheck size={64} className="text-slate-100 mx-auto mb-6" /><p className="text-slate-400 font-bold italic text-lg">Belum ada permintaan masuk.</p></div>
            ) : (
              logs.map(log => (
                <div key={log.id} className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-10">
                   <div className="flex items-center space-x-8 flex-1">
                      <div className={`p-8 rounded-[2.5rem] shrink-0 border-4 ${log.actionType === 'LOGIN_AUTH' ? 'bg-indigo-50 text-indigo-700 border-indigo-100' : 'bg-rose-50 text-red-700 border-red-100'}`}>
                         {log.actionType === 'LOGIN_AUTH' ? <UserIcon size={32} /> : <FileText size={32} />}
                      </div>
                      <div>
                         <span className={`px-4 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest ${log.actionType === 'LOGIN_AUTH' ? 'bg-indigo-600 text-white' : 'bg-amber-600 text-white'}`}>{log.actionType === 'LOGIN_AUTH' ? 'IZIN AKSES PORTAL' : 'IZIN AKSES BERKAS'}</span>
                         <h3 className="text-3xl font-black text-slate-900 tracking-tighter mt-2">{log.freelanceName}</h3>
                         {log.vehiclePlate && <p className="text-sm font-bold text-red-700 uppercase mt-1">Unit: {log.vehiclePlate}</p>}
                         <p className="text-[10px] font-bold text-slate-400 mt-2">Permintaan dari lokasi mitra.</p>
                      </div>
                   </div>
                   <div className="flex items-center space-x-4 shrink-0 w-full lg:w-auto">
                      <button onClick={() => handleApproveFreelance(log, false)} className="flex-1 lg:flex-none px-8 py-5 bg-slate-50 text-slate-400 rounded-3xl font-black text-[11px] uppercase tracking-widest border border-slate-100 hover:bg-red-50 hover:text-red-700 transition-all">Tolak</button>
                      <button onClick={() => handleApproveFreelance(log, true)} className="flex-1 lg:flex-none px-16 py-5 bg-emerald-600 text-white rounded-3xl font-black text-[11px] uppercase tracking-widest shadow-2xl shadow-emerald-100 hover:bg-emerald-700 active:scale-95 transition-all">Setujui</button>
                   </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FreelanceAuthManagement;
