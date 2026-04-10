import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Download, Camera, ArrowLeft, Images,
    CheckCircle2, Undo2, X, ChevronUp, ChevronDown
} from 'lucide-react';
import useSessionStore from '../store/sessionStore';
import useEditorStore from '../store/editorStore';
import { getOne } from '../api/templates';
import { list as listPhotos } from '../api/photos';
import TemplateCanvas from '../components/customer/TemplateCanvas';
import Spinner from '../components/common/Spinner';

const EditorPage = () => {
    const navigate = useNavigate();
    const { customerId } = useSessionStore();
    const { selectedTemplate, reset } = useEditorStore();

    const [templateData, setTemplateData] = useState(null);
    const [photos, setPhotos] = useState([]);
    const [selectedPhoto, setSelectedPhoto] = useState(null);
    const [placedPhotos, setPlacedPhotos] = useState({});   // { slotIdx: url }
    const [history, setHistory] = useState([]);   // undo stack
    const [flashSlot, setFlashSlot] = useState(null); // slot idx flashing green
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [sidebarOpen, setSidebarOpen] = useState(false); // mobile toggle starts closed!
    const [replacingSlot, setReplacingSlot] = useState(null); // slot idx being replaced
    const canvasDownloadRef = useRef(null);

    // Guard
    useEffect(() => {
        if (!selectedTemplate) { navigate('/select'); return; }
        if (!customerId) { navigate('/'); return; }
    }, [selectedTemplate, customerId, navigate]);

    // Load data
    useEffect(() => {
        if (!selectedTemplate?.id) return;
        const load = async () => {
            setLoading(true);
            try {
                const tmpl = await getOne(selectedTemplate.id);
                setTemplateData(tmpl);
                const registerId = customerId;
                if (registerId) {
                    const photoData = await listPhotos(registerId);
                    setPhotos(Array.isArray(photoData) ? photoData : []);
                }
            } catch (err) {
                setError('Failed to load. Please go back and try again.');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [selectedTemplate, customerId]);

    // Keyboard shortcuts
    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                handleUndo();
            }
            if (e.key === 'Escape') {
                setSelectedPhoto(null);
                setReplacingSlot(null);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [history]);

    // Place photo into slot
    const handlePlacePhoto = useCallback((slotIdx, photoUrl) => {
        setHistory(prev => [...prev, { ...placedPhotos }]);
        setPlacedPhotos(prev => ({ ...prev, [slotIdx]: photoUrl }));
        setReplacingSlot(null);

        // Flash green feedback
        setFlashSlot(slotIdx);
        setTimeout(() => setFlashSlot(null), 800);
    }, [placedPhotos]);

    // Remove photo from slot
    const handleRemovePhoto = useCallback((slotIdx) => {
        setHistory(prev => [...prev, { ...placedPhotos }]);
        setPlacedPhotos(prev => {
            const updated = { ...prev };
            delete updated[slotIdx];
            return updated;
        });
    }, [placedPhotos]);

    // Undo
    const handleUndo = useCallback(() => {
        if (history.length === 0) return;
        const prev = history[history.length - 1];
        setPlacedPhotos(prev);
        setHistory(h => h.slice(0, -1));
    }, [history]);

    // Slot clicked on canvas
    const handleSlotClick = useCallback((slotIdx) => {
        if (replacingSlot === slotIdx) {
            // Already in replace mode for this slot — cancel
            setReplacingSlot(null);
            return;
        }

        if (placedPhotos[slotIdx] && selectedPhoto) {
            // Slot filled BUT user has a photo selected → replace directly
            handlePlacePhoto(slotIdx, selectedPhoto);
            return;
        }

        if (placedPhotos[slotIdx]) {
            // Slot filled, no photo selected → activate for repositioning
            setReplacingSlot(null);
            // template canvas manages activeSlot internally, just return
            return;
        }

        if (selectedPhoto) {
            // Empty slot + photo selected → place it
            handlePlacePhoto(slotIdx, selectedPhoto);
            return;
        }
    }, [placedPhotos, selectedPhoto, replacingSlot, handlePlacePhoto]);

    // Handle back nav
    const handleBack = () => {
        reset();
        navigate('/select');
    };

    const slots = templateData?.slots || [];
    const filledCount = Object.keys(placedPhotos).length;
    const totalSlots = slots.length;
    const allFilled = filledCount === totalSlots && totalSlots > 0;
    const overlayFilename = templateData?.version?.filename;
    const bgColor = templateData?.bg_color || '#ffffff';

    const statusHint = selectedPhoto
        ? `Tap a slot to place`
        : replacingSlot !== null
            ? `Tap photo to replace slot ${replacingSlot + 1}`
            : allFilled
                ? `All slots filled — ready to download`
                : `Tap a photo to start`;

    if (loading) return (
        <div className="h-screen bg-surface-base flex items-center justify-center page-enter">
            <div className="flex flex-col items-center gap-4 animate-pulse">
                <Spinner size="lg" />
                <p className="text-text-muted text-sm tracking-wide">Loading workspace...</p>
            </div>
        </div>
    );

    if (error) return (
        <div className="h-screen bg-surface-base flex items-center justify-center p-4">
            <div className="glass-ultra rounded-[2rem] p-8 max-w-sm w-full text-center shadow-card animate-fade-in-up">
                <p className="text-red-400 mb-6 font-medium">{error}</p>
                <button onClick={handleBack}
                    className="w-full bg-surface-elevated/40 border border-white/10 hover:bg-white/10 text-white px-4 py-3 rounded-xl text-sm transition-all active:scale-95 shadow-lg">
                    ← Back to Templates
                </button>
            </div>
        </div>
    );

    return (
        <div className="h-screen bg-surface-base flex flex-col overflow-hidden page-enter relative">

            {/* Ambient Background Focus */}
            <div className="absolute top-0 left-0 w-full h-[60vh] bg-gradient-to-b from-accent/5 to-transparent pointer-events-none" />

            {/* ── TOP NAV DOCK ── */}
            <div className="w-full flex justify-center pt-4 px-4 shrink-0 relative z-40">
                <div className="glass-strong rounded-full px-5 py-2.5 flex items-center justify-between w-full max-w-6xl shadow-[0_4px_30px_rgba(0,0,0,0.4)] transition-all">
                    
                    {/* Left: Back & Title */}
                    <div className="flex items-center gap-4">
                        <button onClick={handleBack}
                            className="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-text-muted hover:text-white transition-all active:scale-95 border border-white/5">
                            <ArrowLeft size={16} />
                        </button>
                        <div className="hidden sm:flex flex-col justify-center">
                            <span className="text-white font-semibold text-sm tracking-tight truncate max-w-48 leading-tight">
                                {templateData?.name || 'Workspace'}
                            </span>
                            <span className="text-xs text-text-muted font-medium">Step 3 / 3</span>
                        </div>
                    </div>

                    {/* Middle: Progress Indicator (Desktop) */}
                    <div className="hidden md:flex flex-col items-center gap-1.5 w-64 mx-4">
                        <span className={`text-xs font-bold tracking-wider uppercase transition-colors duration-300 ${allFilled ? 'text-emerald-400' : 'text-text-muted'}`}>
                            {allFilled ? 'Ready to Download' : `${filledCount} of ${totalSlots} Selected`}
                        </span>
                        <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden shadow-inner">
                            <div
                                className="h-full rounded-full transition-all duration-500 ease-spring"
                                style={{
                                    width: totalSlots > 0 ? `${(filledCount / totalSlots) * 100}%` : '0%',
                                    background: allFilled
                                        ? 'linear-gradient(90deg, #34d399, #10b981)'
                                        : 'linear-gradient(90deg, #c084fc, #818cf8)',
                                    boxShadow: allFilled ? '0 0 10px rgba(52, 211, 153, 0.5)' : 'none'
                                }}
                            />
                        </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-medium text-amber-400/90 hidden lg:block mr-2 px-3 py-1 bg-amber-500/10 rounded-full border border-amber-500/20">
                            {statusHint}
                        </span>

                        <button onClick={handleUndo} disabled={history.length === 0}
                            title="Undo (Ctrl+Z)"
                            className="p-2 rounded-full text-text-muted hover:text-white hover:bg-white/10
                         disabled:opacity-20 transition-all active:scale-95 border border-transparent hover:border-white/10">
                            <Undo2 size={16} />
                        </button>

                        <div className="w-px h-6 bg-white/10 mx-1" />

                        <button
                            onClick={() => canvasDownloadRef.current?.()}
                            className={`flex items-center gap-2 text-sm font-semibold px-5 py-2
                         rounded-full transition-all duration-300 active:scale-95 Group
                         ${allFilled
                                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)]'
                                    : 'bg-white/5 border border-white/10 text-text-muted hover:text-white hover:bg-white/10'
                                }`}>
                            {allFilled && <div className="absolute inset-0 rounded-full bg-emerald-400/20 animate-pulse-ring pointer-events-none" />}
                            <Download size={14} className={allFilled ? 'animate-bounce' : ''} />
                            <span className="hidden sm:inline">Save</span>
                        </button>
                    </div>
                </div>
                
                {/* Mobile progress - absolute below dock */}
                <div className="absolute -bottom-6 w-full flex justify-center md:hidden pointer-events-none">
                    <div className="w-48 h-1 bg-white/[0.06] rounded-full overflow-hidden shadow-inner">
                        <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                                width: totalSlots > 0 ? `${(filledCount / totalSlots) * 100}%` : '0%',
                                background: allFilled ? '#34d399' : '#818cf8',
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* ── WORKSPACE ── */}
            <div className="flex flex-1 overflow-hidden min-h-0 pt-6 pb-2 md:pb-6 px-2 md:px-6 gap-6 relative z-10">

                {/* ── CANVAS AREA ── */}
                <div className="flex-1 overflow-hidden bg-black/20 rounded-[2rem] border border-white/5 shadow-inner relative group flex items-center justify-center">
                    {slots.length === 0 ? (
                        <div className="glass-strong rounded-2xl p-8 max-w-xs text-center border-dashed border-2 border-white/10">
                            <p className="text-text-muted font-medium mb-2">No slots defined</p>
                            <p className="text-sm">This template has no photo slots yet.</p>
                        </div>
                    ) : (
                        <TemplateCanvas
                            overlayFilename={overlayFilename}
                            slots={slots}
                            bgColor={bgColor}
                            selectedPhoto={selectedPhoto}
                            placedPhotos={placedPhotos}
                            flashSlot={flashSlot}
                            replacingSlot={replacingSlot}
                            onSlotClick={handleSlotClick}
                            onRemovePhoto={handleRemovePhoto}
                            onDownloadReady={(fn) => { canvasDownloadRef.current = fn; }}
                        />
                    )}
                </div>

                {/* ── DESKTOP SIDEBAR ── */}
                <div className="hidden md:flex w-56 shrink-0 glass-ultra rounded-[2rem] border border-white/10 flex-col overflow-hidden shadow-card relative">
                    <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
                    <PhotoSidebar
                        photos={photos}
                        selectedPhoto={selectedPhoto}
                        replacingSlot={replacingSlot}
                        placedPhotos={placedPhotos}
                        onSelectPhoto={(url) => {
                            if (replacingSlot !== null) {
                                handlePlacePhoto(replacingSlot, url);
                            } else {
                                setSelectedPhoto(prev => prev === url ? null : url);
                            }
                        }}
                    />
                </div>

            </div>

            {/* ── MOBILE BOTTOM DRAWER ── */}
            <div className={`md:hidden fixed bottom-0 left-0 w-full z-50 transition-transform duration-500 ease-spring ${sidebarOpen ? 'translate-y-0' : 'translate-y-[calc(100%-3rem)]'}`}>
                <div className="glass-ultra rounded-t-[2rem] border-t border-white/10 shadow-[0_-20px_50px_rgba(0,0,0,0.5)] flex flex-col">
                    <button
                        onClick={() => setSidebarOpen(o => !o)}
                        className="w-full flex items-center justify-center h-12 relative"
                    >
                        {/* Drag Handle */}
                        <div className="w-12 h-1.5 bg-white/20 rounded-full absolute top-3" />
                        <span className="text-xs font-bold tracking-widest text-text-muted uppercase mt-4 flex justify-between w-full px-6">
                            <span>Photos</span>
                            <span className="text-accent-glow">{photos.length}</span>
                        </span>
                    </button>

                    <div className="h-64 overflow-y-auto px-4 pb-8 pt-4 custom-scrollbar">
                        <PhotoSidebar
                            photos={photos}
                            selectedPhoto={selectedPhoto}
                            replacingSlot={replacingSlot}
                            placedPhotos={placedPhotos}
                            mobile
                            onSelectPhoto={(url) => {
                                if (replacingSlot !== null) {
                                    handlePlacePhoto(replacingSlot, url);
                                    setSidebarOpen(false);
                                } else {
                                    setSelectedPhoto(prev => prev === url ? null : url);
                                    setSidebarOpen(false);
                                }
                            }}
                        />
                    </div>
                </div>
            </div>

        </div>
    );
};

// ── Photo Sidebar Component ──────────────────────────────────────────────────

const PhotoSidebar = ({ photos, selectedPhoto, replacingSlot, placedPhotos, onSelectPhoto, mobile }) => {
    const placedUrls = Object.values(placedPhotos);

    return (
        <div className={`flex flex-col h-full w-full ${!mobile && 'p-4'}`}>
            {!mobile && (
                <div className="pb-4 border-b border-white/[0.06] shrink-0 flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-2">
                        <Images size={16} className="text-accent" />
                        <span className="text-sm font-semibold text-white tracking-wide">
                            Gallery
                        </span>
                    </div>
                    {replacingSlot !== null && (
                        <span className="text-[10px] font-bold tracking-widest uppercase bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full animate-pulse">
                            Replacing
                        </span>
                    )}
                </div>
            )}

            <div className={`overflow-y-auto custom-scrollbar pt-4 pb-8 ${mobile ? 'grid grid-cols-3 sm:grid-cols-4 gap-3' : 'flex-1 grid grid-cols-2 gap-3 content-start'}`}>
                {photos.length === 0 ? (
                    <p className="text-text-muted text-xs p-4 col-span-full text-center">
                        No photos to display.
                    </p>
                ) : (
                    photos.map((photo, idx) => {
                        const displayUrl = photo.display_url || (photo.filename ? `/uploads/photos/${photo.filename}` : photo);
                        const thumbUrl = photo.thumb_url || displayUrl;
                        const isSelected = selectedPhoto === displayUrl;
                        const isPlaced = placedUrls.includes(displayUrl);

                        return (
                            <button key={photo.id || idx}
                                onClick={() => onSelectPhoto(displayUrl)}
                                className={`
                                  group relative rounded-xl overflow-hidden aspect-square w-full shrink-0
                                  transition-all duration-300 ease-spring
                                  ${isSelected
                                        ? 'scale-90 shadow-glow ring-2 ring-accent/60 ring-offset-2 ring-offset-transparent'
                                        : 'hover:scale-[0.98]'
                                    }
                                  ${isPlaced && !isSelected ? 'opacity-60 grayscale-[50%]' : ''}
                                `}
                            >
                                <img src={thumbUrl} alt={`Photo ${idx + 1}`} loading="lazy"
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />

                                {/* Inner vignette */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                                {/* Selected indicator glass sweep */}
                                {isSelected && (
                                    <div className="absolute inset-0 bg-white/20 backdrop-blur-[2px] flex items-center justify-center">
                                        <div className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center shadow-glow animate-fade-in-up">
                                            <Camera size={14} />
                                        </div>
                                    </div>
                                )}

                                {/* Already placed checkmark */}
                                {isPlaced && !isSelected && (
                                    <div className="absolute bottom-2 right-2 w-6 h-6 rounded-full
                                  bg-emerald-500 flex items-center justify-center shadow-lg border-2 border-surface-base">
                                        <CheckCircle2 size={12} className="text-white" />
                                    </div>
                                )}

                                {/* Label */}
                                <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-md border border-white/10 text-white font-medium
                                text-xs w-5 h-5 flex items-center justify-center rounded-md shadow-sm">
                                    {idx + 1}
                                </div>
                            </button>
                        );
                    })
                )}
            </div>
        </div>
    );
};

export default EditorPage;
