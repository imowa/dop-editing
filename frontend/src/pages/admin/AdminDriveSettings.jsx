import { useState, useEffect } from 'react';
import { getDriveStatus, startDriveOAuth, disconnectDrive, setDriveFolder } from '../../api/drive';
import { useNavigate } from 'react-router-dom';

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
        await disconnectDrive();
        load();
    };

    const handleSetFolder = async () => {
        if (!folderName.trim()) return;
        setSaving(true);
        try {
            await setDriveFolder(folderName.trim());
            setMessage('Folder created and saved.');
            load();
        } catch (e) {
            setMessage('Error: ' + e.response?.data?.error);
        } finally {
            setSaving(false);
        }
    };

    if (!status) return <p className="p-6 text-white">Loading...</p>;

    return (
        <div className="min-h-screen bg-[#09090f] page-enter">
            {/* Top bar */}
            <div className="h-14 glass-strong border-b border-white/[0.06] flex items-center justify-between px-6 shrink-0 sticky top-0 z-20">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/admin')} className="text-gray-500 hover:text-white text-sm transition-colors hover:-translate-x-0.5 transform duration-150">
                        ← Back
                    </button>
                    <span className="text-gray-600">/</span>
                    <span className="text-white font-semibold text-sm">Google Drive</span>
                </div>
            </div>

            <div className="max-w-xl mx-auto p-6 space-y-6 text-white mt-8">
                <h1 className="text-2xl font-bold mb-6">Google Drive Settings</h1>

                <div className="rounded-xl border border-white/10 glass p-6 space-y-4 shadow-card">
                    <p className="font-semibold text-lg border-b border-white/10 pb-2">Connection Status</p>
                    {status.connected ? (
                        <>
                            <p className="text-emerald-400">Connected as <strong>{status.connected_email}</strong></p>
                            <p className="text-sm text-gray-400">Since {status.connected_at}</p>
                            <button onClick={handleDisconnect}
                                className="mt-4 px-5 py-2.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400 rounded-xl text-sm transition-colors active:scale-95">
                                Disconnect
                            </button>
                        </>
                    ) : (
                        <>
                            <p className="text-gray-400">Not connected</p>
                            <button onClick={startDriveOAuth}
                                className="mt-4 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm shadow-glow-sm hover:shadow-glow transition-all active:scale-95">
                                Connect Google Drive
                            </button>
                        </>
                    )}
                </div>

                {status.connected && (
                    <div className="rounded-xl border border-white/10 glass p-6 space-y-4 shadow-card">
                        <p className="font-semibold text-lg border-b border-white/10 pb-2">Target Drive Folder</p>
                        {status.drive_folder_name
                            ? <p className="text-sm text-gray-300">Current: <strong className="text-white">{status.drive_folder_name}</strong></p>
                            : <p className="text-sm text-gray-500">No folder set yet.</p>
                        }
                        <div className="flex gap-3 mt-4">
                            <input
                                className="bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-violet-500/60 focus:bg-violet-500/5 focus:ring-2 focus:ring-violet-500/20 transition-all duration-200 flex-1"
                                placeholder="New folder name on Drive"
                                value={folderName}
                                onChange={e => setFolderName(e.target.value)}
                            />
                            <button onClick={handleSetFolder} disabled={saving}
                                className="px-5 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-sm shadow-glow-sm hover:shadow-glow transition-all active:scale-95 disabled:opacity-50">
                                {saving ? 'Saving...' : 'Create & Set'}
                            </button>
                        </div>
                        {message && <p className="text-sm text-emerald-400 mt-2">{message}</p>}
                    </div>
                )}
            </div>
        </div>
    );
}
