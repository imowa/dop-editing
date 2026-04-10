import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { validate } from '../api/registers';
import useSessionStore from '../store/sessionStore';
import Spinner from '../components/common/Spinner';

const RegisterPage = () => {
    const [registerNumber, setRegisterNumber] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { setSession, customerId } = useSessionStore();
    const navigate = useNavigate();

    useEffect(() => {
        if (customerId) navigate('/review');
    }, [customerId, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const data = await validate(registerNumber.trim().toUpperCase());
            if (data.valid) {
                setSession({ registerNumber: data.registerNumber, customerId: data.customerId, customerName: data.customerName, photos: [] });
                navigate('/review');
            } else {
                setError('Register number not found or inactive.');
            }
        } catch {
            setError('Could not connect to server. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-surface-base flex items-center justify-center p-4 overflow-hidden relative">
            {/* Ambient background glow — animated floats */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[10%] left-[20%] w-[32rem] h-[32rem]
                              bg-accent-glow/20 rounded-full blur-[100px] animate-float animation-delay-200" />
                <div className="absolute bottom-[10%] right-[15%] w-[40rem] h-[40rem]
                              bg-indigo-600/15 rounded-full blur-[120px] animate-float animation-delay-500" />
            </div>

            <div className="w-full max-w-md relative z-10 animate-fade-in-up">
                {/* Logo & Headline */}
                <div className="text-center mb-10 flex flex-col items-center">
                    <div className="inline-flex items-center gap-3 mb-8 bg-white/5 border border-white/10 px-4 py-2 rounded-full shadow-glow-sm">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-400 to-accent flex items-center justify-center" />
                        <span className="text-white font-medium text-sm tracking-wide">Photo Studio Pro</span>
                    </div>
                    <h1 className="text-4xl sm:text-5xl font-bold text-white mb-3 tracking-tight text-balance">
                        Welcome Back
                    </h1>
                    <p className="text-text-muted text-base">Enter your register code to begin</p>
                </div>

                {/* Card */}
                <div className="glass-ultra rounded-[2rem] p-8 sm:p-10 shadow-card relative overflow-hidden group transition-all duration-500 hover:shadow-glow">
                    {/* Inner highlight */}
                    <div className="absolute inset-0 border border-white/10 rounded-[2rem] pointer-events-none mix-blend-overlay" />
                    
                    <form onSubmit={handleSubmit} className="flex flex-col gap-6 relative z-10">
                        <div className="relative">
                            <input
                                type="text"
                                value={registerNumber}
                                onChange={(e) => setRegisterNumber(e.target.value.toUpperCase())}
                                placeholder="e.g. REG-001"
                                className="w-full bg-surface-elevated/50 border border-white/10 text-white text-center text-2xl font-medium tracking-[0.2em] uppercase rounded-2xl px-6 py-5 outline-none focus:border-accent-light focus:bg-accent/5 focus:ring-4 focus:ring-accent/10 transition-all duration-300 ease-spring shadow-inner placeholder:text-white/20"
                                autoFocus
                            />
                        </div>
                        {error && (
                            <p className="text-red-400 text-sm text-center bg-red-500/10 py-2 rounded-lg border border-red-500/20 animate-fade-in-up">
                                {error}
                            </p>
                        )}
                        <button
                            type="submit"
                            disabled={loading || !registerNumber}
                            className="relative w-full bg-gradient-to-r from-accent to-indigo-500 text-white font-semibold text-lg py-4 rounded-2xl shadow-glow-sm hover:shadow-glow transition-all duration-300 ease-spring active:scale-[0.98] hover:scale-[1.02] hover:-translate-y-1 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:translate-y-0 disabled:hover:shadow-glow-sm overflow-hidden flex items-center justify-center gap-3"
                        >
                            {/* Shiny sweep effect on hover */}
                            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-[shimmer_2s_infinite]" />
                            
                            {loading ? <Spinner size="sm" /> : null}
                            {loading ? 'Authenticating...' : 'Start Session'}
                        </button>
                    </form>
                </div>

                {/* Admin link */}
                <div className="text-center mt-10">
                    <a href="/admin/login" className="inline-flex items-center gap-1.5 text-text-dim hover:text-text-muted text-sm font-medium transition-colors hover:bg-white/5 px-4 py-2 rounded-full">
                        Admin Login <span className="opacity-50">→</span>
                    </a>
                </div>
            </div>
        </div>
    );
};
export default RegisterPage;
