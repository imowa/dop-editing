import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAdminAuth from '../../hooks/useAdminAuth';
import { logout } from '../../api/auth';
import { list as listRegisters } from '../../api/registers';
import { list as listTemplates } from '../../api/templates';
import { 
    Users, Layout, LogOut, Cloud, Activity, 
    Image, HardDrive, RefreshCw
} from 'lucide-react';
import Spinner from '../../components/common/Spinner';

const AdminDashboard = () => {
    const { isLoading } = useAdminAuth();
    const navigate = useNavigate();

    const [stats, setStats] = useState({
        registers: 0,
        templates: 0,
        syncing: false
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [rData, tData] = await Promise.all([
                    listRegisters(),
                    listTemplates()
                ]);
                setStats(prev => ({
                    ...prev,
                    registers: rData.length || 0,
                    templates: tData.length || 0
                }));
            } catch (error) {
                console.error("Failed to load stats:", error);
            }
        };
        fetchStats();
    }, []);

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/admin/login');
        } catch (error) {
            console.error('Logout failed', error);
            navigate('/admin/login');
        }
    };

    if (isLoading) return (
        <div className="h-screen bg-surface-base flex items-center justify-center page-enter">
            <div className="flex flex-col items-center gap-4 animate-pulse">
                <Spinner size="lg" />
                <p className="text-text-muted text-sm tracking-wide">Initializing Command Center...</p>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-surface-base flex flex-col overflow-hidden relative page-enter">
            
            {/* Ambient Background */}
            <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-accent/10 blur-[120px] rounded-full pointer-events-none" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-500/10 blur-[120px] rounded-full pointer-events-none" />

            {/* TOP BAR DOCK */}
            <div className="w-full flex justify-center pt-6 px-4 md:px-8 shrink-0 relative z-40">
                <div className="glass-strong rounded-full px-6 py-3 flex items-center justify-between w-full max-w-7xl shadow-card backdrop-blur-3xl border border-white/10">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center border border-accent/30 shadow-glow-sm">
                            <Activity size={18} className="text-accent" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-white font-bold text-sm tracking-wide uppercase">Command Center</span>
                            <span className="text-xs text-text-muted">System Operational</span>
                        </div>
                    </div>
                    
                    <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/5 hover:border-red-500/30 hover:bg-red-500/10 text-text-muted hover:text-red-400 text-sm transition-all active:scale-95 group">
                        <LogOut size={16} className="group-hover:text-red-400 transition-colors" />
                        <span className="hidden sm:inline font-medium">Log out</span>
                    </button>
                </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12 relative z-10 flex flex-col gap-8">
                
                {/* QUICK STATS ROW */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
                    <div className="glass-ultra rounded-3xl p-6 border border-white/10 flex items-center gap-6 relative overflow-hidden group hover:border-accent/30 hover:shadow-glow transition-all">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-2xl -mr-10 -mt-10 group-hover:bg-accent/20 transition-colors pointer-events-none" />
                        <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-accent/20 transition-colors shrink-0">
                            <Users size={24} className="text-accent-glow" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-3xl font-bold text-white tracking-tight">{stats.registers}</span>
                            <span className="text-sm font-medium text-text-muted uppercase tracking-wider">Active Sessions</span>
                        </div>
                    </div>
                    
                    <div className="glass-ultra rounded-3xl p-6 border border-white/10 flex items-center gap-6 relative overflow-hidden group hover:border-blue-500/30 hover:shadow-[0_0_30px_rgba(59,130,246,0.15)] transition-all">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -mr-10 -mt-10 group-hover:bg-blue-500/20 transition-colors pointer-events-none" />
                        <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-blue-500/20 transition-colors shrink-0">
                            <Layout size={24} className="text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-3xl font-bold text-white tracking-tight">{stats.templates}</span>
                            <span className="text-sm font-medium text-text-muted uppercase tracking-wider">Templates</span>
                        </div>
                    </div>

                    <div className="glass-ultra rounded-3xl p-6 border border-white/10 flex items-center justify-between relative overflow-hidden group">
                        <div className="flex items-center gap-6">
                            <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 shrink-0">
                                <HardDrive size={24} className="text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-lg font-bold text-white">System Status</span>
                                <span className="text-sm font-medium text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse-ring" /> Online
                                </span>
                            </div>
                        </div>
                        <button className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center transition-all active:scale-90 text-text-muted hover:text-white">
                            <RefreshCw size={18} />
                        </button>
                    </div>
                </div>

                {/* MAIN MODULES */}
                <h2 className="text-xl font-semibold text-white tracking-tight mt-4 flex items-center gap-3">
                    <div className="w-1 h-6 bg-accent rounded-full" />
                    Management Modules
                </h2>
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                    
                    {/* Registers Module */}
                    <div onClick={() => navigate('/admin/registers')}
                        className="glass rounded-[2rem] p-8 border border-white/10 hover:border-accent/40 bg-gradient-to-b hover:from-white/5 hover:to-accent/5 transition-all duration-500 ease-spring group cursor-pointer hover:-translate-y-2 shadow-card hover:shadow-glow flex flex-col justify-between min-h-[260px]">
                        <div className="flex justify-between items-start">
                            <div className="w-16 h-16 rounded-2xl bg-surface-elevated flex items-center justify-center border border-white/10 group-hover:bg-accent group-hover:-rotate-3 transition-all duration-500 ease-spring shadow-lg">
                                <Users size={28} className="text-text-muted group-hover:text-white transition-colors" />
                            </div>
                            <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-text-muted group-hover:text-white transition-colors uppercase tracking-widest">
                                Client Module
                            </div>
                        </div>
                        <div className="mt-8">
                            <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-accent-glow transition-colors">Session Management</h3>
                            <p className="text-text-muted leading-relaxed line-clamp-2">Create new customer events, manage access links, and oversee photo collections seamlessly.</p>
                        </div>
                    </div>

                    {/* Templates Module */}
                    <div onClick={() => navigate('/admin/templates')}
                        className="glass rounded-[2rem] p-8 border border-white/10 hover:border-blue-500/40 bg-gradient-to-b hover:from-white/5 hover:to-blue-500/5 transition-all duration-500 ease-spring group cursor-pointer hover:-translate-y-2 shadow-card hover:shadow-[0_20px_40px_-15px_rgba(59,130,246,0.3)] flex flex-col justify-between min-h-[260px]">
                        <div className="flex justify-between items-start">
                            <div className="w-16 h-16 rounded-2xl bg-surface-elevated flex items-center justify-center border border-white/10 group-hover:bg-blue-500 group-hover:rotate-3 transition-all duration-500 ease-spring shadow-lg">
                                <Image size={28} className="text-text-muted group-hover:text-white transition-colors" />
                            </div>
                            <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-text-muted group-hover:text-white transition-colors uppercase tracking-widest">
                                Design Builder
                            </div>
                        </div>
                        <div className="mt-8">
                            <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-blue-400 transition-colors">Template Library</h3>
                            <p className="text-text-muted leading-relaxed line-clamp-2">Upload visual assets, define dynamic placement slots, and version your designs for clients.</p>
                        </div>
                    </div>

                    {/* Drive Integration Module */}
                    <div onClick={() => navigate('/admin/drive')}
                        className="glass rounded-[2rem] p-8 border border-white/10 hover:border-emerald-500/40 bg-gradient-to-b hover:from-white/5 hover:to-emerald-500/5 transition-all duration-500 ease-spring group cursor-pointer hover:-translate-y-2 shadow-card hover:shadow-[0_20px_40px_-15px_rgba(52,211,153,0.3)] flex flex-col justify-between min-h-[260px]">
                        <div className="flex justify-between items-start">
                            <div className="w-16 h-16 rounded-2xl bg-surface-elevated flex items-center justify-center border border-white/10 group-hover:bg-emerald-500 group-hover:scale-110 transition-all duration-500 ease-spring shadow-lg">
                                <Cloud size={28} className="text-text-muted group-hover:text-white transition-colors" />
                            </div>
                            <div className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-bold text-text-muted group-hover:text-white transition-colors uppercase tracking-widest">
                                Cloud Sync
                            </div>
                        </div>
                        <div className="mt-8">
                            <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">Storage & Integrations</h3>
                            <p className="text-text-muted leading-relaxed line-clamp-2">Connect Google Drive, automate backup routines, and guarantee uncompromised data integrity.</p>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
