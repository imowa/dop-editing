import { useEffect, useState } from 'react';
import useSessionStore from '../../store/sessionStore';
import useEditorStore from '../../store/editorStore';
import { list as getPhotos } from '../../api/photos';
import { Images, Check } from 'lucide-react';

const PhotoPanel = () => {
    const { customerId } = useSessionStore();
    const { selectedPhoto, setSelectedPhoto } = useEditorStore();
    const [photos, setPhotos] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!customerId) return;

        const fetchPhotos = async () => {
            try {
                // getPhotos returns array of URLs
                const urls = await getPhotos(customerId);
                setPhotos(urls);
            } catch (error) {
                console.error("Failed to load photos", error);
            } finally {
                setLoading(false);
            }
        };

        fetchPhotos();
    }, [customerId]);

    return (
        <div className="flex flex-col h-full glass-strong border-r border-white/[0.06] shadow-[4px_0_24px_rgba(0,0,0,0.2)]">

            {/* Header */}
            <div className="px-4 py-3 border-b border-white/[0.06] shrink-0">
                <div className="flex items-center gap-2">
                    <Images size={14} className="text-violet-400" />
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                        Your Photos
                    </span>
                </div>
                {!loading && <p className="text-gray-600 text-[10px] mt-0.5">{photos.length} photos available</p>}
            </div>

            {/* Film strip scroll area */}
            <div className="flex-1 overflow-y-auto film-strip p-3 bg-white/[0.01]">
                {loading ? (
                    <div className="text-gray-500 text-center mt-10 text-xs">Loading photos...</div>
                ) : photos.length === 0 ? (
                    <div className="text-gray-500 text-center mt-10 text-xs">No photos found.</div>
                ) : (
                    <div className="grid grid-cols-2 gap-2">
                        {photos.map((url, idx) => (
                            <button key={url} onClick={() => setSelectedPhoto(url)}
                                className={`
                        group relative aspect-square rounded-xl overflow-hidden
                        border-2 transition-all duration-200 ease-spring
                        ${selectedPhoto === url
                                        ? 'border-violet-500 shadow-glow-sm scale-95'
                                        : 'border-transparent hover:border-violet-500/40 hover:scale-[0.98]'
                                    }
                      `}
                            >
                                <img src={`/api${url}`} alt={`Photo ${idx + 1}`}
                                    className="w-full h-full object-cover" />

                                {/* Selected overlay */}
                                {selectedPhoto === url && (
                                    <div className="absolute inset-0 bg-violet-600/20 flex items-center justify-center">
                                        <div className="w-5 h-5 rounded-full bg-violet-500 flex items-center justify-center shadow-md">
                                            <Check size={10} className="text-white" strokeWidth={3} />
                                        </div>
                                    </div>
                                )}

                                {/* Hover number */}
                                <div className="absolute bottom-1.5 right-1.5 bg-black/60 text-gray-300 text-[10px]
                                      px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm border border-white/[0.06]">
                                    {idx + 1}
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default PhotoPanel;
