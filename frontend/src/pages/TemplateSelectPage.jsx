import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft, LogOut, Layout, AlertTriangle
} from 'lucide-react';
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
        <div className="min-h-screen bg-surface-base flex flex-col page-enter overflow-hidden relative">
            
            {/* Ambient Background Focus */}
            <div className="absolute top-0 left-0 w-full h-[60vh] bg-gradient-to-b from-indigo-500/5 to-transparent pointer-events-none" />

            {/* Floating Top Navigation */}
            <div className="w-full flex justify-center pt-6 px-4 shrink-0 relative z-40">
                <div className="glass-strong rounded-full px-5 py-3 flex items-center justify-between w-full max-w-5xl shadow-card transition-all lg:hover:shadow-glow-sm">
                    {/* Progress Pill / Title */}
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/20 border border-accent/30 text-accent-glow text-xs font-bold tracking-widest uppercase">
                            Step 2
                        </div>
                        <h1 className="font-semibold text-white tracking-tight hidden sm:block">Select Template</h1>
                    </div>

                    {/* Right Actions */}
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/review')}
                            className="flex items-center gap-2 p-2 sm:px-4 sm:py-2 rounded-full text-text-muted hover:text-white hover:bg-white/10 transition-all active:scale-95 border border-transparent hover:border-white/10 text-sm font-medium">
                            <ArrowLeft size={16} />
                            <span className="hidden sm:inline">Back to Photos</span>
                        </button>
                        
                        <div className="w-px h-5 bg-white/10 hidden sm:block mx-1" />
                        
                        <button
                            onClick={() => { clearSession(); navigate('/'); }}
                            className="flex items-center gap-2 px-4 py-2 rounded-full border border-red-500/20 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm transition-all active:scale-95 group font-medium"
                        >
                            <LogOut size={14} className="group-hover:-translate-x-1 transition-transform" />
                            <span className="hidden sm:inline">End Session</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 w-full max-w-6xl mx-auto px-4 py-8 relative z-10 overflow-y-auto custom-scrollbar pb-32 pt-10">
                
                {/* Page Title Header */}
                <div className="text-center mb-10 flex flex-col items-center animate-fade-in-up">
                    <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4">
                        <Layout size={32} className="text-indigo-400" />
                    </div>
                    <h2 className="text-3xl font-bold text-white tracking-tight mb-2">Choose your layout</h2>
                    <p className="text-text-muted">Select a template to arrange your photos</p>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center h-[40vh] gap-4 text-text-muted animate-pulse">
                        <Spinner size="lg" />
                        <span>Loading templates...</span>
                    </div>
                ) : templates.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-[40vh] text-center gap-4 animate-fade-in-up">
                        <div className="w-20 h-20 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                            <AlertTriangle size={32} className="text-amber-400" />
                        </div>
                        <h3 className="text-xl font-bold text-white">No Templates Available</h3>
                        <p className="text-text-muted">There are no templates configured for this session yet.</p>
                    </div>
                ) : (
                    // Bento Box Layout Strategy
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {templates.map((t, i) => (
                            <div 
                                key={t.id} 
                                className="animate-fade-in-up" 
                                style={{ animationDelay: `${(i % 10) * 80}ms` }}
                            >
                                <TemplateCard template={t} onSelect={handleSelect} />
                            </div>
                        ))}
                    </div>
                )}
            </div>
            
            {/* Elegant footer fade out */}
            <div className="fixed bottom-0 left-0 w-full h-24 bg-gradient-to-t from-surface-base to-transparent pointer-events-none z-30" />
        </div>
    );
};
export default TemplateSelectPage;
