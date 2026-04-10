import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list, create, remove } from '../../api/templates';
import useAdminAuth from '../../hooks/useAdminAuth';
import Spinner from '../../components/common/Spinner';
import { Plus, Settings, Trash2, X, Upload, Layout, Image as ImageIcon } from 'lucide-react';

const AdminTemplates = () => {
    useAdminAuth();
    const navigate = useNavigate();
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState('');
    const [file, setFile] = useState(null);
    const [bgColor, setBgColor] = useState('#ffffff');
    const [error, setError] = useState('');

    useEffect(() => { fetchTemplates(); }, []);

    const fetchTemplates = async () => {
        try {
            const data = await list();
            setTemplates(data);
        } catch { setError('Failed to load templates.'); }
        finally { setLoading(false); }
    };

    const handleCreate = async () => {
        if (!name.trim()) {
            setError('Template name is required.');
            return;
        }
        if (!file) {
            setError('Please select a PNG file.');
            return;
        }

        setUploading(true);
        setError('');
        try {
            const fd = new FormData();
            fd.append('name', name.trim());
            fd.append('bg_color', bgColor);
            fd.append('file', file);

            await create(fd);
            setShowForm(false);
            setName('');
            setFile(null);
            setBgColor('#ffffff');
            fetchTemplates();
        } catch (err) {
            console.error('Create error:', err);
            setError('Upload failed. Please try again.');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this template? Existing customer sessions are not affected.')) return;
        await remove(id);
        fetchTemplates();
    };

    return (
        <div className="min-h-screen bg-surface-base flex flex-col relative overflow-hidden page-enter">
            {/* Ambient Background */}
            <div className="absolute top-0 right-0 w-[40%] h-[40%] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none" />
            
            {/* Top Bar Dock */}
            <div className="w-full flex justify-center pt-6 px-4 md:px-8 shrink-0 relative z-40">
                <div className="glass-strong rounded-full px-6 py-3 flex items-center justify-between w-full max-w-7xl shadow-card backdrop-blur-3xl border border-white/10">
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={() => navigate('/admin')} 
                            className="text-text-muted hover:text-white text-sm font-medium transition-colors hover:-translate-x-1 duration-200"
                        >
                            &larr; Dashboard
                        </button>
                        <span className="text-white/20">/</span>
                        <span className="text-white font-bold text-sm tracking-wide uppercase">Templates</span>
                    </div>
                    <button onClick={() => setShowForm(!showForm)}
                        className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-5 py-2 rounded-full shadow-glow-sm hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all duration-300 ease-spring flex items-center gap-2 active:scale-95">
                        {showForm ? <><X size={16} /> Cancel</> : <><Plus size={16} /> New Template</>}
                    </button>
                </div>
            </div>

            <div className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-8 relative z-10 flex flex-col gap-6">
                
                {/* Error Tag */}
                {error && (
                    <div className="animate-fade-in-up bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium px-4 py-3 rounded-2xl flex items-center gap-3 shadow-[0_0_15px_rgba(239,68,68,0.1)]">
                        <X size={16} className="shrink-0" /> {error}
                    </div>
                )}

                {/* Form Module */}
                <div className={`overflow-hidden transition-all duration-500 ease-spring ${showForm ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
                    <div className="glass-ultra rounded-[2rem] p-8 border border-white/10 shadow-card">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center border border-blue-500/30">
                                <Plus size={16} className="text-blue-400" />
                            </div>
                            <h3 className="text-xl font-bold text-white tracking-tight">Create New Template</h3>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <div className="flex flex-col gap-2">
                                <label className="text-xs font-bold text-text-muted tracking-widest uppercase ml-1">Template Name</label>
                                <input value={name} onChange={e => setName(e.target.value)}
                                    placeholder="e.g. Wedding Frame"
                                    className="w-full bg-surface-elevated/50 border border-white/10 text-white rounded-2xl px-5 py-3 outline-none focus:border-blue-500/50 focus:bg-blue-500/5 focus:ring-4 focus:ring-blue-500/10 transition-all duration-300" />
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-xs font-bold text-text-muted tracking-widest uppercase ml-1">PNG Overlay File</label>
                                <input
                                    type="file"
                                    accept="image/png,image/PNG"
                                    className="hidden"
                                    id="template-file-input"
                                    onChange={(e) => {
                                        const selected = e.target.files?.[0];
                                        if (selected) { setFile(selected); }
                                    }}
                                />
                                <label
                                    htmlFor="template-file-input"
                                    className="w-full bg-surface-elevated/50 border border-white/10 hover:border-blue-500/50 hover:bg-blue-500/5 text-text-muted hover:text-white rounded-2xl px-5 py-3 cursor-pointer transition-all duration-300 flex items-center gap-3 truncate"
                                >
                                    <Upload size={16} className="shrink-0" />
                                    <span className="truncate font-medium">{file ? file.name : 'Choose PNG file'}</span>
                                </label>
                            </div>
                            <div className="flex flex-col gap-2">
                                <label className="text-xs font-bold text-text-muted tracking-widest uppercase ml-1">Background Color</label>
                                <div className="flex items-center gap-4 bg-surface-elevated/50 border border-white/10 rounded-2xl p-2 pr-5">
                                    <div className="w-10 h-10 rounded-xl overflow-hidden shadow-inner border border-white/5 cursor-pointer hover:scale-105 transition-transform shrink-0">
                                        <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)}
                                            className="w-[150%] h-[150%] -ml-[25%] -mt-[25%] cursor-pointer" />
                                    </div>
                                    <span className="text-white font-mono tracking-wider font-medium">{bgColor.toUpperCase()}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end pr-2">
                            <button onClick={handleCreate} disabled={uploading}
                                className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-8 py-3 rounded-full shadow-glow-sm hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all duration-300 ease-spring active:scale-95 disabled:opacity-50 flex items-center gap-2">
                                {uploading ? <Spinner size="sm" /> : <Plus size={16} />}
                                {uploading ? 'Processing File...' : 'Create Template'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Templates Grid Area */}
                {loading ? (
                    <div className="flex items-center justify-center p-20 glass-ultra rounded-[2rem]">
                        <Spinner size="lg" />
                    </div>
                ) : templates.length === 0 ? (
                    <div className="glass-ultra rounded-[2rem] p-16 border border-white/10 text-center animate-fade-in-up">
                        <div className="w-20 h-20 bg-surface-elevated rounded-3xl flex items-center justify-center mx-auto mb-6 border border-white/5 shadow-inner">
                            <Layout size={32} className="text-text-muted opacity-50" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">No Templates Configured</h2>
                        <p className="text-text-muted max-w-sm mx-auto">Click "New Template" in the top bar to upload your first PNG overlay.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-fade-in-up">
                        {templates.map((t, idx) => (
                            <div key={t.id} 
                                className="glass-ultra rounded-3xl border border-white/10 overflow-hidden hover:border-blue-500/40 transition-all duration-500 ease-spring group hover:shadow-[0_15px_30px_-10px_rgba(59,130,246,0.2)] hover:-translate-y-1 flex flex-col"
                                style={{ animationDelay: `${idx * 0.05}s` }}>
                                
                                {/* Preview Window */}
                                <div className="aspect-[3/4] relative overflow-hidden flex items-center justify-center border-b border-white/5"
                                    style={{ background: t.bg_color || '#09090f' }}>
                                    
                                    {/* Checkerboard pattern for pure transparency visibility if bg matches */}
                                    <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                                         style={{ backgroundImage: 'linear-gradient(45deg, #fff 25%, transparent 25%), linear-gradient(-45deg, #fff 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #fff 75%), linear-gradient(-45deg, transparent 75%, #fff 75%)', backgroundSize: '20px 20px', backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px' }} />
                                    
                                    {t.filename ? (
                                        <img src={`/uploads/templates/${t.filename}`} alt={t.name}
                                            className="w-full h-full object-contain transform group-hover:scale-105 transition-transform duration-700 ease-spring" />
                                    ) : (
                                        <div className="flex flex-col items-center justify-center gap-2 text-text-muted">
                                            <ImageIcon size={24} className="opacity-50" />
                                            <span className="text-xs font-medium uppercase tracking-widest">No Graphic</span>
                                        </div>
                                    )}
                                    
                                    {/* Glass Version Badge */}
                                    <div className="absolute top-4 right-4 bg-black/40 backdrop-blur-md text-blue-400 font-bold tracking-wider text-[10px] px-3 py-1 rounded-full border border-white/10 shadow-lg">
                                        V {t.version_number || 1}
                                    </div>
                                </div>

                                {/* Card Details */}
                                <div className="p-5 flex flex-col flex-1 bg-gradient-to-b from-transparent to-surface-base/80">
                                    <div className="mb-4">
                                        <h4 className="text-white font-bold text-lg truncate mb-1 group-hover:text-blue-400 transition-colors">{t.name}</h4>
                                        <p className="text-text-muted text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                                            <span className={`w-2 h-2 rounded-full ${t.slot_count > 0 ? 'bg-emerald-400' : 'bg-red-400'}`} />
                                            {t.slot_count || 0} placement slot{t.slot_count !== 1 ? 's' : ''}
                                        </p>
                                    </div>

                                    {/* Action row */}
                                    <div className="flex gap-2 mt-auto">
                                        <button onClick={() => navigate(`/admin/templates/${t.id}/versions`)}
                                            className="flex-1 flex items-center justify-center gap-2 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/20 hover:border-blue-500/40 text-blue-400 font-bold text-sm py-2.5 rounded-xl transition-all duration-300 active:scale-95">
                                            <Settings size={14} /> Configure
                                        </button>
                                        <button onClick={() => handleDelete(t.id)}
                                            className="w-auto px-4 flex items-center justify-center bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 text-red-500 hover:text-red-400 rounded-xl transition-all active:scale-95 group/del">
                                            <Trash2 size={16} className="group-hover/del:scale-110 transition-transform" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
export default AdminTemplates;
