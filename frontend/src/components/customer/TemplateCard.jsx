import { ImageOff } from 'lucide-react';

const TemplateCard = ({ template, onSelect }) => (
    <button
        onClick={() => onSelect(template)}
        className="group relative glass-strong rounded-[2rem] overflow-hidden border border-white/[0.04] transition-all duration-500 ease-smooth-out hover:shadow-glow hover:-translate-y-2 hover:border-accent/40 text-left w-full h-full flex flex-col bg-surface-elevated/50"
    >
        {/* Top Image Section */}
        <div className="relative w-full aspect-[4/5] overflow-hidden" style={{ background: template.bg_color || '#09090f' }}>
            <img
                src={`/uploads/templates/${template.filename}`}
                alt={template.name}
                onError={(e) => { e.target.style.display = 'none'; }}
                className="w-full h-full object-contain transition-transform duration-700 ease-out group-hover:scale-110 relative z-10"
            />
            {/* Fallback shown when image fails */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-text-muted pointer-events-none bg-surface-elevated/30">
                <ImageOff size={32} className="mb-2 opacity-50" />
                <span className="text-xs font-medium tracking-wide">Preview Unavailable</span>
            </div>
            
            {/* Elegant overlay gradient on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-20 flex flex-col justify-end pb-8 items-center">
                <span className="bg-gradient-to-r from-accent to-indigo-500 text-white text-sm font-semibold px-6 py-2.5 rounded-xl shadow-glow-sm transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500 ease-spring">
                    Select Layout
                </span>
            </div>
        </div>

        {/* Info Section */}
        <div className="p-5 relative z-10 flex-1 flex flex-col justify-end bg-gradient-to-b from-transparent to-black/20">
            <h3 className="text-white font-semibold text-lg truncate tracking-tight">{template.name}</h3>
            <div className="flex items-center justify-between mt-1">
                <p className="text-text-muted text-sm font-medium">
                    {template.slot_count || 0} photo slot{template.slot_count !== 1 ? 's' : ''}
                </p>
                <span className="text-accent-glow text-xs font-bold tracking-widest bg-accent/10 px-2 py-0.5 rounded-md border border-accent/20">
                    V{template.version_number || 1}
                </span>
            </div>
        </div>
    </button>
);
export default TemplateCard;
