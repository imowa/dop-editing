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
        <div className="min-h-screen bg-[#09090f] flex items-center justify-center p-4 page-enter">
            {/* Ambient background glow — purely decorative */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96
                              bg-violet-600/10 rounded-full blur-3xl" />
                <div className="absolute bottom-1/4 right-1/4 w-64 h-64
                              bg-indigo-600/8 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-sm relative z-10">
                {/* Logo */}
                <div className="text-center mb-10">
                    <div className="inline-flex items-center gap-2 mb-6">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-glow-sm">
                            <span className="text-white text-xs font-bold">PS</span>
                        </div>
                        <span className="text-white font-semibold tracking-wide">Photo Studio</span>
                    </div>
                    <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
                    <p className="text-gray-500 text-sm">Enter your register number to begin your session</p>
                </div>

                {/* Card */}
                <div className="glass rounded-2xl p-8 shadow-card">
                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                        <input
                            type="text"
                            value={registerNumber}
                            onChange={(e) => setRegisterNumber(e.target.value.toUpperCase())}
                            placeholder="e.g. REG-001"
                            className="w-full bg-white/5 border border-white/10 text-white text-center text-xl tracking-widest uppercase rounded-xl px-4 py-4 outline-none focus:border-violet-500/60 focus:bg-violet-500/5 focus:ring-2 focus:ring-violet-500/20 transition-all duration-200"
                            autoFocus
                        />
                        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                        <button
                            type="submit"
                            disabled={loading || !registerNumber}
                            className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold py-3 rounded-xl shadow-glow-sm hover:shadow-glow hover:-translate-y-0.5 transition-all duration-200 ease-spring active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {loading ? <Spinner size="sm" /> : null}
                            {loading ? 'Checking...' : 'Start Session'}
                        </button>
                    </form>
                </div>

                {/* Admin link */}
                <p className="text-center mt-6">
                    <a href="/admin/login" className="text-gray-700 hover:text-gray-500 text-xs transition-colors">
                        Admin Panel →
                    </a>
                </p>
            </div>
        </div>
    );
};
export default RegisterPage;
