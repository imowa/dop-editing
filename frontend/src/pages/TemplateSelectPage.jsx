import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { list } from '../api/templates';
import useSessionStore from '../store/sessionStore';
import useEditorStore from '../store/editorStore';
import Spinner from '../components/common/Spinner';
import TemplateCard from '../components/customer/TemplateCard';

const TemplateSelectPage = () => {
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const { customerName, customerId, clearSession } = useSessionStore();
    const { setTemplate } = useEditorStore();
    const navigate = useNavigate();

    useEffect(() => {
        if (!customerId) { navigate('/'); return; }
        list().then(setTemplates).catch(console.error).finally(() => setLoading(false));
    }, [customerId, navigate]);

    const handleSelect = (template) => {
        setTemplate(template);
        navigate('/editor');
    };

    return (
        <div className="min-h-screen bg-[#09090f] flex flex-col page-enter">

            {/* Top bar */}
            <div className="h-14 glass-strong border-b border-white/[0.06] flex items-center justify-between px-6 shrink-0 z-10">
                <div className="flex items-center gap-3">
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-glow-sm">
                        <span className="text-white text-[10px] sm:text-xs font-bold">PS</span>
                    </div>
                    <div>
                        <span className="text-white font-semibold text-sm">Select Template</span>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-gray-500 text-sm hidden sm:inline">
                        Register: <span className="text-gray-300 font-mono">{customerId}</span>
                    </span>
                    <button
                        onClick={() => { clearSession(); navigate('/'); }}
                        className="flex items-center gap-1.5 text-sm text-gray-400
                       hover:text-white border border-white/10 hover:border-white/30
                       px-3 py-1.5 rounded-xl transition-all duration-200 active:scale-95"
                    >
                        ← Exit Session
                    </button>
                </div>
            </div>

            {/* Content */}
            <div className="flex-1 p-6 md:p-8">
                {/* Page title section */}
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-white">Choose Your Template</h2>
                    <p className="text-gray-500 text-sm mt-1">Select a design to get started</p>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <Spinner size="lg" />
                    </div>
                ) : templates.length === 0 ? (
                    <div className="text-center text-gray-500 mt-20">
                        <div className="inline-flex w-16 h-16 rounded-full bg-white/5 items-center justify-center mb-4">
                            <svg className="w-8 h-8 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <p className="text-lg text-gray-300">No templates available yet.</p>
                        <p className="text-sm mt-1">Please ask staff to add templates.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                        {templates.map((t) => (
                            <TemplateCard key={t.id} template={t} onSelect={handleSelect} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
export default TemplateSelectPage;
