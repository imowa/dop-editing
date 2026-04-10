import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSlots, saveSlots, listVersions } from '../../api/templates';
import useAdminAuth from '../../hooks/useAdminAuth';
import ShapeSlotDefiner from '../../components/admin/ShapeSlotDefiner';
import Spinner from '../../components/common/Spinner';
import { Save, Check, AlertCircle, ArrowLeft, Loader2, LayoutPanelLeft } from 'lucide-react';

const AdminTemplateEditor = () => {
    useAdminAuth();
    const { id, versionId } = useParams();
    const navigate = useNavigate();
    const [slots, setSlots] = useState([]);
    const [versionFilename, setVersionFilename] = useState('');
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Load existing slots for this version
        getSlots(versionId).then(data => {
            setSlots(data);
        }).catch(console.error).finally(() => setLoading(false));

        // Get filename from version info via API
        listVersions(id)
            .then(versions => {
                const v = versions.find(v => String(v.id) === String(versionId));
                if (v) setVersionFilename(v.filename);
            })
            .catch(console.error);
    }, [id, versionId]);

    const handleSave = async () => {
        setSaving(true);
        setMessage('');
        try {
            await saveSlots(versionId, slots);
            setMessage('success');
            setTimeout(() => setMessage(''), 3000);
        } catch {
            setMessage('error');
        } finally { setSaving(false); }
    };

    if (loading) return (
        <div className="min-h-screen bg-surface-base flex items-center justify-center">
            <Spinner size="lg" />
        </div>
    );

    // The page must fill the full screen height with NO scrolling on the outer shell
    return (
        <div className="h-screen bg-surface-base flex flex-col overflow-hidden relative">
            {/* Ambient Background */}
            <div className="absolute top-0 right-0 w-[40%] h-[40%] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none z-0" />
            
            {/* Minimal Command Dock inside Editor */}
            <div className="w-full flex justify-center pt-4 px-4 md:px-8 shrink-0 relative z-40">
                <div className="glass-strong rounded-full px-5 py-2.5 flex items-center justify-between w-full max-w-7xl shadow-card backdrop-blur-3xl border border-white/10">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate(`/admin/templates/${id}/versions`)}
                            className="text-text-muted hover:text-white text-sm font-medium transition-colors flex items-center gap-2 hover:-translate-x-1 duration-200">
                            <ArrowLeft size={16} /> <span className="hidden sm:inline">Versions</span>
                        </button>
                        <span className="text-white/20">/</span>
                        <div className="flex items-center gap-2 text-white font-bold text-sm tracking-wide uppercase">
                            <LayoutPanelLeft size={16} className="text-blue-400" />
                            <span>Slot Editor</span>
                        </div>
                        <div className="hidden sm:flex items-center ml-2 border-l border-white/10 pl-3">
                            <span className="text-xs font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                                {slots.length} SLOT{slots.length !== 1 ? 'S' : ''}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* Status Message */}
                        {message && (
                            <div className="hidden sm:flex animate-fade-in-up items-center">
                                {message === 'success' ? (
                                    <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-1.5 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                                        <Check size={12} /> Saved
                                    </span>
                                ) : (
                                    <span className="text-xs font-bold uppercase tracking-widest text-red-400 flex items-center gap-1.5 bg-red-500/10 px-3 py-1 rounded-full border border-red-500/20">
                                        <AlertCircle size={12} /> Error Details
                                    </span>
                                )}
                            </div>
                        )}
                        
                        {/* Save Button */}
                        <button onClick={handleSave} disabled={saving}
                            className="bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold px-6 py-2 rounded-full shadow-glow-sm hover:shadow-[0_0_20px_rgba(59,130,246,0.3)] transition-all duration-300 ease-spring active:scale-95 disabled:opacity-50 flex items-center gap-2">
                            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                            <span className="hidden sm:inline">{saving ? 'Saving...' : 'Save Layout'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Body — fills ALL remaining height */}
            <div className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-4 relative z-10 flex flex-col min-h-0 overflow-hidden">
                <div className="flex-1 glass-ultra rounded-3xl border border-white/10 overflow-hidden shadow-card flex flex-col relative w-full h-full bg-surface-elevated/20">
                    <ShapeSlotDefiner
                        filename={versionFilename}
                        slots={slots}
                        onSlotsChange={setSlots}
                    />
                </div>
            </div>
        </div>
    );
};
export default AdminTemplateEditor;
