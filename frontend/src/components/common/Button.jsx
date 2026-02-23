import { Loader2 } from 'lucide-react';

const Button = ({
    children, onClick, type = 'button',
    variant = 'primary', disabled = false,
    loading = false, className = '', size = 'md'
}) => {
    const base = `
    inline-flex items-center justify-center gap-2 font-medium
    rounded-xl transition-all duration-200 ease-spring
    disabled:opacity-40 disabled:cursor-not-allowed
    active:scale-95
  `;
    const sizes = {
        sm: 'px-3 py-1.5 text-xs',
        md: 'px-4 py-2.5 text-sm',
        lg: 'px-6 py-3 text-base',
    };
    const variants = {
        primary: `
      bg-gradient-to-r from-violet-600 to-indigo-600
      hover:from-violet-500 hover:to-indigo-500
      text-white shadow-glow-sm hover:shadow-glow
      hover:-translate-y-0.5
    `,
        ghost: `
      glass border border-white/10
      hover:border-violet-500/40 hover:bg-violet-500/10
      text-gray-300 hover:text-white
    `,
        danger: `
      bg-red-600/20 border border-red-500/30
      hover:bg-red-600/40 hover:border-red-500/60
      text-red-400 hover:text-red-300
    `,
        success: `
      bg-emerald-600/20 border border-emerald-500/30
      hover:bg-emerald-600/40 text-emerald-400
    `,
    };

    return (
        <button
            type={type} onClick={onClick}
            disabled={disabled || loading}
            className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
        >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {children}
        </button>
    );
};
export default Button;
