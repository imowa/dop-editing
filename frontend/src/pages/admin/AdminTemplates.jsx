import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { list, create, remove } from '../../api/templates';
import useAdminAuth from '../../hooks/useAdminAuth';
import Spinner from '../../components/common/Spinner';
import { Plus, Settings, Trash2, X, Check, Upload } from 'lucide-react';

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
        console.log('handleCreate called');
        console.log('name:', name);
        console.log('file:', file);
        console.log('file type:', file?.type);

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

            console.log('FormData entries:');
            for (let [k, v] of fd.entries()) {
                console.log(' ', k, '=', v instanceof File ? `File(${v.name})` : v);
            }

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
        if (!confirm('Delete this template? Existing customer sessions are not affected.')) return;
        await remove(id);
        fetchTemplates();
    };

    return (
        <div className="min-h-screen bg-[#09090f] page-enter">
            {/* Top bar */}
            <div className="h-14 glass-strong border-b border-white/[0.06] flex items-center justify-between px-6 sticky top-0 z-20">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/admin')} className="text-gray-500 hover:text-white text-sm transition-colors hover:-translate-x-0.5 transform duration-150">← Dashboard</button>
                    <span className="text-gray-600">/</span>
                    <span className="text-white font-semibold text-sm">Templates</span>
                </div>
                <button onClick={() => setShowForm(!showForm)}
                    className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-glow-sm hover:shadow-glow transition-all duration-200 flex items-center gap-1.5 active:scale-95">
                    {showForm ? <><X size={14} /> Cancel</> : <><Plus size={14} /> New Template</>}
                </button>
            </div>

            <div className="p-6 max-w-6xl mx-auto">
                {error && (
                    <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-3 rounded-xl mb-4 flex items-center gap-2">
                        <X size={16} /> {error}
                    </div>
                )}

                {/* New template form */}
                {showForm && (
                    <div className="glass border border-white/[0.06] rounded-2xl p-5 mb-6 shadow-card overflow-hidden">
                        <h3 className="text-white font-semibold mb-4 text-sm">Create New Template</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-medium text-gray-400 tracking-wide uppercase">Template Name *</label>
                                <input value={name} onChange={e => setName(e.target.value)}
                                    placeholder="e.g. Wedding Frame"
                                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-violet-500/60 focus:bg-violet-500/5 focus:ring-2 focus:ring-violet-500/20 transition-all duration-200" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-medium text-gray-400 tracking-wide uppercase">PNG Overlay File *</label>
                                <input
                                    type="file"
                                    accept="image/png,image/PNG"
                                    className="hidden"
                                    id="template-file-input"
                                    onChange={(e) => {
                                        const selected = e.target.files?.[0];
                                        if (selected) {
                                            setFile(selected);
                                            console.log('File selected:', selected.name, selected.size);
                                        }
                                    }}
                                />
                                <label
                                    htmlFor="template-file-input"
                                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl cursor-pointer
                                               bg-white/5 border border-white/10 hover:border-violet-500/40
                                               text-gray-400 hover:text-white text-sm transition-all duration-200"
                                >
                                    <Upload size={14} />
                                    {file ? file.name : 'Choose PNG file'}
                                </label>
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-medium text-gray-400 tracking-wide uppercase">Background Color</label>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/10 p-0.5">
                                        <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)}
                                            className="w-full h-full rounded-lg cursor-pointer bg-transparent" />
                                    </div>
                                    <span className="text-gray-400 text-sm font-mono">{bgColor}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={handleCreate} disabled={uploading}
                                className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-glow-sm hover:shadow-glow transition-all duration-200 active:scale-95 disabled:opacity-50 flex items-center gap-2">
                                {uploading ? <Spinner size="sm" /> : <Plus size={14} />}
                                {uploading ? 'Uploading...' : 'Create Template'}
                            </button>
                            <button onClick={() => {
                                setShowForm(false);
                                setName('');
                                setFile(null);
                                setBgColor('#ffffff');
                                setError('');
                            }}
                                className="glass-strong border border-white/10 hover:border-white/20 hover:bg-white/5 text-gray-300 text-sm px-5 py-2.5 rounded-xl transition-all duration-200">
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                {/* Template grid */}
                {loading ? (
                    <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>
                ) : templates.length === 0 ? (
                    <div className="text-center text-gray-500 py-20 glass rounded-2xl border border-white/[0.06]">
                        <p className="text-lg text-white">No templates yet.</p>
                        <p className="text-sm mt-1">Click "+ New Template" to upload your first PNG overlay.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {templates.map(t => (
                            <div key={t.id} className="glass rounded-2xl border border-white/[0.06] overflow-hidden hover:border-violet-500/30 transition-all duration-300 group shadow-lg hover:shadow-glow-sm flex flex-col">
                                {/* Preview */}
                                <div className="aspect-[3/4] relative overflow-hidden"
                                    style={{ background: t.bg_color || '#0f0f1a' }}>
                                    {t.filename ? (
                                        <img src={`/uploads/templates/${t.filename}`} alt={t.name}
                                            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500" />
                                    ) : (
                                        <div className="flex items-center justify-center h-full text-gray-600 text-sm">No PNG</div>
                                    )}
                                    {/* Version badge */}
                                    <div className="absolute top-3 right-3 bg-black/60 backdrop-blur text-violet-400 text-[10px] sm:text-xs px-2 py-0.5 rounded-full border border-violet-500/30">
                                        v{t.version_number || 1}
                                    </div>
                                </div>

                                {/* Info */}
                                <div className="p-4 flex flex-col flex-1">
                                    <p className="text-white text-sm font-medium truncate mb-1">{t.name}</p>
                                    <p className="text-gray-500 text-xs mb-4">
                                        {t.slot_count || 0} slot{t.slot_count !== 1 ? 's' : ''} defined
                                    </p>

                                    {/* Action buttons row */}
                                    <div className="flex gap-1.5 mt-auto">
                                        <button onClick={() => navigate(`/admin/templates/${t.id}/versions`)}
                                            className="flex-1 flex items-center justify-center gap-1.5
                                                   bg-violet-600/20 hover:bg-violet-600/40
                                                   border border-violet-500/30 hover:border-violet-500/60
                                                   text-violet-400 text-xs font-medium py-2 rounded-xl
                                                   transition-all duration-200 active:scale-95">
                                            <Settings size={12} />
                                            Manage
                                        </button>
                                        <button onClick={() => handleDelete(t.id)}
                                            className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20
                                                   border border-red-500/20 hover:border-red-500/40
                                                   text-red-500 hover:text-red-400 transition-all active:scale-95">
                                            <Trash2 size={14} />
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
