import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../../api/auth';
import Spinner from '../../components/common/Spinner';
import { Camera } from 'lucide-react';

const AdminLoginPage = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(username, password);
            navigate('/admin');
        } catch {
            setError('Invalid username or password.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#09090f] flex items-center justify-center p-4 page-enter">
            {/* Ambient background glow — purely decorative */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96
                              bg-violet-600/10 rounded-full blur-3xl" />
                <div className="absolute bottom-1/4 right-1/4 w-64 h-64
                              bg-indigo-600/8 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-sm relative z-10">
                <div className="text-center mb-8">
                    <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600
                                  items-center justify-center shadow-glow mb-4 animate-float">
                        <Camera size={20} className="text-white" />
                    </div>
                    <h1 className="text-2xl font-bold text-white">Admin Login</h1>
                    <p className="text-gray-500 text-sm mt-1">Photo Studio Management</p>
                </div>

                <div className="glass rounded-2xl p-8 shadow-card border border-white/[0.06]">
                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-400 tracking-wide uppercase">Username</label>
                            <input type="text" value={username} onChange={e => setUsername(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-violet-500/60 focus:bg-violet-500/5 focus:ring-2 focus:ring-violet-500/20 transition-all duration-200" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-medium text-gray-400 tracking-wide uppercase">Password</label>
                            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-violet-500/60 focus:bg-violet-500/5 focus:ring-2 focus:ring-violet-500/20 transition-all duration-200" />
                        </div>
                        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                        <button type="submit" disabled={loading}
                            className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold py-3 rounded-xl shadow-glow-sm hover:shadow-glow hover:-translate-y-0.5 transition-all duration-200 ease-spring active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2">
                            {loading ? <Spinner size="sm" /> : null}
                            {loading ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};
export default AdminLoginPage;
