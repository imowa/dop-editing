import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowRight, Undo2, Redo2, Trash2, X,
    LogOut, Images, AlertTriangle,
    ChevronLeft, ChevronRight, ZoomIn, Download
} from 'lucide-react';
import useSessionStore from '../store/sessionStore';
import { list as listPhotos, remove as removePhoto } from '../api/photos';
import Spinner from '../components/common/Spinner';

const PhotoReviewPage = () => {
    const navigate = useNavigate();
    const { registerNumber, customerId, clearSession } = useSessionStore();

    const [photos, setPhotos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [deletedList, setDeletedList] = useState([]);
    const [undoStack, setUndoStack] = useState([]);
    const [redoStack, setRedoStack] = useState([]);
    const [preview, setPreview] = useState(null);
    const [confirming, setConfirming] = useState(false);
    const [saving, setSaving] = useState(false);

    const registerId = customerId;
    const registerLabel = registerNumber || customerId || 'Unknown';

    useEffect(() => {
        if (!customerId) navigate('/');
    }, [customerId, navigate]);

    useEffect(() => {
        if (!registerId) return;
        const load = async () => {
            setLoading(true);
            try {
                const data = await listPhotos(registerId);
                setPhotos(Array.isArray(data) ? data : []);
            } catch { setError('Failed to load photos.'); }
            finally { setLoading(false); }
        };
        load();
    }, [registerId]);

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape' && preview) setPreview(null);
            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault(); handleUndo();
            }
            if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
                e.preventDefault(); handleRedo();
            }
            if (preview) {
                if (e.key === 'ArrowRight') advancePreview(1);
                if (e.key === 'ArrowLeft') advancePreview(-1);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [preview, photos, undoStack, redoStack]);

    const handleDelete = useCallback((photo) => {
        setUndoStack(prev => [...prev, photos]);
        setRedoStack([]);
        setPhotos(prev => prev.filter(p => p.id !== photo.id));
        setDeletedList(prev => [...prev, photo]);
        if (preview?.id === photo.id) setPreview(null);
    }, [photos, preview]);

    const handleUndo = useCallback(() => {
        if (undoStack.length === 0) return;
        const prev = undoStack[undoStack.length - 1];
        setRedoStack(r => [...r, photos]);
        setPhotos(prev);
        setUndoStack(u => u.slice(0, -1));
        setDeletedList(d => d.filter(del => !prev.find(p => p.id === del.id)));
    }, [undoStack, photos]);

    const handleRedo = useCallback(() => {
        if (redoStack.length === 0) return;
        const next = redoStack[redoStack.length - 1];
        setUndoStack(u => [...u, photos]);
        setPhotos(next);
        setRedoStack(r => r.slice(0, -1));
    }, [redoStack, photos]);

    const advancePreview = (dir) => {
        const idx = photos.findIndex(p => p.id === preview?.id);
        if (idx === -1) return;
        const next = photos[idx + dir];
        if (next) setPreview(next);
    };

    const handleNext = async () => {
        if (photos.length === 0) { setConfirming(true); return; }
        await commitAndProceed();
    };

    const commitAndProceed = async () => {
        setSaving(true);
        try {
            // Parallelize deletions for speed since we can wait for all
            await Promise.all(deletedList.map(photo => removePhoto(photo.id)));
            navigate('/templates');
        } catch { setError('Failed to delete some photos. Please try again.'); }
        finally { setSaving(false); setConfirming(false); }
    };

    const handleDoneNoTemplate = async () => {
        setSaving(true);
        try {
            await Promise.all(deletedList.map(photo => removePhoto(photo.id)));
            clearSession?.();
            navigate('/');
        } catch { setError('Failed to save changes.'); }
        finally { setSaving(false); }
    };

    const allDeleted = photos.length === 0 && deletedList.length > 0;
    const previewIdx = photos.findIndex(p => p.id === preview?.id);

    // ── RENDER ──────────────────────────────────────────────────────────────
    return (
        <div className="h-screen bg-[#09090f] flex flex-col overflow-hidden page-enter">

            {/* ── TOP BAR ── */}
            <div className="glass-strong border-b border-white/[0.06] shrink-0 z-10">
                <div className="h-14 flex items-center justify-between px-4 md:px-6">

                    {/* Left — logo + register */}
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600
                            flex items-center justify-center text-white text-xs font-bold shrink-0">
                            PS
                        </div>
                        <div className="hidden sm:block">
                            <p className="text-white font-semibold text-sm leading-tight">Review Photos</p>
                            <p className="text-gray-500 text-xs font-mono">{registerLabel}</p>
                        </div>
                        <div className="sm:hidden">
                            <p className="text-white font-semibold text-sm">
                                {photos.length} photo{photos.length !== 1 ? 's' : ''}
                            </p>
                        </div>
                    </div>

                    {/* Right — undo/redo + desktop actions */}
                    <div className="flex items-center gap-1.5">

                        {/* Undo — labeled on desktop */}
                        <button onClick={handleUndo} disabled={undoStack.length === 0}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl
                         text-gray-400 hover:text-white hover:bg-white/10
                         disabled:opacity-25 transition-all active:scale-95
                         border border-transparent hover:border-white/10
                         text-sm font-medium">
                            <Undo2 size={15} />
                            <span className="hidden sm:inline">Undo</span>
                            {undoStack.length > 0 && (
                                <span className="hidden sm:inline text-xs text-gray-600">
                                    ({undoStack.length})
                                </span>
                            )}
                        </button>

                        {/* Redo */}
                        <button onClick={handleRedo} disabled={redoStack.length === 0}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl
                         text-gray-400 hover:text-white hover:bg-white/10
                         disabled:opacity-25 transition-all active:scale-95
                         border border-transparent hover:border-white/10
                         text-sm font-medium">
                            <Redo2 size={15} />
                            <span className="hidden sm:inline">Redo</span>
                        </button>

                        <div className="w-px h-5 bg-white/10 mx-1 hidden sm:block" />

                        {/* Done — desktop only */}
                        <button onClick={handleDoneNoTemplate} disabled={saving}
                            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl
                         border border-white/10 hover:border-white/20
                         text-gray-400 hover:text-white text-sm transition-all
                         active:scale-95 disabled:opacity-50">
                            <LogOut size={15} />
                            Done
                        </button>

                        {/* Next — desktop */}
                        <button onClick={handleNext} disabled={saving}
                            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl
                         bg-gradient-to-r from-violet-600 to-indigo-600
                         hover:from-violet-500 hover:to-indigo-500
                         text-white text-sm font-semibold shadow-glow-sm
                         hover:shadow-glow transition-all active:scale-95
                         disabled:opacity-50">
                            {saving ? <Spinner size="sm" /> : <ArrowRight size={15} />}
                            Next
                        </button>
                    </div>
                </div>

                {/* Stats strip — single clean line */}
                <div className="px-4 md:px-6 pb-2.5 flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Images size={12} className="text-violet-400" />
                        <span>
                            <span className="text-white font-medium">{photos.length}</span>
                            {' '}photo{photos.length !== 1 ? 's' : ''}
                            {deletedList.length > 0 && (
                                <span className="text-red-400 ml-1">
                                    · {deletedList.length} staged for deletion
                                </span>
                            )}
                        </span>
                    </div>

                    {allDeleted && (
                        <div className="flex items-center gap-1.5 text-amber-400 text-xs
                            bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 rounded-full">
                            <AlertTriangle size={11} />
                            All photos will be permanently deleted
                        </div>
                    )}
                </div>
            </div>

            {/* ── PHOTO GRID ── */}
            <div className="flex-1 overflow-y-auto p-3 md:p-5 pb-24 sm:pb-5">
                {loading ? (
                    <div className="flex items-center justify-center h-full">
                        <Spinner size="lg" />
                    </div>
                ) : error ? (
                    <div className="flex items-center justify-center h-full text-red-400 text-sm">
                        {error}
                    </div>
                ) : photos.length === 0 && deletedList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center gap-3">
                        <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/[0.06]
                            flex items-center justify-center">
                            <Images size={24} className="text-gray-700" />
                        </div>
                        <p className="text-gray-400 font-medium">No photos uploaded</p>
                        <p className="text-gray-600 text-sm">
                            No photos have been uploaded for this register yet.
                        </p>
                    </div>
                ) : photos.length === 0 ? (
                    // All deleted empty state
                    <div className="flex flex-col items-center justify-center h-full text-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20
                            flex items-center justify-center">
                            <Trash2 size={24} className="text-red-400" />
                        </div>
                        <div>
                            <p className="text-gray-300 font-medium mb-1">All photos removed</p>
                            <p className="text-gray-600 text-sm">
                                Click Undo to restore, or proceed below.
                            </p>
                        </div>
                        <button onClick={handleUndo}
                            className="flex items-center gap-2 bg-violet-600/20 border border-violet-500/30
                         text-violet-400 text-sm px-4 py-2.5 rounded-xl
                         hover:bg-violet-600/30 transition-all active:scale-95">
                            <Undo2 size={14} /> Restore photos
                        </button>
                    </div>
                ) : (
                    // ── The photo grid ──
                    <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3">
                        {photos.map((photo) => (
                            <PhotoCard
                                key={photo.id}
                                photo={photo}
                                onPreview={() => setPreview(photo)}
                                onDelete={() => handleDelete(photo)}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* ── MOBILE STICKY BOTTOM BAR ── */}
            <div className="sm:hidden fixed bottom-0 left-0 right-0 z-20
                      glass-strong border-t border-white/[0.06] p-3 flex gap-2">
                <button onClick={handleDoneNoTemplate} disabled={saving}
                    className="flex-1 flex items-center justify-center gap-2
                     border border-white/10 hover:border-white/20
                     text-gray-400 hover:text-white text-sm py-3 rounded-xl
                     transition-all active:scale-95 disabled:opacity-50">
                    <LogOut size={14} />
                    Done
                </button>
                <button onClick={handleNext} disabled={saving}
                    className="flex-[2] flex items-center justify-center gap-2
                     bg-gradient-to-r from-violet-600 to-indigo-600
                     hover:from-violet-500 hover:to-indigo-500
                     text-white text-sm font-semibold py-3 rounded-xl
                     shadow-glow-sm transition-all active:scale-95
                     disabled:opacity-50">
                    {saving ? <Spinner size="sm" /> : <ArrowRight size={14} />}
                    Next → Templates
                </button>
            </div>

            {/* ── PREVIEW MODAL ── */}
            {preview && (
                <div
                    className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center"
                    onClick={() => setPreview(null)}
                >
                    <div
                        className="relative w-full max-w-2xl mx-4 flex flex-col items-center"
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Top controls */}
                        <div className="flex items-center justify-between w-full mb-3 px-1">
                            <span className="text-gray-500 text-sm">
                                {previewIdx + 1} / {photos.length}
                            </span>
                            <div className="flex items-center gap-2">
                                <a
                                    href={preview.original_url || preview.display_url || `/uploads/photos/${preview.filename}`}
                                    download
                                    onClick={e => e.stopPropagation()}
                                    className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20
                                             text-white text-sm px-3 py-1.5 rounded-xl transition-all
                                             border border-white/20 active:scale-95"
                                >
                                    <Download size={13} /> Original
                                </a>
                                <button
                                    onClick={() => handleDelete(preview)}
                                    className="flex items-center gap-1.5 bg-red-600/20 border border-red-500/40
                             hover:bg-red-600/40 text-red-400 text-sm px-3 py-1.5
                             rounded-xl transition-all active:scale-95">
                                    <Trash2 size={13} /> Delete
                                </button>
                                <button
                                    onClick={() => setPreview(null)}
                                    className="p-2 rounded-xl text-gray-400 hover:text-white
                             hover:bg-white/10 transition-all">
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Photo — constrained, never squeezed */}
                        <div className="relative w-full flex items-center justify-center">
                            <img
                                src={preview.display_url || `/uploads/photos/${preview.filename}`}
                                alt="Preview"
                                style={{
                                    maxWidth: '100%',
                                    maxHeight: 'calc(100vh - 160px)',
                                    width: 'auto',
                                    height: 'auto',
                                    objectFit: 'contain',
                                }}
                                className="rounded-2xl shadow-2xl"
                            />

                            {/* Prev arrow */}
                            <button
                                onClick={() => advancePreview(-1)}
                                disabled={previewIdx <= 0}
                                className="absolute left-2 p-2.5 rounded-xl bg-black/60 text-white
                           hover:bg-black/80 disabled:opacity-20 transition-all
                           backdrop-blur-sm">
                                <ChevronLeft size={22} />
                            </button>

                            {/* Next arrow */}
                            <button
                                onClick={() => advancePreview(1)}
                                disabled={previewIdx >= photos.length - 1}
                                className="absolute right-2 p-2.5 rounded-xl bg-black/60 text-white
                           hover:bg-black/80 disabled:opacity-20 transition-all
                           backdrop-blur-sm">
                                <ChevronRight size={22} />
                            </button>
                        </div>

                        {/* Swipe hint on mobile */}
                        <p className="text-gray-700 text-xs mt-3">
                            Use arrow keys or buttons to navigate · Click outside to close
                        </p>
                    </div>
                </div>
            )}

            {/* ── ALL-DELETED CONFIRM DIALOG ── */}
            {confirming && (
                <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
                    <div className="glass-strong rounded-2xl border border-white/10 p-6
                          max-w-sm w-full shadow-card">
                        <div className="flex items-start gap-3 mb-4">
                            <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30
                              flex items-center justify-center shrink-0 mt-0.5">
                                <AlertTriangle size={20} className="text-red-400" />
                            </div>
                            <div>
                                <p className="text-white font-semibold">Delete all photos?</p>
                                <p className="text-gray-500 text-sm mt-0.5">
                                    {deletedList.length} photo{deletedList.length !== 1 ? 's' : ''} will be permanently removed
                                </p>
                            </div>
                        </div>

                        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-5">
                            <p className="text-red-400 text-xs leading-relaxed flex items-start gap-2">
                                <AlertTriangle size={11} className="mt-0.5 shrink-0" />
                                Deleted photos cannot be recovered. Make sure you have saved
                                copies before proceeding.
                            </p>
                        </div>

                        <div className="flex gap-2">
                            <button onClick={() => setConfirming(false)}
                                className="flex-1 border border-white/10 hover:border-white/20
                           text-gray-400 hover:text-white text-sm py-2.5
                           rounded-xl transition-all active:scale-95">
                                Cancel
                            </button>
                            <button onClick={commitAndProceed} disabled={saving}
                                className="flex-1 bg-red-600 hover:bg-red-500 text-white text-sm
                           font-semibold py-2.5 rounded-xl transition-all
                           active:scale-95 disabled:opacity-50
                           flex items-center justify-center gap-2">
                                {saving ? <Spinner size="sm" /> : <Trash2 size={14} />}
                                Delete & Continue
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// ── PhotoCard — blur background, full photo visible ──────────────────────────

const PhotoCard = ({ photo, onPreview, onDelete }) => {
    const [imgSrc, setImgSrc] = useState(
        photo.thumb_url || `/uploads/photos/${photo.filename}`
    );

    // If thumb fails to load, fall back to full photo
    const handleImgError = () => {
        setImgSrc(
            photo.display_url || `/uploads/photos/${photo.filename}`
        );
    };

    return (
        <div className="break-inside-avoid mb-3 group relative glass rounded-2xl
                    overflow-hidden border border-white/[0.06]
                    hover:border-violet-500/30 transition-all duration-300 cursor-pointer"
            onClick={onPreview}
        >
            {/* Blur background */}
            <div className="relative">
                <div className="absolute inset-0 overflow-hidden">
                    <img src={imgSrc} aria-hidden="true"
                        onError={handleImgError}
                        className="w-full h-full object-cover scale-110 blur-xl opacity-60" />
                    <div className="absolute inset-0 bg-black/30" />
                </div>
                <img src={imgSrc} loading="lazy" alt="Photo"
                    onError={handleImgError}
                    className="relative z-10 w-full object-contain"
                    style={{ maxHeight: '280px', minHeight: '100px' }} />
            </div>

            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50
                      transition-all duration-300 flex flex-col items-center
                      justify-center gap-2 opacity-0 group-hover:opacity-100 z-20">
                <button onClick={(e) => { e.stopPropagation(); onPreview(); }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/20
                     hover:bg-white/30 text-white text-sm backdrop-blur-sm
                     transition-all active:scale-95 border border-white/20">
                    <ZoomIn size={14} /> Preview
                </button>
                <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600/30
                     hover:bg-red-600/50 text-red-300 text-sm backdrop-blur-sm
                     transition-all active:scale-95 border border-red-500/40">
                    <Trash2 size={14} /> Delete
                </button>
            </div>

            {/* Mobile delete — always visible */}
            <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="absolute top-2 right-2 z-30 p-1.5 rounded-lg bg-black/60
                   text-red-400 hover:bg-red-900/60 transition-all active:scale-95
                   sm:opacity-0 sm:group-hover:opacity-100
                   border border-red-500/30 backdrop-blur-sm">
                <Trash2 size={13} />
            </button>
        </div>
    );
};

export default PhotoReviewPage;
