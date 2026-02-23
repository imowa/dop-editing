import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { listVersions, addVersion, setCurrentVersion, archiveVersion } from '../../api/templates';
import useAdminAuth from '../../hooks/useAdminAuth';
import Spinner from '../../components/common/Spinner';
import { Upload, Check, Archive, AlertTriangle, Pencil, X } from 'lucide-react';

const AdminTemplateVersions = () => {
    useAdminAuth();
    const { id } = useParams();
    const navigate = useNavigate();
    const [versions, setVersions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => { fetchVersions(); }, [id]);

    const fetchVersions = async () => {
        try {
            const data = await listVersions(id);
            setVersions(data);
        } catch { setError('Failed to load versions.'); }
        finally { setLoading(false); }
    };

    const handleAddVersion = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setUploading(true);
        try {
            const fd = new FormData();
            fd.append('file', file);
            await addVersion(id, fd);
            setSuccess('New version uploaded! Define its slots then set it as current.');
            fetchVersions();
            setTimeout(() => setSuccess(''), 4000);
        } catch { setError('Upload failed.'); }
        finally { setUploading(false); }
    };

    const handleSetCurrent = async (versionId) => {
        try {
            await setCurrentVersion(id, versionId);
            setSuccess('Version set as current — customers will now see this version.');
            fetchVersions();
            setTimeout(() => setSuccess(''), 3000);
        } catch { setError('Failed to set current version.'); }
    };

    const handleArchive = async (versionId) => {
        if (!confirm('Archive this version? Customers using it in active sessions are unaffected.')) return;
        try {
            await archiveVersion(id, versionId);
            fetchVersions();
        } catch { setError('Failed to archive.'); }
    };

    return (
        <div className="min-h-screen bg-[#09090f] page-enter">
            <div className="h-14 glass-strong border-b border-white/[0.06] flex items-center justify-between px-6 sticky top-0 z-20">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/admin/templates')}
                        className="text-gray-500 hover:text-white text-sm transition-colors hover:-translate-x-0.5 transform duration-150">← Templates</button>
                    <span className="text-gray-600">/</span>
                    <span className="text-white font-semibold text-sm">Manage Versions</span>
                </div>
                <label className={`bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-glow-sm hover:shadow-glow cursor-pointer transition-all duration-200 flex items-center gap-2 active:scale-95 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                    {uploading ? <Spinner size="sm" /> : <Upload size={14} />}
                    <span className="hidden sm:inline">{uploading ? 'Uploading...' : 'Upload New Version'}</span>
                    <input type="file" accept="image/png" onChange={handleAddVersion} className="hidden" />
                </label>
            </div>

            <div className="p-6 max-w-4xl mx-auto">
                {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl mb-4 flex items-center gap-2">
                        <X size={16} /> {error}
                    </div>
                )}
                {success && (
                    <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm px-4 py-3 rounded-xl mb-4 flex items-center gap-2">
                        <Check size={16} /> {success}
                    </div>
                )}

                {/* Version list */}
                {loading ? (
                    <div className="flex items-center justify-center h-48"><Spinner size="lg" /></div>
                ) : (
                    <div className="flex flex-col gap-5">
                        {versions.map(v => (
                            <div key={v.id}
                                className={`glass rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5 border transition-all duration-300 shadow-card ${v.is_current ? 'border-violet-500/40 bg-violet-500/5 shadow-glow-sm' : 'border-white/[0.06]'}`}>

                                {/* Thumbnail */}
                                <div className={`w-24 h-32 rounded-xl overflow-hidden shrink-0 border ${v.is_current ? 'border-violet-500/30' : 'border-white/10'} bg-black/40`}>
                                    <img src={`/uploads/templates/${v.filename}`} alt=""
                                        className="w-full h-full object-contain" />
                                </div>

                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className="text-white font-semibold text-lg truncate">Version {v.version_number}</span>
                                        {v.is_current && (
                                            <span className="bg-violet-600 text-white text-[10px] uppercase font-bold px-2.5 py-1 rounded-full shadow-glow-sm">
                                                Current Priority
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-gray-400 text-sm mb-1.5 flex items-center gap-1.5">
                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-violet-400 opacity-60"></span>
                                        {v.slot_count || 0} slot{v.slot_count !== 1 ? 's' : ''} defined
                                    </p>
                                    <p className="text-gray-500 text-xs flex items-center gap-1.5">
                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-gray-500 opacity-40"></span>
                                        Uploaded: {new Date(v.created_at).toLocaleDateString()}
                                    </p>
                                    {v.slot_count === 0 && (
                                        <p className="text-amber-500 text-xs mt-3 flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg inline-flex">
                                            <AlertTriangle size={12} /> No slots defined — define slots before setting as current
                                        </p>
                                    )}
                                </div>

                                {/* Actions */}
                                <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto mt-4 sm:mt-0">
                                    <button
                                        onClick={() => navigate(`/admin/templates/${id}/versions/${v.id}/slots`)}
                                        className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-white/5 border border-white/10 hover:border-violet-500/40 hover:bg-white/10 text-gray-300 hover:text-white text-sm font-medium px-4 py-2 rounded-xl transition-all duration-200">
                                        <Pencil size={14} /> Define Slots
                                    </button>
                                    {!v.is_current && (
                                        <button onClick={() => handleSetCurrent(v.id)}
                                            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 bg-violet-600/20 border border-violet-500/30 hover:border-violet-500/60 hover:bg-violet-600/40 text-violet-400 text-sm font-medium px-4 py-2 rounded-xl transition-all duration-200">
                                            <Check size={14} /> Set Current
                                        </button>
                                    )}
                                    {!v.is_current && (
                                        <button onClick={() => handleArchive(v.id)}
                                            className="flex-none flex items-center justify-center gap-1.5 bg-red-500/10 border border-red-500/20 hover:border-red-500/40 hover:bg-red-500/20 text-red-400 text-sm font-medium px-2.5 sm:px-4 py-2 rounded-xl transition-all duration-200" title="Archive">
                                            <Archive size={14} />
                                            <span className="hidden sm:inline">Archive</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
export default AdminTemplateVersions;
