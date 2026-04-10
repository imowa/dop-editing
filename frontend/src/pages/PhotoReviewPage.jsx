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

    const allDeleted = !loading && photos.length === 0 && deletedList.length > 0;
    const previewIdx = photos.findIndex(p => p.id === preview?.id);

    return (
        <div className="min-h-screen bg-surface-base text-text-primary page-enter overflow-hidden flex flex-col relative">
            
            {/* Ambient Background Focus */}
            <div className="absolute top-0 left-0 w-full h-[60vh] bg-gradient-to-b from-accent/5 to-transparent pointer-events-none" />

            {/* Floating Top Navigation */}
            <div className="w-full flex justify-center pt-6 px-4 shrink-0 relative z-40">
                <div className="glass-strong rounded-full px-5 py-3 flex items-center justify-between w-full max-w-5xl shadow-card transition-all lg:hover:shadow-glow-sm">
                    {/* Progress Pill / Title */}
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/20 border border-accent/30 text-accent-glow text-xs font-bold tracking-widest uppercase">
                            Step 1
                        </div>
                        <h1 className="font-semibold text-white tracking-tight hidden sm:block">Review Photos</h1>
                    </div>

                    {/* Undo/Redo & Image Count */}
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <button onClick={handleUndo} disabled={undoStack.length === 0}
                                className="p-2 rounded-full text-text-muted hover:text-white hover:bg-white/10 disabled:opacity-20 transition-all active:scale-95 border border-transparent hover:border-white/10">
                                <Undo2 size={16} />
                            </button>
                            <button onClick={handleRedo} disabled={redoStack.length === 0}
                                className="p-2 rounded-full text-text-muted hover:text-white hover:bg-white/10 disabled:opacity-20 transition-all active:scale-95 border border-transparent hover:border-white/10">
                                <Redo2 size={16} />
                            </button>
                        </div>
                        
                        <div className="w-px h-6 bg-white/10 hidden sm:block" />
                        
                        <div className="hidden sm:flex items-center gap-2 text-sm text-text-muted font-medium pr-2">
                            <Images size={16} className="text-accent-glow" />
                            <span><span className="text-white">{photos.length}</span> / {photos.length + deletedList.length}</span>
                        </div>
                    </div>
                </div>
            </div>

            {allDeleted && (
                <div className="absolute top-24 left-1/2 -translate-x-1/2 z-50 animate-fade-in-up">
                    <div className="flex items-center gap-2 text-amber-400 text-sm bg-amber-500/10 border border-amber-500/30 px-4 py-2 rounded-full shadow-glow-sm">
                        <AlertTriangle size={14} />
                        All photos will be permanently deleted
                    </div>
                </div>
            )}

            {/* Main Content Area */}
            <div className="flex-1 overflow-y-auto px-4 py-8 relative z-10 w-full max-w-7xl mx-auto custom-scrollbar">
                
                {loading ? (
                    <div className="flex flex-col items-center justify-center h-full gap-4 text-text-muted animate-pulse">
                        <Spinner size="lg" />
                        <span>Gathering photos...</span>
                    </div>
                ) : error ? (
                    <div className="flex items-center justify-center h-full text-red-400 text-sm glass p-6 rounded-2xl">
                        {error}
                    </div>
                ) : photos.length === 0 && deletedList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-[60vh] text-center gap-4 animate-fade-in-up">
                        <div className="w-24 h-24 rounded-full bg-surface-elevated flex items-center justify-center relative group">
                            <div className="absolute inset-0 bg-accent/20 rounded-full blur-xl group-hover:bg-accent/30 transition-all" />
                            <Images size={32} className="text-accent-glow relative z-10" />
                        </div>
                        <h2 className="text-2xl font-semibold text-white tracking-tight">No photos yet</h2>
                        <p className="text-text-muted max-w-sm">
                            Photos uploaded to this register will magically appear here. Make sure the photographer has started uploading.
                        </p>
                    </div>
                ) : photos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-[60vh] text-center gap-6 animate-fade-in-up">
                        <div className="w-20 h-20 rounded-[2rem] bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                            <Trash2 size={28} className="text-red-400" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-semibold text-white tracking-tight">Gallery Empty</h2>
                            <p className="text-text-muted mt-2 text-sm">You have removed all out-takes. <br />You can restore them or continue and exit.</p>
                        </div>
                        <button onClick={handleUndo}
                            className="flex items-center gap-2 bg-white/5 border border-white/10 hover:border-accent hover:bg-accent/10 hover:text-white text-text-muted text-sm px-6 py-3 rounded-xl transition-all duration-300 active:scale-95 shadow-lg">
                            <Undo2 size={16} /> Restore Last
                        </button>
                    </div>
                ) : (
                    <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4 pb-32">
                        {photos.map((photo, index) => (
                            <div 
                                key={photo.id} 
                                className="animate-fade-in-up" 
                                style={{ animationDelay: `${(index % 12) * 50}ms` }}
                            >
                                <PhotoCard
                                    photo={photo}
                                    onPreview={() => setPreview(photo)}
                                    onDelete={() => handleDelete(photo)}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Floating Action Dock (Desktop & Mobile) */}
            <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-full px-4 max-w-sm">
                <div className="glass-ultra rounded-2xl p-2 flex gap-2 w-full shadow-[0_10px_40px_rgba(0,0,0,0.8)] border border-white/10 backdrop-blur-[30px] animate-fade-in-up animation-delay-300">
                    <button onClick={handleDoneNoTemplate} disabled={saving}
                        className="flex-1 flex items-center justify-center gap-2 text-text-muted hover:text-white bg-white/5 hover:bg-white/10 text-sm py-3 rounded-[0.8rem] transition-all active:scale-[0.98] disabled:opacity-50">
                        <LogOut size={16} />
                        Exit
                    </button>
                    <button onClick={handleNext} disabled={saving}
                        className="flex-[2] flex items-center justify-center gap-2 bg-gradient-to-r from-accent to-indigo-500 hover:from-accent-light hover:to-indigo-400 text-white text-sm font-semibold py-3 rounded-[0.8rem] shadow-glow-sm hover:shadow-glow transition-all active:scale-[0.98] disabled:opacity-50 relative overflow-hidden group">
                        <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-shimmer" />
                        {saving ? <Spinner size="sm" /> : <ArrowRight size={16} />}
                        Choose Template
                    </button>
                </div>
            </div>

            {/* Preview Modal */}
            {preview && (
                <div
                    className="fixed inset-0 bg-black/90 backdrop-blur-md z-[100] flex items-center justify-center animate-fade-in-up"
                    style={{ animationDuration: '0.2s' }}
                    onClick={() => setPreview(null)}
                >
                    <div className="relative w-full h-full flex flex-col p-4 sm:p-8" onClick={e => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="flex items-center justify-between w-full mb-6">
                            <span className="text-white/60 font-medium tracking-widest text-sm bg-white/10 px-3 py-1 rounded-full">
                                {previewIdx + 1} OF {photos.length}
                            </span>
                            <div className="flex items-center gap-3">
                                <a
                                    href={preview.original_url || preview.display_url || `/uploads/photos/${preview.filename}`}
                                    download
                                    onClick={e => e.stopPropagation()}
                                    className="hidden sm:flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white text-sm px-4 py-2 rounded-xl transition-all border border-white/10 active:scale-95"
                                >
                                    <Download size={14} /> Download HQ
                                </a>
                                <button
                                    onClick={() => handleDelete(preview)}
                                    className="flex items-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm px-4 py-2 rounded-xl transition-all border border-red-500/20 active:scale-95"
                                >
                                    <Trash2 size={14} /> <span className="hidden sm:inline">Delete</span>
                                </button>
                                <button
                                    onClick={() => setPreview(null)}
                                    className="p-2 lg:p-2.5 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-all active:scale-95"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Image Viewer */}
                        <div className="flex-1 flex items-center justify-center relative w-full h-full">
                            <img
                                src={preview.display_url || `/uploads/photos/${preview.filename}`}
                                alt="Preview"
                                className="max-w-full max-h-full object-contain rounded-lg lg:rounded-2xl shadow-2xl transition-transform duration-300"
                            />

                            <button onClick={(e) => { e.stopPropagation(); advancePreview(-1); }} disabled={previewIdx <= 0}
                                className="absolute left-0 sm:left-4 p-3 rounded-full bg-black/40 hover:bg-black/80 text-white disabled:opacity-0 transition-all backdrop-blur-md border border-white/10">
                                <ChevronLeft size={24} />
                            </button>

                            <button onClick={(e) => { e.stopPropagation(); advancePreview(1); }} disabled={previewIdx >= photos.length - 1}
                                className="absolute right-0 sm:right-4 p-3 rounded-full bg-black/40 hover:bg-black/80 text-white disabled:opacity-0 transition-all backdrop-blur-md border border-white/10">
                                <ChevronRight size={24} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Modal */}
            {confirming && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
                    <div className="glass-ultra rounded-[2rem] border border-white/10 p-8 max-w-sm w-full shadow-card animate-fade-in-up">
                        <div className="flex flex-col items-center text-center mb-6">
                            <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4">
                                <AlertTriangle size={28} className="text-red-400" />
                            </div>
                            <h3 className="text-xl font-bold text-white tracking-tight">Delete everything?</h3>
                            <p className="text-text-muted text-sm mt-2">
                                You are about to permanently delete {deletedList.length} photo{deletedList.length !== 1 ? 's' : ''}. This action cannot be undone.
                            </p>
                        </div>
                        <div className="flex flex-col gap-3">
                            <button onClick={commitAndProceed} disabled={saving}
                                className="w-full bg-red-600 hover:bg-red-500 text-white font-semibold py-3.5 rounded-xl transition-all ease-spring active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-red-900/20">
                                {saving ? <Spinner size="sm" /> : <Trash2 size={16} />}
                                Yes, Delete All
                            </button>
                            <button onClick={() => setConfirming(false)}
                                className="w-full bg-white/5 border border-white/10 hover:bg-white/10 text-white py-3.5 rounded-xl transition-all ease-spring active:scale-[0.98]">
                                Nevermind
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// PhotoCard — Premium aesthetic with strong hover effects
const PhotoCard = ({ photo, onPreview, onDelete }) => {
    const [imgSrc, setImgSrc] = useState(
        photo.thumb_url || `/uploads/photos/${photo.filename}`
    );

    const handleImgError = () => {
        setImgSrc(photo.display_url || `/uploads/photos/${photo.filename}`);
    };

    return (
        <div className="break-inside-avoid relative group cursor-pointer overflow-hidden rounded-[1.5rem] bg-surface-elevated/50 border border-white/[0.04] transition-all duration-500 ease-smooth-out hover:shadow-[0_8px_30px_rgba(0,0,0,0.4)] hover:-translate-y-1 hover:border-accent/40"
            onClick={onPreview}
        >
            <img 
                src={imgSrc} 
                loading="lazy" 
                alt="Photo"
                onError={handleImgError}
                className="w-full object-contain relative z-10 transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                style={{ maxHeight: '400px', minHeight: '120px' }} 
            />
            
            {/* Elegant overlay gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 pointer-events-none" />

            {/* Hover Actions */}
            <div className="absolute inset-0 flex flex-col justify-end p-4 opacity-0 group-hover:opacity-100 transition-all duration-300 z-30 translate-y-4 group-hover:translate-y-0">
                <div className="flex gap-2">
                    <button onClick={(e) => { e.stopPropagation(); onPreview(); }}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm backdrop-blur-md transition-all active:scale-95 border border-white/20 font-medium">
                        <ZoomIn size={14} /> View
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
                        className="w-10 flex items-center justify-center rounded-xl bg-red-500/80 hover:bg-red-500 text-white backdrop-blur-md transition-all active:scale-95 shadow-md">
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>

            {/* Mobile-only trash icon always visible */}
            <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="absolute top-3 right-3 z-30 p-2 rounded-full bg-black/40 text-red-400 backdrop-blur-md sm:hidden border border-white/10">
                <Trash2 size={14} />
            </button>
        </div>
    );
};

export default PhotoReviewPage;
