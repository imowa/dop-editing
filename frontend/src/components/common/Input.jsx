const Input = ({ label, value, onChange, placeholder, type = 'text', className = '' }) => (
    <div className="flex flex-col gap-1.5">
        {label && (
            <label className="text-xs font-medium text-gray-400 tracking-wide uppercase">
                {label}
            </label>
        )}
        <input
            type={type} value={value} onChange={onChange} placeholder={placeholder}
            className={`
        w-full bg-white/5 border border-white/10 text-white rounded-xl
        px-4 py-2.5 text-sm outline-none placeholder:text-gray-600
        focus:border-violet-500/60 focus:bg-violet-500/5 focus:ring-2 focus:ring-violet-500/20
        transition-all duration-200 ${className}
      `}
        />
    </div>
);
export default Input;
