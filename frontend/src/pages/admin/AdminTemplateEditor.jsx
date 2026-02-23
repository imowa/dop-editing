import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSlots, saveSlots, listVersions } from '../../api/templates';
import useAdminAuth from '../../hooks/useAdminAuth';
import ShapeSlotDefiner from '../../components/admin/ShapeSlotDefiner';
import Spinner from '../../components/common/Spinner';
import { Save, Check, AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';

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
        <div className="min-h-screen bg-[#09090f] flex items-center justify-center">
            <Spinner size="lg" />
        </div>
    );

    // The page must fill the full screen height with NO scrolling on the outer shell
    return (
        <div className="h-screen bg-[#09090f] flex flex-col overflow-hidden">
            {/* Top bar — fixed height, never grows */}
            <div className="h-14 glass-strong border-b border-white/[0.06] flex items-center justify-between px-6 shrink-0 z-10">
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate(`/admin/templates/${id}/versions`)}
                        className="text-gray-500 hover:text-white text-sm transition-colors flex items-center gap-1.5">
                        <ArrowLeft size={14} />
                        Versions
                    </button>
                    <span className="text-gray-700">/</span>
                    <span className="text-white font-semibold text-sm">Slot Editor</span>
                    <span className="text-gray-600 text-xs">
                        — {slots.length} slot{slots.length !== 1 ? 's' : ''}
                    </span>
                </div>

                <div className="flex items-center gap-3">
                    {message && (
                        <span className={`text-xs font-medium ${message.startsWith('✅') || message === 'success' ? 'text-emerald-400' : 'text-red-400'
                            }`}>
                            {message === 'success' ? '✅ Slots saved' : message === 'error' ? 'Failed to save' : message}
                        </span>
                    )}
                    <button onClick={handleSave} disabled={saving}
                        className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600
                                   hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold
                                   px-5 py-2 rounded-xl shadow-glow-sm hover:shadow-glow
                                   transition-all duration-200 active:scale-95 disabled:opacity-50">
                        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        {saving ? 'Saving...' : 'Save Slots'}
                    </button>
                </div>
            </div>

            {/* Body — fills ALL remaining height */}
            <div className="flex-1 overflow-hidden min-h-0">
                <ShapeSlotDefiner
                    filename={versionFilename}
                    slots={slots}
                    onSlotsChange={setSlots}
                />
            </div>
        </div>
    );
};
export default AdminTemplateEditor;
