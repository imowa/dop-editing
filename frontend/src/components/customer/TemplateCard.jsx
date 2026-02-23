import { ImageOff } from 'lucide-react';

const TemplateCard = ({ template, onSelect }) => (
    <button
        onClick={() => onSelect(template)}
        className="group relative glass rounded-2xl overflow-hidden border border-white/[0.06]
               hover:border-violet-500/40 transition-all duration-300 ease-spring
               hover:-translate-y-1 hover:shadow-glow text-left w-full"
    >
        {/* Image */}
        <div className="aspect-[3/4] overflow-hidden"
            style={{ background: template.bg_color || '#0f0f1a' }}>
            <img
                src={`/uploads/templates/${template.filename}`}
                alt={template.name}
                onError={(e) => { e.target.style.display = 'none'; }}
                className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
            />
            {/* Fallback shown when image fails */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-700 pointer-events-none">
                <ImageOff size={32} className="mb-2" />
                <span className="text-xs">No preview</span>
            </div>
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent
                      opacity-0 group-hover:opacity-100 transition-opacity duration-300
                      flex items-end justify-center pb-8 lg:pb-16">
                <span className="bg-violet-600 text-white text-xs font-semibold px-4 py-2 rounded-full
                         shadow-glow-sm transform translate-y-4 group-hover:translate-y-0
                         transition-transform duration-300">
                    Select Template
                </span>
            </div>
        </div>

        {/* Info bar */}
        <div className="p-4">
            <p className="text-white font-medium text-sm truncate mb-1">{template.name}</p>
            <p className="text-gray-500 text-xs">
                {template.slot_count || 0} photo slot{template.slot_count !== 1 ? 's' : ''}
            </p>
        </div>

        {/* Version badge */}
        <div className="absolute top-3 right-3 bg-black/60 backdrop-blur text-violet-400
                    text-[10px] sm:text-xs px-2 py-0.5 rounded-full border border-violet-500/30">
            v{template.version_number || 1}
        </div>
    </button>
);
export default TemplateCard;
