import { useState, useEffect } from 'react';
import { getDriveStatus, startDriveOAuth, disconnectDrive, setDriveFolder } from '../../api/drive';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, HardDrive, Link2, Link2Off, Folder, Check, AlertCircle, Save } from 'lucide-react';
import Spinner from '../../components/common/Spinner';

export default function AdminDriveSettings() {
    const navigate = useNavigate();
    const [status, setStatus] = useState(null);
    const [folderName, setFolderName] = useState('');
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const load = async () => {
        try {
            const res = await getDriveStatus();
            setStatus(res.data);
        } catch (error) {
            console.error('Failed to load drive status', error);
        }
    };

    useEffect(() => { load(); }, []);

    const handleDisconnect = async () => {
        if (!window.confirm('Are you sure you want to disconnect Google Drive? Active sessions will fail to sync.')) return;
        await disconnectDrive();
        load();
    };

    const handleSetFolder = async () => {
        if (!folderName.trim()) return;
        setSaving(true);
        try {
            await setDriveFolder(folderName.trim());
            setMessage('Folder created and saved successfully.');
            load();
            setTimeout(() => setMessage(''), 4000);
        } catch (e) {
            setMessage('Error: ' + (e.response?.data?.error || 'Failed to set folder'));
        } finally {
            setSaving(false);
        }
    };

    if (!status) return (
        <div className="min-h-screen bg-surface-base flex items-center justify-center">
            <Spinner size="lg" />
        </div>
    );

    return (
        <div className="min-h-screen bg-surface-base flex flex-col relative overflow-hidden page-enter">
            {/* Ambient Background */}
            <div className="absolute top-0 right-0 w-[40%] h-[40%] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none" />
            
            {/* Top Bar Dock */}
            <div className="w-full flex justify-center pt-6 px-4 md:px-8 shrink-0 relative z-40">
                <div className="glass-strong rounded-full px-6 py-3 flex items-center justify-between w-full max-w-4xl shadow-card backdrop-blur-3xl border border-white/10">
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => navigate('/admin')} 
                            className="text-text-muted hover:text-white text-sm font-medium transition-colors hover:-translate-x-1 duration-200 flex items-center gap-2"
                        >
                            <ArrowLeft size={16} /> <span className="hidden sm:inline">Dashboard</span>
                        </button>
                        <span className="text-white/20">/</span>
                        <div className="flex items-center gap-2 text-white font-bold text-sm tracking-wide uppercase">
                            <HardDrive size={16} className="text-blue-400" />
                            <span>Storage Configuration</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-1 w-full max-w-4xl mx-auto px-4 md:px-8 py-8 relative z-10 flex flex-col gap-6">
                
                {/* Header Area */}
                <div className="mb-4">
                    <h1 className="text-3xl font-bold text-white tracking-tight mb-2">Google Drive Integrations</h1>
                    <p className="text-text-muted">Configure your cloud storage settings for syncing generated customer assets directly to Google Drive.</p>
                </div>

                {/* Connection Status Card */}
                <div className="glass-ultra rounded-[2rem] p-8 border border-white/10 shadow-card relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-5">
                        <HardDrive size={120} />
                    </div>
                    
                    <div className="relative z-10 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <div className={`w-3 h-3 rounded-full shadow-glow-sm ${status.connected ? 'bg-emerald-400 shadow-emerald-500/50' : 'bg-red-400 shadow-red-500/50'}`} />
                                <h3 className="text-xl font-bold text-white tracking-tight">Connection Status</h3>
                            </div>
                            
                            {status.connected ? (
                                <div className="space-y-1 mt-4">
                                    <p className="text-text-muted text-sm flex items-center gap-2">
                                        <Check size={14} className="text-emerald-400" />
                                        Authenticated as <strong className="text-white">{status.connected_email}</strong>
                                    </p>
                                    <p className="text-gray-500 text-xs mt-1">
                                        Active since {new Date(status.connected_at).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-1 mt-4">
                                    <p className="text-text-muted text-sm flex items-center gap-2">
                                        <AlertCircle size={14} className="text-red-400" />
                                        <span>Authentication Required. Drive is not connected.</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="shrink-0 w-full sm:w-auto mt-4 sm:mt-0">
                            {status.connected ? (
                                <button onClick={handleDisconnect}
                                    className="w-full sm:w-auto px-6 py-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 text-red-400 font-bold rounded-xl text-sm transition-all duration-300 ease-spring active:scale-95 flex items-center justify-center gap-2">
                                    <Link2Off size={16} /> Disconnect Drive
                                </button>
                            ) : (
                                <button onClick={startDriveOAuth}
                                    className="w-full sm:w-auto px-8 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm shadow-glow-sm hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all duration-300 ease-spring active:scale-95 flex items-center justify-center gap-2">
                                    <Link2 size={16} /> Authenticate with Google
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Directory Targeting Card */}
                <div className={`glass-ultra rounded-[2rem] p-8 border border-white/10 shadow-card transition-all duration-500 ease-spring ${status.connected ? 'opacity-100 translate-y-0' : 'opacity-50 blur-sm pointer-events-none'}`}>
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-2xl bg-surface-elevated/50 flex items-center justify-center border border-white/10 shadow-inner">
                            <Folder size={18} className="text-blue-400" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white tracking-tight">Sync Directory</h3>
                            <p className="text-sm text-text-muted">Target folder for automatic asset drops.</p>
                        </div>
                    </div>

                    <div className="bg-surface-elevated/30 rounded-2xl p-5 border border-white/5 mb-6">
                        <p className="text-xs font-bold tracking-widest uppercase text-text-muted mb-2">Current Target Location</p>
                        {status.drive_folder_name ? (
                            <div className="flex items-center gap-3 text-lg font-bold text-white">
                                <span className="bg-blue-500/20 text-blue-400 px-3 py-1 rounded-xl text-sm border border-blue-500/20 flex items-center gap-2">
                                    <Folder size={14} /> My Drive
                                </span>
                                <span className="text-text-muted">/</span>
                                <span>{status.drive_folder_name}</span>
                            </div>
                        ) : (
                            <p className="text-amber-400 text-sm font-medium flex items-center gap-2">
                                <AlertCircle size={14} /> Directory unassigned. Sync will fail.
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 items-end">
                        <div className="flex-1 w-full flex flex-col gap-2">
                            <label className="text-xs font-bold text-text-muted tracking-widest uppercase ml-1">Create or Target New Folder</label>
                            <input
                                className="w-full bg-surface-elevated/50 border border-white/10 text-white rounded-2xl px-5 py-3 outline-none focus:border-blue-500/50 focus:bg-blue-500/5 focus:ring-4 focus:ring-blue-500/10 transition-all duration-300"
                                placeholder="e.g., PhotoBooth_Event_2026"
                                value={folderName}
                                onChange={e => setFolderName(e.target.value)}
                            />
                        </div>
                        <button onClick={handleSetFolder} disabled={saving}
                            className="w-full sm:w-auto px-8 py-3 h-[50px] bg-white text-black hover:bg-gray-200 font-bold rounded-2xl text-sm shadow-md transition-all duration-300 ease-spring active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 shrink-0">
                            {saving ? <Spinner size="sm" /> : <Save size={16} />}
                            {saving ? 'Applying...' : 'Apply Target'}
                        </button>
                    </div>

                    {/* Feedback Message */}
                    {message && (
                        <div className={`mt-4 animate-fade-in-up text-sm font-bold flex items-center gap-2 p-3 rounded-xl ${message.includes('Error') ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                            {message.includes('Error') ? <AlertCircle size={14} /> : <Check size={14} />}
                            {message}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
