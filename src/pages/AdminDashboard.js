import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../utils/api';
import { toast } from '../components/Toast';
import { useEncryption } from '../hooks/useEncryption';
import {
  ShieldAlert,
  LogOut,
  Search,
  Trash2,
  XCircle,
  Download,
  Activity,
  Database,
  Clock,
  Eye,
  LayoutDashboard,
  RefreshCw,
  Terminal,
  Lock
} from 'lucide-react';
// const { publicKey, peerPublicKey, setPeerPublicKey, encryptMessage, decryptMessage } = useEncryption();s

export default function AdminDashboard({ tab }) {
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const { id: selectedRoomId } = useParams();

  const [rooms, setRooms] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedRoom, setSelectedRoom] = useState(null);

  useEffect(() => {
    if (!isAdmin) {
      toast('Unauthorized access. Redirecting...', 'error');
      navigate('/admin/login');
    }
  }, [isAdmin]);


  const loadData = async () => {
    try {
      const allRooms = await api.get('/api/rooms');
      setRooms(allRooms);
      if (selectedRoomId) {
        const found = allRooms.find(r => r.id === selectedRoomId);
        setSelectedRoom(found || null);
      }
    } catch (err) {
      toast(err.message || 'Could not load rooms from the server.', 'error');
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadData();
    }
  }, [isAdmin, selectedRoomId]);

  const handleForceClose = async (roomId) => {
    if (window.confirm('Are you sure you want to force-close this room?')) {
      try {
        await api.post(`/api/rooms/${roomId}/close`);
        toast('Room closed successfully.', 'info');
        loadData();
      } catch (err) {
        toast(err.message || 'Could not close room.', 'error');
      }
    }
  };

  const handleDeleteRoom = async (roomId) => {
    if (window.confirm('Permanently delete this room log from standard auditing?')) {
      try {
        await api.del(`/api/rooms/${roomId}`);
        toast('Room deleted.', 'success');
        if (selectedRoomId === roomId) {
          navigate('/admin');
        } else {
          loadData();
        }
      } catch (err) {
        toast(err.message || 'Could not delete room.', 'error');
      }
    }
  };

  const handleExport = (roomToExport) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(roomToExport, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `audit_log_${roomToExport.id}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    toast('Audit log exported successfully.', 'success');
  };
const decodeCiphertext = (ciphertext) => {
  if (!ciphertext) return '';

  if (!ciphertext.startsWith('AES-GCM::')) {
    return ciphertext;
  }

  try {
    const parts = ciphertext.split('::');
    const base64 = parts[1];
    return decodeURIComponent(atob(base64));
  } catch (err) {
    return '[Unable to decode message]';
  }
};
  if (!isAdmin) return null;

  // Calculations for stats
  const activeRoomsCount = rooms.filter(r => r.status === 'active' && r.expiresAt > new Date().getTime()).length;
  const expiredRoomsCount = rooms.filter(r => r.status === 'expired' || r.expiresAt <= new Date().getTime()).length;
  const totalMessagesCount = rooms.reduce((acc, r) => acc + (r.messages?.length || 0), 0);

  const filteredRooms = rooms.filter(room => {
    const matchesSearch = room.code.toLowerCase().includes(searchTerm.toLowerCase()) || room.id.includes(searchTerm);
    if (filterStatus === 'all') return matchesSearch;
    if (filterStatus === 'active') return matchesSearch && room.status === 'active' && room.expiresAt > new Date().getTime();
    if (filterStatus === 'expired') return matchesSearch && (room.status === 'expired' || room.expiresAt <= new Date().getTime());
    return matchesSearch;
  });

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-950 text-slate-100">
      {/* Admin Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-slate-900 border-b md:border-b-0 md:border-r border-slate-800/80 p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5 mb-8">
            <ShieldAlert className="w-6 h-6 text-cyan-400" />
            <div>
              <h1 className="text-sm font-bold tracking-wider font-mono text-slate-100">AUDIT CONSOLE</h1>
              <p className="text-[9px] text-slate-500 font-mono">SECURE MODERATOR V1.0</p>
            </div>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => navigate('/admin')}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-mono font-medium transition-all ${
                !selectedRoomId ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'text-slate-400 hover:text-slate-200' 
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              OVERVIEW & ROOMS
            </button>
            <button
              onClick={loadData}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-mono font-medium text-slate-400 hover:text-slate-200 transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              REFRESH CONSOLE
            </button>
          </nav>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-800/60">
          <button
            onClick={() => {
              logout();
              navigate('/');
              toast('Session ended safely.', 'info');
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-mono font-medium text-rose-400 hover:bg-rose-950/20 transition-all"
          >
            <LogOut className="w-4 h-4" />
            SHUTDOWN SESSION
          </button>
        </div>
      </aside>

      {/* Main Dashboard Panel */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-100">Systems Overview</h2>
            <p className="text-xs text-slate-400">Monitor live ephemeral connections and audit cryptographic sessions.</p>
          </div>
          <div className="text-xs font-mono text-slate-500 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
            STATUS: <span className="text-emerald-400 animate-pulse">● ENCRYPTED LINK LIVE</span>
          </div>
        </header>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider font-mono">Active Rooms</span>
              <Activity className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-extrabold text-slate-100">{activeRoomsCount}</p>
          </div>
          
          <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider font-mono">Expired Rooms</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-extrabold text-slate-100">{expiredRoomsCount}</p>
          </div>

          <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider font-mono">Total Rooms</span>
              <Database className="w-4 h-4 text-cyan-400" />
            </div>
            <p className="text-2xl font-extrabold text-slate-100">{rooms.length}</p>
          </div>

          <div className="bg-slate-900/60 p-5 rounded-2xl border border-slate-800/80">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider font-mono">Total Blobs</span>
              <Lock className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-2xl font-extrabold text-slate-100">{totalMessagesCount}</p>
          </div>
        </div>

        {/* Dual Column Layout: Room Table & Live Audit Viewer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Rooms Table Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800/80">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search Room ID/Code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 focus:border-cyan-500/50 rounded-xl text-xs focus:outline-none text-slate-200 font-mono"
                />
              </div>

              <div className="flex gap-2 w-full sm:w-auto">
                <button
                  onClick={() => setFilterStatus('all')}
                  className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                    filterStatus === 'all' ? 'bg-slate-800 text-slate-100 border border-slate-700' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ALL
                </button>
                <button
                  onClick={() => setFilterStatus('active')}
                  className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                    filterStatus === 'active' ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/20' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  ACTIVE
                </button>
                <button
                  onClick={() => setFilterStatus('expired')}
                  className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                    filterStatus === 'expired' ? 'bg-amber-950 text-amber-400 border border-amber-500/20' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  EXPIRED
                </button>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[10px] uppercase font-mono tracking-wider text-slate-400 bg-slate-950/40">
                      <th className="p-4">Room ID / Code</th>
                      <th className="p-4">Peers</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Expires</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50 text-xs font-mono">
                    {filteredRooms.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">No cryptographic sessions found.</td>
                      </tr>
                    ) : (
                      filteredRooms.map(room => {
                        const isExpired = room.status === 'expired' || room.expiresAt <= new Date().getTime();
                        const isClosed = !isExpired && room.status === 'closed';
                        return (
                          <tr key={room.id} className="hover:bg-slate-900/30 transition-colors">
                            <td className="p-4">
                              <span className="font-bold text-slate-200 block">{room.code}</span>
                              <span className="text-[10px] text-slate-500">{room.id}</span>
                            </td>
                            <td className="p-4 text-slate-300">
                              {room.participants?.length || 0}/2
                            </td>
                            <td className="p-4">
                              {isExpired ? (
                                <span className="px-2 py-0.5 rounded text-[10px] bg-rose-950 text-rose-400 border border-rose-500/10">EXPIRED</span>
                              ) : isClosed ? (
                                <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 border border-slate-700/40">CLOSED</span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-500/10">ACTIVE</span>
                              )}
                            </td>
                            <td className="p-4 text-slate-400">
                              {new Date(room.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="p-4 text-right space-x-1">
                              <button
                                onClick={() => navigate(`/admin/room/${room.id}`)}
                                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg transition-colors inline-flex" 
                                title="Audit Conversation"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {!isExpired && (
                                <button
                                  onClick={() => handleForceClose(room.id)}
                                  className="p-1.5 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 rounded-lg transition-colors inline-flex"
                                  title="Force Terminate Room"
                                >
                                  <XCircle className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteRoom(room.id)}
                                className="p-1.5 hover:bg-slate-800 text-slate-500 hover:text-rose-400 rounded-lg transition-colors inline-flex"
                                title="Delete Record"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Conversation Audit / Payload Viewer Column */}
          <div className="lg:col-span-5">
            {selectedRoom ? (
              <div className="bg-slate-900/60 rounded-2xl border border-slate-800 p-5 space-y-6 flex flex-col h-full justify-between">
                <div>
                  <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                    <div>
                      <h3 className="text-xs font-bold tracking-wider font-mono text-slate-300">AUDIT: {selectedRoom.code}</h3>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">ID: {selectedRoom.id}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleExport(selectedRoom)}
                        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors inline-flex" 
                        title="Export JSON Log"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteRoom(selectedRoom.id)}
                        className="p-1.5 bg-rose-950/20 hover:bg-rose-950/40 text-rose-400 rounded-lg transition-colors inline-flex" 
                        title="Delete Log"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Raw encrypted payloads stream */}
                  <div className="space-y-4 max-h-[350px] overflow-y-auto py-4 pr-2 scrollbar-thin">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 text-[10px] text-slate-400 font-mono leading-relaxed space-y-1">
                      <div className="text-cyan-400 font-bold">SECURE ENVELOPE METADATA:</div>
                      <div>Created: {new Date(selectedRoom.createdAt).toLocaleString()}</div>
                      <div>Expires: {new Date(selectedRoom.expiresAt).toLocaleString()}</div>
                      <div>Participants: {selectedRoom.participants?.length || 0} session tunnel(s)</div>
                      <div>Status: <span className="uppercase text-emerald-400 font-bold">{selectedRoom.status}</span></div>
                    </div>

                    {selectedRoom.messages?.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-8 font-mono">No encrypted traffic packets captured.</p>
                    ) : (
                      selectedRoom.messages?.map((msg, index) => (
                        <div key={index} className="space-y-1.5 bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
                          <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono">
                            <span>SENDER: {msg.senderId.substring(0, 8)}...</span>
                            <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                          </div>
                          <div className="p-2 bg-slate-950 rounded border border-slate-900 text-[10px] font-mono text-emerald-400/90 break-all leading-tight">
                            {/* for encrypted veiw */}
                            {/* {msg.ciphertext} */} 
                            {/* for real messages */}
                            {decodeCiphertext(msg.ciphertext)}
                          </div>
                          <div className="text-[9px] text-slate-500 font-mono flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5 text-emerald-500" /> E2E Encrypted Payload (Unreadable by Admin)
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500 font-mono leading-relaxed flex items-start gap-2">
                  <Terminal className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                  <span>
                    Due to E2E AES-256-GCM architecture, keys exist strictly on user endpoints. This audit panel monitors active channel metadata, lifetime logs, and raw encrypted payloads for abuse monitoring.
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900/40 rounded-2xl border border-slate-800/80 p-8 text-center h-full flex flex-col items-center justify-center space-y-3">
                <Terminal className="w-10 h-10 text-slate-600" />
                <div>
                  <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest">No Session Selected</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                    Select a safe-room record from the systems table to inspect live packet logs and metadata.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}