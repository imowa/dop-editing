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
    const [sidebarOpen, setSidebarOpen] = useState(true); // mobile toggle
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
        // DON'T clear selectedPhoto — user can immediately click next slot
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
        <div className="h-screen bg-[#09090f] flex items-center justify-center">
            <div className="text-center">
                <Spinner size="lg" />
                <p className="text-gray-500 text-sm mt-3">Loading your session...</p>
            </div>
        </div>
    );

    if (error) return (
        <div className="h-screen bg-[#09090f] flex items-center justify-center p-4">
            <div className="glass rounded-2xl p-8 max-w-sm text-center">
                <p className="text-red-400 mb-4">{error}</p>
                <button onClick={handleBack}
                    className="bg-violet-600 text-white px-4 py-2 rounded-xl text-sm">
                    ← Back to Templates
                </button>
            </div>
        </div>
    );

    return (
        <div className="h-screen bg-[#09090f] flex flex-col overflow-hidden page-enter">

            {/* ── TOP BAR ── */}
            <div className="glass-strong border-b border-white/[0.06] shrink-0 z-20">

                {/* Main bar */}
                <div className="h-14 flex items-center justify-between px-4 md:px-6">
                    <div className="flex items-center gap-3">
                        <button onClick={handleBack}
                            className="text-gray-500 hover:text-white transition-colors flex items-center gap-1.5 text-sm">
                            <ArrowLeft size={14} />
                            <span className="hidden sm:inline">Templates</span>
                        </button>
                        <span className="text-gray-700 hidden sm:inline">/</span>
                        <span className="text-white font-semibold text-sm truncate max-w-32 sm:max-w-48">
                            {templateData?.name || 'Editor'}
                        </span>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3">
                        {/* Undo */}
                        <button onClick={handleUndo} disabled={history.length === 0}
                            title="Undo (Ctrl+Z)"
                            className="p-2 rounded-xl text-gray-500 hover:text-white hover:bg-white/10
                         disabled:opacity-30 transition-all">
                            <Undo2 size={16} />
                        </button>

                        {/* Instruction hint */}
                        <span className="text-xs font-medium text-gray-400 hidden sm:block">
                            {statusHint}
                        </span>

                        {/* Download */}
                        <button
                            onClick={() => canvasDownloadRef.current?.()}
                            className={`flex items-center gap-2 text-sm font-semibold px-4 py-2
                         rounded-xl transition-all duration-200 active:scale-95
                         ${allFilled
                                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white shadow-glow-sm hover:shadow-glow'
                                    : 'bg-white/10 text-gray-400 hover:bg-white/15 hover:text-white'
                                }`}>
                            <Download size={14} />
                            <span className="hidden sm:inline">Download</span>
                        </button>
                    </div>
                </div>

                {/* Progress bar */}
                <div className="px-4 md:px-6 pb-3">
                    <div className="flex items-center gap-3">
                        <div className="flex-1 h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                            <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                    width: totalSlots > 0 ? `${(filledCount / totalSlots) * 100}%` : '0%',
                                    background: allFilled
                                        ? 'linear-gradient(90deg, #10b981, #059669)'
                                        : 'linear-gradient(90deg, #7c3aed, #4f46e5)',
                                }}
                            />
                        </div>
                        <span className={`text-xs font-medium shrink-0 ${allFilled ? 'text-emerald-400' : 'text-gray-500'
                            }`}>
                            {allFilled
                                ? <span className="flex items-center gap-1"><CheckCircle2 size={12} /> All filled!</span>
                                : `${filledCount} / ${totalSlots} slots`
                            }
                        </span>
                    </div>
                </div>
            </div>

            {/* ── BODY ── */}
            <div className="flex flex-1 overflow-hidden min-h-0 flex-col md:flex-row">

                {/* ── PHOTO SIDEBAR — desktop left, mobile bottom sheet ── */}

                {/* Desktop sidebar */}
                <div className="hidden md:flex w-40 shrink-0 glass-strong border-r border-white/[0.06] flex-col">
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

                {/* ── CANVAS AREA ── */}
                <div className="flex-1 overflow-auto min-h-0 bg-[#09090f] relative">
                    {slots.length === 0 ? (
                        <div className="flex items-center justify-center h-full p-4">
                            <div className="glass rounded-2xl p-8 max-w-xs text-center">
                                <p className="text-gray-400 font-medium mb-2">No slots defined</p>
                                <p className="text-gray-600 text-sm">
                                    This template has no photo slots yet. Ask the admin to define slots.
                                </p>
                            </div>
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

                {/* Mobile bottom sidebar toggle button */}
                <div className="md:hidden shrink-0">
                    <button
                        onClick={() => setSidebarOpen(o => !o)}
                        className="w-full glass-strong border-t border-white/[0.06] flex items-center
                       justify-between px-4 py-2.5 text-sm text-gray-400">
                        <div className="flex items-center gap-2">
                            <Images size={14} className="text-violet-400" />
                            <span>
                                {replacingSlot !== null
                                    ? `Replace photo in slot ${replacingSlot + 1}`
                                    : `Photos (${photos.length})`}
                            </span>
                        </div>
                        {sidebarOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                    </button>

                    {/* Mobile photo strip */}
                    {sidebarOpen && (
                        <div className="glass-strong border-t border-white/[0.06] max-h-40 overflow-y-auto">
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
                    )}
                </div>
            </div>
        </div>
    );
};

// ── Photo Sidebar Component ──────────────────────────────────────────────────

const PhotoSidebar = ({ photos, selectedPhoto, replacingSlot, placedPhotos, onSelectPhoto, mobile }) => {
    const placedUrls = Object.values(placedPhotos);

    return (
        <div className={`flex flex-col h-full ${mobile ? '' : ''}`}>
            {!mobile && (
                <div className="px-3 py-3 border-b border-white/[0.06] shrink-0">
                    <div className="flex items-center gap-2 mb-0.5">
                        <Images size={12} className="text-violet-400" />
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                            Photos
                        </span>
                    </div>
                    {replacingSlot !== null && (
                        <p className="text-amber-400 text-xs mt-1">
                            Replacing slot {replacingSlot + 1}
                        </p>
                    )}
                </div>
            )}

            <div className={`overflow-y-auto film-strip p-2 ${mobile ? 'flex gap-2' : 'flex-1 grid grid-cols-2 gap-2 content-start'}`}>
                {photos.length === 0 ? (
                    <p className="text-gray-700 text-xs p-2 col-span-2">
                        No photos uploaded for this register.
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
                                  relative rounded-xl overflow-hidden border-2 shrink-0
                                  transition-all duration-200 ease-spring
                                  ${mobile ? 'w-16 h-16' : 'aspect-square w-full'}
                                  ${isSelected
                                        ? 'border-violet-500 scale-90 shadow-glow ring-2 ring-violet-400/50 ring-offset-1 ring-offset-black'
                                        : 'border-transparent hover:border-violet-500/40 hover:scale-95'
                                    }
                                `}
                            >
                                <img src={thumbUrl} alt={`Photo ${idx + 1}`} loading="lazy"
                                    className="w-full h-full object-cover" />

                                {/* Selected indicator */}
                                {isSelected && (
                                    <div className="absolute inset-0 bg-violet-600/30 flex items-center justify-center">
                                        <div className="bg-violet-500 rounded-full p-1.5 shadow-glow-sm">
                                            <Camera size={12} className="text-white" />
                                        </div>
                                    </div>
                                )}

                                {/* Already placed indicator */}
                                {isPlaced && !isSelected && (
                                    <div className="absolute bottom-1 right-1 w-4 h-4 rounded-full
                                  bg-emerald-500 flex items-center justify-center">
                                        <CheckCircle2 size={10} className="text-white" />
                                    </div>
                                )}

                                {/* Photo number */}
                                <div className="absolute top-1 left-1 bg-black/60 text-gray-300
                                text-xs px-1 rounded leading-none py-0.5">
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
