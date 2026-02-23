import { useNavigate } from 'react-router-dom';
import useAdminAuth from '../../hooks/useAdminAuth';
import { logout } from '../../api/auth';
import { Users, Layout, LogOut, Cloud } from 'lucide-react';

const AdminDashboard = () => {
    const { isLoading } = useAdminAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/admin/login');
        } catch (error) {
            console.error('Logout failed', error);
            navigate('/admin/login');
        }
    };

    if (isLoading) return <div className="min-h-screen bg-[#09090f] flex items-center justify-center text-white">Loading...</div>;

    return (
        <div className="min-h-screen bg-[#09090f] page-enter">
            {/* Top bar */}
            <div className="h-14 glass-strong border-b border-white/[0.06] flex items-center justify-between px-6 z-10 sticky top-0">
                <div className="flex items-center gap-2">
                    <span className="text-violet-400 text-xs tracking-widest uppercase font-semibold">Photo Studio</span>
                    <span className="text-gray-600 text-xs">/ Admin</span>
                </div>
                <button onClick={handleLogout} className="flex items-center gap-1.5 text-gray-500 hover:text-white text-sm transition-colors group">
                    <LogOut size={14} className="group-hover:text-red-400 transition-colors" />
                    Sign Out
                </button>
            </div>

            {/* Nav cards */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto mt-6">

                <div onClick={() => navigate('/admin/registers')}
                    className="glass rounded-2xl p-6 border border-white/[0.06] hover:border-violet-500/30 hover:bg-violet-500/5 transition-all duration-300 group cursor-pointer hover:-translate-y-1 hover:shadow-card">
                    <div className="mb-4">
                        <div className="w-12 h-12 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400 group-hover:scale-110 group-hover:bg-violet-600 group-hover:text-white transition-all duration-300">
                            <Users size={24} />
                        </div>
                    </div>
                    <h2 className="text-white font-semibold text-lg group-hover:text-violet-300 transition-colors">Registers</h2>
                    <p className="text-gray-500 text-sm mt-1">Create customer registers and upload photos</p>
                </div>

                <div onClick={() => navigate('/admin/templates')}
                    className="glass rounded-2xl p-6 border border-white/[0.06] hover:border-violet-500/30 hover:bg-violet-500/5 transition-all duration-300 group cursor-pointer hover:-translate-y-1 hover:shadow-card">
                    <div className="mb-4">
                        <div className="w-12 h-12 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400 group-hover:scale-110 group-hover:bg-violet-600 group-hover:text-white transition-all duration-300">
                            <Layout size={24} />
                        </div>
                    </div>
                    <h2 className="text-white font-semibold text-lg group-hover:text-violet-300 transition-colors">Templates</h2>
                    <p className="text-gray-500 text-sm mt-1">Upload templates and define photo slots</p>
                </div>

                <div onClick={() => navigate('/admin/drive')}
                    className="glass rounded-2xl p-6 border border-white/[0.06] hover:border-violet-500/30 hover:bg-violet-500/5 transition-all duration-300 group cursor-pointer hover:-translate-y-1 hover:shadow-card md:col-span-2 max-w-sm mx-auto w-full text-center">
                    <div className="mb-4">
                        <div className="w-12 h-12 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400 group-hover:scale-110 group-hover:bg-violet-600 group-hover:text-white transition-all duration-300 mx-auto">
                            <Cloud size={24} />
                        </div>
                    </div>
                    <h2 className="text-white font-semibold text-lg group-hover:text-violet-300 transition-colors">Google Drive</h2>
                    <p className="text-gray-500 text-sm mt-1">Configure automated cloud photo backups</p>
                </div>

            </div>
        </div>
    );
};

export default AdminDashboard;
