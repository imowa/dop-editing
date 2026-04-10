import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { listVersions, addVersion, setCurrentVersion, archiveVersion } from '../../api/templates';
import useAdminAuth from '../../hooks/useAdminAuth';
import Spinner from '../../components/common/Spinner';
import { Upload, Check, Archive, AlertTriangle, Pencil, X, History, Layers } from 'lucide-react';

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
        if (!window.confirm('Archive this version? Customers using it in active sessions are unaffected.')) return;
        try {
            await archiveVersion(id, versionId);
            fetchVersions();
        } catch { setError('Failed to archive.'); }
    };

    return (
        <div className="min-h-screen bg-surface-base flex flex-col relative overflow-hidden page-enter">
            {/* Ambient Background */}
            <div className="absolute top-0 right-0 w-[40%] h-[40%] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none" />
            
            {/* Top Bar Dock */}
            <div className="w-full flex justify-center pt-6 px-4 md:px-8 shrink-0 relative z-40">
                <div className="glass-strong rounded-full px-6 py-3 flex items-center justify-between w-full max-w-5xl shadow-card backdrop-blur-3xl border border-white/10">
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => navigate('/admin/templates')} 
                            className="text-text-muted hover:text-white text-sm font-medium transition-colors hover:-translate-x-1 duration-200 flex items-center gap-2"
                        >
                            &larr; <span className="hidden sm:inline">Templates</span>
                        </button>
                        <span className="text-white/20">/</span>
                        <div className="flex items-center gap-2 text-white font-bold text-sm tracking-wide uppercase">
                            <History size={16} className="text-blue-400" />
                            <span>Manage Versions</span>
                        </div>
                    </div>
                    
                    <label className={`bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-5 py-2 rounded-full shadow-glow-sm hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] cursor-pointer transition-all duration-300 ease-spring flex items-center gap-2 active:scale-95 ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                        {uploading ? <Spinner size="sm" /> : <Upload size={16} />}
                        <span className="hidden sm:inline">{uploading ? 'Processing...' : 'Upload New Version'}</span>
                        <input type="file" accept="image/png" onChange={handleAddVersion} className="hidden" />
                    </label>
                </div>
            </div>

            <div className="flex-1 w-full max-w-5xl mx-auto px-4 md:px-8 py-8 relative z-10 flex flex-col gap-6">
                
                {/* Feedback Tags */}
                <div className="flex flex-col gap-3">
                    {error && (
                        <div className="animate-fade-in-up bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium px-4 py-3 rounded-2xl flex items-center gap-3 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
                            <X size={16} className="shrink-0" /> {error}
                        </div>
                    )}
                    {success && (
                        <div className="animate-fade-in-up bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm font-medium px-4 py-3 rounded-2xl flex items-center gap-3 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                            <Check size={16} className="shrink-0" /> {success}
                        </div>
                    )}
                </div>

                {/* Version List Area */}
                {loading ? (
                    <div className="flex items-center justify-center p-20 glass-ultra rounded-[2rem]">
                        <Spinner size="lg" />
                    </div>
                ) : versions.length === 0 ? (
                    <div className="glass-ultra rounded-[2rem] p-16 border border-white/10 text-center animate-fade-in-up">
                        <div className="w-20 h-20 bg-surface-elevated rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/5 shadow-inner">
                            <Layers size={32} className="text-text-muted opacity-50" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">No Versions Yet</h2>
                        <p className="text-text-muted max-w-sm mx-auto">Upload a new version to get started.</p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-6">
                        {versions.map((v, idx) => (
                            <div key={v.id}
                                className={`glass-ultra rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6 border transition-all duration-500 shadow-card animate-fade-in-up hover:shadow-[0_15px_30px_-10px_rgba(0,0,0,0.5)] ${v.is_current ? 'border-blue-500/40 bg-blue-500/5 shadow-[0_0_30px_rgba(59,130,246,0.1)] hover:border-blue-500/60' : 'border-white/10 hover:border-white/20'}`}
                                style={{ animationDelay: `${idx * 0.05}s` }}>

                                {/* Thumbnail */}
                                <div className={`w-32 h-40 rounded-2xl overflow-hidden shrink-0 border relative flex items-center justify-center ${v.is_current ? 'border-blue-500/40 bg-blue-500/10' : 'border-white/10 bg-surface-elevated/50'}`}>
                                    {/* Checkerboard Pattern */}
                                    <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                                         style={{ backgroundImage: 'linear-gradient(45deg, #fff 25%, transparent 25%), linear-gradient(-45deg, #fff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #fff 75%), linear-gradient(-45deg, transparent 75%, #fff 75%)', backgroundSize: '16px 16px', backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px' }} />
                                    <img src={`/uploads/templates/${v.filename}`} alt={`Version ${v.version_number}`}
                                        className="w-full h-full object-contain relative z-10 p-2" />
                                </div>

                                {/* Details */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-3 mb-3">
                                        <h3 className="text-white font-bold text-2xl truncate">Version {v.version_number}</h3>
                                        {v.is_current && (
                                            <span className="bg-blue-600/20 border border-blue-500/30 text-blue-400 text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-full shadow-glow-sm">
                                                Active Session Default
                                            </span>
                                        )}
                                    </div>
                                    
                                    <div className="flex flex-col gap-2 mb-4">
                                        <p className="text-text-muted text-sm font-medium flex items-center gap-2">
                                            <span className={`inline-block w-2 h-2 rounded-full ${v.slot_count > 0 ? 'bg-emerald-400' : 'bg-red-400'}`}></span>
                                            {v.slot_count || 0} image placement slot{v.slot_count !== 1 ? 's' : ''} configured
                                        </p>
                                        <p className="text-text-muted text-sm font-medium flex items-center gap-2">
                                            <span className="inline-block w-2 h-2 rounded-full bg-white/20"></span>
                                            Uploaded on {new Date(v.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                                        </p>
                                    </div>

                                    {v.slot_count === 0 && (
                                        <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold uppercase tracking-wide px-4 py-2.5 rounded-xl flex items-center gap-2 inline-flex">
                                            <AlertTriangle size={14} className="shrink-0" /> 
                                            <span>Action Required: Define slots</span>
                                        </div>
                                    )}
                                </div>

                                {/* Vertical Actions */}
                                <div className="flex sm:flex-col gap-3 shrink-0 w-full sm:w-auto mt-2 sm:mt-0">
                                    <button
                                        onClick={() => navigate(`/admin/templates/${id}/versions/${v.id}/slots`)}
                                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-surface-elevated hover:bg-surface-elevated/80 border border-white/10 hover:border-white/20 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-all duration-300 shadow-sm active:scale-95 group">
                                        <Pencil size={14} className="group-hover:scale-110 transition-transform" /> 
                                        Workspace
                                    </button>
                                    
                                    {!v.is_current && (
                                        <button onClick={() => handleSetCurrent(v.id)}
                                            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-blue-600/10 border border-blue-500/20 hover:border-blue-500/40 hover:bg-blue-600/20 text-blue-400 text-sm font-bold px-5 py-2.5 rounded-xl transition-all duration-300 active:scale-95">
                                            <Check size={14} /> Promote
                                        </button>
                                    )}
                                    
                                    {!v.is_current && (
                                        <button onClick={() => handleArchive(v.id)}
                                            className="flex-none flex items-center justify-center gap-2 bg-red-500/10 border border-red-500/20 hover:border-red-500/40 hover:bg-red-500/20 text-red-400 text-sm font-bold px-4 py-2.5 rounded-xl transition-all duration-300 active:scale-95 group/del" title="Archive">
                                            <Archive size={14} className="group-hover/del:scale-110 transition-transform" />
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
