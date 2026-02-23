const TopBar = ({ title, subtitle, actions, onBack }) => (
    <div className="h-14 glass-strong border-b border-white/[0.06] flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-3">
            {onBack && (
                <button onClick={onBack}
                    className="text-gray-500 hover:text-white text-sm transition-colors hover:-translate-x-0.5 transform duration-150">
                    ←
                </button>
            )}
            <div>
                <span className="text-white font-semibold text-sm">{title}</span>
                {subtitle && <span className="text-gray-500 text-xs ml-2">{subtitle}</span>}
            </div>
        </div>
        <div className="flex items-center gap-2">{actions}</div>
    </div>
);
export default TopBar;
