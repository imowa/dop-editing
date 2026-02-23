import { useState, useRef, useEffect, useCallback } from 'react';
import {
    Square, Circle, RectangleHorizontal, Trash2, Eye, EyeOff,
    Crosshair, Copy, AlignCenter, AlignLeft, AlignRight,
    AlignStartVertical, AlignEndVertical, AlignCenterVertical,
    Undo2, Redo2, ZoomIn, ZoomOut, Grid3x3, MousePointer2,
    Lock, Check, GripVertical
} from 'lucide-react';

const COLORS = ['#7c3aed', '#2563eb', '#059669', '#dc2626', '#d97706', '#db2777', '#0891b2', '#65a30d'];
const HANDLE_SIZE = 8;
const HANDLE_HIT = 12;
const SNAP_DIVISIONS = 20;
const SAMPLE_PHOTO = 'https://picsum.photos/seed/studio/400/600';

// ─── Utility helpers ───────────────────────────────────────────────────────

const snap = (value, gridPx, enabled) => {
    if (!enabled) return value;
    return Math.round(value / gridPx) * gridPx;
};

const pct = (v) => Number((v * 100).toFixed(2));
const fromPct = (v) => parseFloat(v) / 100;

// Hit-test a single resize handle
const hitHandle = (mx, my, hx, hy) =>
    Math.abs(mx - hx) <= HANDLE_HIT && Math.abs(my - hy) <= HANDLE_HIT;

// Get all 8 handle positions for a slot (in canvas px)
const getHandles = (px, py, pw, ph) => ({
    tl: [px, py],
    tc: [px + pw / 2, py],
    tr: [px + pw, py],
    ml: [px, py + ph / 2],
    mr: [px + pw, py + ph / 2],
    bl: [px, py + ph],
    bc: [px + pw / 2, py + ph],
    br: [px + pw, py + ph],
});

// ─── Main Component ─────────────────────────────────────────────────────────

const ShapeSlotDefiner = ({ filename, slots, onSlotsChange }) => {
    const canvasRef = useRef(null);
    const imgRef = useRef(new window.Image());
    const sampleRef = useRef(new window.Image());
    const rafRef = useRef(null);

    // Canvas logical size (matches image natural size scaled to fit)
    const [imgSize, setImgSize] = useState({ w: 0, h: 0 });

    // Tool & mode state
    const [activeTool, setActiveTool] = useState('rectangle');
    const [selectedIdx, setSelectedIdx] = useState(null);
    const [showPreview, setShowPreview] = useState(true);
    const [snapEnabled, setSnapEnabled] = useState(true);
    const [aspectLock, setAspectLock] = useState(false);

    // Zoom & pan
    const [zoom, setZoom] = useState(1);

    // Interaction
    const interactModeRef = useRef(null);
    const drawStartRef = useRef(null);
    const drawCurrentRef = useRef(null);
    const slotsRef = useRef(slots);

    const [interactMode, setInteractMode] = useState(null);
    const [resizeHandle, setResizeHandle] = useState(null);
    const [dragStart, setDragStart] = useState(null);
    const [slotAtDragStart, setSlotAtDragStart] = useState(null);
    const [drawStart, setDrawStart] = useState(null);
    const [drawCurrent, setDrawCurrent] = useState(null);

    // Keep slotsRef in sync
    useEffect(() => { slotsRef.current = slots; }, [slots]);

    const setMode = (mode) => {
        interactModeRef.current = mode;
        setInteractMode(mode);
    };

    // Undo/redo history
    const [history, setHistory] = useState([[]]);
    const [historyIdx, setHistoryIdx] = useState(0);

    // Fine-tune inputs
    const [fineX, setFineX] = useState('');
    const [fineY, setFineY] = useState('');
    const [fineW, setFineW] = useState('');
    const [fineH, setFineH] = useState('');
    const [fineR, setFineR] = useState('');

    // ── History helpers ──────────────────────────────────────────────────────

    const pushHistory = useCallback((newSlots) => {
        setHistory(prev => {
            const trimmed = prev.slice(0, historyIdx + 1);
            return [...trimmed, JSON.parse(JSON.stringify(newSlots))];
        });
        setHistoryIdx(prev => prev + 1);
    }, [historyIdx]);

    const undo = useCallback(() => {
        if (historyIdx <= 0) return;
        const idx = historyIdx - 1;
        setHistoryIdx(idx);
        onSlotsChange(JSON.parse(JSON.stringify(history[idx])));
    }, [history, historyIdx, onSlotsChange]);

    const redo = useCallback(() => {
        if (historyIdx >= history.length - 1) return;
        const idx = historyIdx + 1;
        setHistoryIdx(idx);
        onSlotsChange(JSON.parse(JSON.stringify(history[idx])));
    }, [history, historyIdx, onSlotsChange]);

    const commitSlots = useCallback((newSlots) => {
        onSlotsChange(newSlots);
        pushHistory(newSlots);
    }, [onSlotsChange, pushHistory]);

    // ── Load images ──────────────────────────────────────────────────────────

    useEffect(() => {
        sampleRef.current.crossOrigin = 'anonymous';
        sampleRef.current.src = SAMPLE_PHOTO;
        sampleRef.current.onload = () => redraw();
    }, []);

    useEffect(() => {
        if (!filename) return;
        const img = new window.Image();
        img.src = `/uploads/templates/${filename}`;
        img.onload = () => {
            imgRef.current = img;
            sizeCanvas(img);
        };
    }, [filename]);

    const sizeCanvas = (img) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const containerW = canvas.parentElement?.offsetWidth || 800;
        const aspect = img.naturalHeight / img.naturalWidth;
        const maxH = window.innerHeight * 0.82;
        let w = containerW;
        let h = w * aspect;
        if (h > maxH) { h = maxH; w = h / aspect; }
        canvas.width = Math.round(w);
        canvas.height = Math.round(h);
        setImgSize({ w: canvas.width, h: canvas.height });
    };

    useEffect(() => {
        const onResize = () => {
            if (imgRef.current?.naturalWidth) sizeCanvas(imgRef.current);
        };
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    // ── Keyboard shortcuts ───────────────────────────────────────────────────

    useEffect(() => {
        const onKey = (e) => {
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;

            if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
            if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); redo(); }
            if (e.key === 'Delete' || e.key === 'Backspace') handleDelete();
            if (e.key === 'd' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); handleDuplicate(); }
            if (e.key === 'Escape') setSelectedIdx(null);
            if (e.shiftKey) setAspectLock(true);
        };
        const onKeyUp = (e) => {
            if (!e.shiftKey) setAspectLock(false);
        };
        window.addEventListener('keydown', onKey);
        window.addEventListener('keyup', onKeyUp);
        return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); };
    }, [undo, redo, selectedIdx, slots]);

    // ── Coordinate helpers ───────────────────────────────────────────────────

    const getCanvasPos = (e) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        // Account for CSS scaling (canvas logical px vs display px)
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY,
        };
    };

    const slotPx = (slot) => ({
        px: slot.x * imgSize.w,
        py: slot.y * imgSize.h,
        pw: slot.width * imgSize.w,
        ph: slot.height * imgSize.h,
    });

    const snapPx = (v, axis) => {
        const gridPx = (axis === 'x' ? imgSize.w : imgSize.h) / SNAP_DIVISIONS;
        return snap(v, gridPx, snapEnabled);
    };

    // ── Hit testing ──────────────────────────────────────────────────────────

    const hitTestCanvas = (pos) => {
        // Check handles first (selected slot only)
        if (selectedIdx !== null && slots[selectedIdx]) {
            const { px, py, pw, ph } = slotPx(slots[selectedIdx]);
            const handles = getHandles(px, py, pw, ph);
            for (const [key, [hx, hy]] of Object.entries(handles)) {
                if (hitHandle(pos.x, pos.y, hx, hy)) {
                    return { type: 'handle', handleKey: key, slotIdx: selectedIdx };
                }
            }
        }
        // Check slot bodies (reverse order — top slot wins)
        for (let i = slots.length - 1; i >= 0; i--) {
            const { px, py, pw, ph } = slotPx(slots[i]);
            if (pos.x >= px && pos.x <= px + pw && pos.y >= py && pos.y <= py + ph) {
                return { type: 'slot', slotIdx: i };
            }
        }
        return { type: 'canvas' };
    };

    // ── Mouse events ─────────────────────────────────────────────────────────

    const handleMouseDown = (e) => {
        const pos = getCanvasPos(e);
        const hit = hitTestCanvas(pos);

        if (hit.type === 'handle') {
            setSelectedIdx(hit.slotIdx);
            setMode('resize');
            setResizeHandle(hit.handleKey);
            setDragStart(pos);
            setSlotAtDragStart({ ...slots[hit.slotIdx] });

        } else if (hit.type === 'slot') {
            setSelectedIdx(hit.slotIdx);
            setMode('move');
            setDragStart(pos);
            setSlotAtDragStart({ ...slots[hit.slotIdx] });

        } else {
            // Draw new slot
            setSelectedIdx(null);
            setMode('draw');
            drawStartRef.current = pos;
            drawCurrentRef.current = pos;
            setDrawStart(pos);
            setDrawCurrent(pos);
        }
    };

    const handleMouseMove = (e) => {
        const mode = interactModeRef.current;
        if (!mode) return;
        const pos = getCanvasPos(e);

        if (mode === 'draw') {
            drawCurrentRef.current = pos;
            setDrawCurrent({ ...pos });

        } else if (mode === 'move') {
            const dx = pos.x - dragStart.x;
            const dy = pos.y - dragStart.y;
            const s = slotAtDragStart;

            let nx = s.x * imgSize.w + dx;
            let ny = s.y * imgSize.h + dy;
            const pw = s.width * imgSize.w;
            const ph = s.height * imgSize.h;

            // Clamp inside canvas
            nx = Math.max(0, Math.min(nx, imgSize.w - pw));
            ny = Math.max(0, Math.min(ny, imgSize.h - ph));

            // Snap
            nx = snapPx(nx, 'x');
            ny = snapPx(ny, 'y');

            const updated = slots.map((sl, i) => i !== selectedIdx ? sl : {
                ...sl,
                x: parseFloat((nx / imgSize.w).toFixed(4)),
                y: parseFloat((ny / imgSize.h).toFixed(4)),
            });
            onSlotsChange(updated); // live update without history commit

        } else if (mode === 'resize') {
            const s = slotAtDragStart;
            const dx = pos.x - dragStart.x;
            const dy = pos.y - dragStart.y;

            let px = s.x * imgSize.w;
            let py = s.y * imgSize.h;
            let pw = s.width * imgSize.w;
            let ph = s.height * imgSize.h;
            const origAspect = pw / ph;

            const h = resizeHandle;

            if (h.includes('r')) pw = Math.max(20, snapPx(pw + dx, 'x'));
            if (h.includes('b')) ph = Math.max(20, snapPx(ph + dy, 'y'));
            if (h.includes('l')) {
                const newW = Math.max(20, snapPx(pw - dx, 'x'));
                px += pw - newW; pw = newW;
            }
            if (h.includes('t')) {
                const newH = Math.max(20, snapPx(ph - dy, 'y'));
                py += ph - newH; ph = newH;
            }

            // Aspect lock (Shift key)
            if (aspectLock) {
                if (h.includes('r') || h.includes('l')) ph = pw / origAspect;
                else pw = ph * origAspect;
            }

            const updated = slots.map((sl, i) => i !== selectedIdx ? sl : {
                ...sl,
                x: parseFloat(Math.max(0, px / imgSize.w).toFixed(4)),
                y: parseFloat(Math.max(0, py / imgSize.h).toFixed(4)),
                width: parseFloat(Math.min(1, pw / imgSize.w).toFixed(4)),
                height: parseFloat(Math.min(1, ph / imgSize.h).toFixed(4)),
            });
            onSlotsChange(updated);
        }
    };

    const handleMouseUp = () => {
        const mode = interactModeRef.current;
        if (mode === 'draw') {
            finishDraw();
        } else if (mode === 'move' || mode === 'resize') {
            // Commit to history on mouse up
            pushHistory(slotsRef.current);
        }
        setMode(null);
        setDragStart(null);
        setSlotAtDragStart(null);
        setResizeHandle(null);
        drawStartRef.current = null;
        drawCurrentRef.current = null;
        setDrawStart(null);
        setDrawCurrent(null);
    };

    const finishDraw = () => {
        const start = drawStartRef.current;
        const current = drawCurrentRef.current;
        if (!start || !current) return;
        const px = Math.min(start.x, current.x);
        const py = Math.min(start.y, current.y);
        let pw = Math.abs(current.x - start.x);
        let ph = Math.abs(current.y - start.y);

        if (pw < 15 || ph < 15) return;

        // Aspect lock while drawing (Shift)
        if (aspectLock) { const s = Math.max(pw, ph); pw = s; ph = s; }

        const newSlot = {
            slot_index: slotsRef.current.length,
            shape_type: activeTool,
            x: parseFloat((snapPx(px, 'x') / imgSize.w).toFixed(4)),
            y: parseFloat((snapPx(py, 'y') / imgSize.h).toFixed(4)),
            width: parseFloat((snapPx(pw, 'x') / imgSize.w).toFixed(4)),
            height: parseFloat((snapPx(ph, 'y') / imgSize.h).toFixed(4)),
            radius: activeTool === 'rounded_rect' ? 0.1 : 0,
        };

        const updated = [...slotsRef.current, newSlot];
        commitSlots(updated);
        setSelectedIdx(updated.length - 1);
    };

    // ── Cursor style ─────────────────────────────────────────────────────────

    const getCursor = (e) => {
        if (!canvasRef.current || imgSize.w === 0) return 'crosshair';
        const pos = getCanvasPos(e);
        const hit = hitTestCanvas(pos);
        if (hit.type === 'handle') {
            const cursors = {
                tl: 'nw-resize', tr: 'ne-resize', bl: 'sw-resize', br: 'se-resize',
                tc: 'n-resize', bc: 's-resize', ml: 'w-resize', mr: 'e-resize',
            };
            return cursors[hit.handleKey] || 'pointer';
        }
        if (hit.type === 'slot') return 'move';
        return 'crosshair';
    };

    // ── Slot actions ─────────────────────────────────────────────────────────

    const handleDelete = useCallback(() => {
        if (selectedIdx === null) return;
        const updated = slots
            .filter((_, i) => i !== selectedIdx)
            .map((s, i) => ({ ...s, slot_index: i }));
        commitSlots(updated);
        setSelectedIdx(null);
    }, [selectedIdx, slots, commitSlots]);

    const handleDuplicate = useCallback(() => {
        if (selectedIdx === null) return;
        const original = slots[selectedIdx];
        const copy = {
            ...original,
            slot_index: slots.length,
            x: Math.min(0.9, original.x + 0.03),
            y: Math.min(0.9, original.y + 0.03),
        };
        const updated = [...slots, copy];
        commitSlots(updated);
        setSelectedIdx(updated.length - 1);
    }, [selectedIdx, slots, commitSlots]);

    const handleReorder = useCallback((fromIdx, toIdx) => {
        if (fromIdx === toIdx) return;
        const updated = [...slots];
        const [moved] = updated.splice(fromIdx, 1);
        updated.splice(toIdx, 0, moved);
        const reindexed = updated.map((s, i) => ({ ...s, slot_index: i }));
        commitSlots(reindexed);
        setSelectedIdx(toIdx);
    }, [slots, commitSlots]);

    // ── Align tools ──────────────────────────────────────────────────────────

    const align = useCallback((direction) => {
        if (selectedIdx === null) return;
        const s = slots[selectedIdx];
        const pw = s.width;
        const ph = s.height;
        let nx = s.x, ny = s.y;

        if (direction === 'left') nx = 0;
        if (direction === 'right') nx = 1 - pw;
        if (direction === 'center-h') nx = (1 - pw) / 2;
        if (direction === 'top') ny = 0;
        if (direction === 'bottom') ny = 1 - ph;
        if (direction === 'center-v') ny = (1 - ph) / 2;
        if (direction === 'center') { nx = (1 - pw) / 2; ny = (1 - ph) / 2; }

        const updated = slots.map((sl, i) => i !== selectedIdx
            ? sl
            : { ...sl, x: parseFloat(nx.toFixed(4)), y: parseFloat(ny.toFixed(4)) }
        );
        commitSlots(updated);
    }, [selectedIdx, slots, commitSlots]);

    // ── Fine-tune sync ───────────────────────────────────────────────────────

    useEffect(() => {
        if (selectedIdx === null || !slots[selectedIdx]) {
            setFineX(''); setFineY(''); setFineW(''); setFineH(''); setFineR('');
            return;
        }
        const s = slots[selectedIdx];
        setFineX(pct(s.x));
        setFineY(pct(s.y));
        setFineW(pct(s.width));
        setFineH(pct(s.height));
        setFineR(pct(s.radius || 0));
    }, [selectedIdx, slots]);

    const applyFineTune = () => {
        if (selectedIdx === null) return;
        const updated = slots.map((s, i) => i !== selectedIdx ? s : {
            ...s,
            x: fromPct(fineX),
            y: fromPct(fineY),
            width: fromPct(fineW),
            height: fromPct(fineH),
            radius: fromPct(fineR),
        });
        commitSlots(updated);
    };

    // ── Zoom ─────────────────────────────────────────────────────────────────

    const handleWheel = (e) => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        setZoom(z => Math.min(3, Math.max(0.5, z - e.deltaY * 0.001)));
    };

    // ── Draw canvas ──────────────────────────────────────────────────────────

    const drawShape = (ctx, type, px, py, pw, ph, radius = 0) => {
        ctx.beginPath();
        if (type === 'circle') {
            ctx.ellipse(px + pw / 2, py + ph / 2, pw / 2, ph / 2, 0, 0, Math.PI * 2);
        } else if (type === 'rounded_rect') {
            const r = Math.min(radius * Math.min(pw, ph), pw / 2, ph / 2);
            ctx.roundRect(px, py, pw, ph, r);
        } else {
            ctx.rect(px, py, pw, ph);
        }
    };

    const redraw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || imgSize.w === 0) return;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Template image
        if (imgRef.current?.complete && imgRef.current.naturalWidth) {
            ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height);
        }

        // Snap grid overlay (subtle)
        if (snapEnabled) {
            const gx = imgSize.w / SNAP_DIVISIONS;
            const gy = imgSize.h / SNAP_DIVISIONS;
            ctx.strokeStyle = 'rgba(124,58,237,0.08)';
            ctx.lineWidth = 0.5;
            for (let x = gx; x < imgSize.w; x += gx) {
                ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, imgSize.h); ctx.stroke();
            }
            for (let y = gy; y < imgSize.h; y += gy) {
                ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(imgSize.w, y); ctx.stroke();
            }
        }

        // Draw slots
        slots.forEach((slot, idx) => {
            const color = COLORS[idx % COLORS.length];
            const { px, py, pw, ph } = slotPx(slot);
            const isSel = idx === selectedIdx;

            // Photo preview fill
            if (showPreview && sampleRef.current?.complete) {
                ctx.save();
                drawShape(ctx, slot.shape_type, px, py, pw, ph, slot.radius);
                ctx.clip();
                const iw = sampleRef.current.naturalWidth;
                const ih = sampleRef.current.naturalHeight;
                const scale = Math.max(pw / iw, ph / ih);
                ctx.drawImage(sampleRef.current,
                    px + (pw - iw * scale) / 2, py + (ph - ih * scale) / 2,
                    iw * scale, ih * scale
                );
                ctx.restore();
            } else {
                drawShape(ctx, slot.shape_type, px, py, pw, ph, slot.radius);
                ctx.fillStyle = `${color}30`;
                ctx.fill();
            }

            // Border
            drawShape(ctx, slot.shape_type, px, py, pw, ph, slot.radius);
            ctx.strokeStyle = isSel ? color : `${color}90`;
            ctx.lineWidth = isSel ? 2.5 : 1.5;
            ctx.setLineDash(isSel ? [] : [5, 4]);
            ctx.stroke();
            ctx.setLineDash([]);

            // Label
            ctx.save();
            ctx.font = `bold ${Math.max(11, Math.min(14, pw * 0.12))}px Outfit, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillText(`Slot ${idx + 1}`, px + pw / 2 + 1, py + 7);
            ctx.fillStyle = 'white';
            ctx.fillText(`Slot ${idx + 1}`, px + pw / 2, py + 6);
            ctx.restore();

            // Resize handles (selected only)
            if (isSel) {
                const handles = getHandles(px, py, pw, ph);
                Object.values(handles).forEach(([hx, hy]) => {
                    ctx.beginPath();
                    ctx.arc(hx, hy, HANDLE_SIZE / 2, 0, Math.PI * 2);
                    ctx.fillStyle = color;
                    ctx.fill();
                    ctx.strokeStyle = 'white';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                });
                // Selection glow
                drawShape(ctx, slot.shape_type, px - 1, py - 1, pw + 2, ph + 2, slot.radius);
                ctx.strokeStyle = `${color}40`;
                ctx.lineWidth = 6;
                ctx.stroke();
            }
        });

        // In-progress draw ghost
        if (interactMode === 'draw' && drawStart && drawCurrent) {
            const px = Math.min(drawStart.x, drawCurrent.x);
            const py = Math.min(drawStart.y, drawCurrent.y);
            let pw = Math.abs(drawCurrent.x - drawStart.x);
            let ph = Math.abs(drawCurrent.y - drawStart.y);
            if (aspectLock) { const s = Math.max(pw, ph); pw = s; ph = s; }

            ctx.fillStyle = 'rgba(124,58,237,0.12)';
            ctx.strokeStyle = '#7c3aed';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 3]);
            drawShape(ctx, activeTool, px, py, pw, ph, 0.1);
            ctx.fill(); ctx.stroke();
            ctx.setLineDash([]);

            // Dimensions tooltip
            const wPct = Math.round((pw / imgSize.w) * 100);
            const hPct = Math.round((ph / imgSize.h) * 100);
            ctx.fillStyle = 'rgba(124,58,237,0.85)';
            ctx.beginPath();
            ctx.roundRect(px + pw + 6, py, 56, 22, 4);
            ctx.fill();
            ctx.fillStyle = 'white';
            ctx.font = 'bold 11px monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${wPct}×${hPct}%`, px + pw + 10, py + 11);
        }
    }, [slots, selectedIdx, showPreview, snapEnabled, imgSize, interactMode, drawStart, drawCurrent, activeTool, aspectLock]);

    useEffect(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(redraw);
        return () => cancelAnimationFrame(rafRef.current);
    }, [redraw]);

    // ── Cursor ───────────────────────────────────────────────────────────────

    const [cursor, setCursor] = useState('crosshair');
    const handleMouseMoveCursor = (e) => {
        if (!interactModeRef.current) {
            setCursor(getCursor(e));
        }
        handleMouseMove(e);
    };

    // ─── Render ──────────────────────────────────────────────────────────────

    return (
        <div className="flex h-full min-h-0 overflow-hidden">

            {/* ── LEFT: Canvas Area ── */}
            <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">

                {/* Floating toolbar */}
                <div className="flex items-center justify-center py-3 px-4 shrink-0 gap-2 flex-wrap">

                    {/* Shape tools */}
                    <div className="glass-strong rounded-2xl border border-white/10 p-1.5 flex items-center gap-1">
                        {[
                            { id: 'rectangle', icon: <Square size={14} />, label: 'Rect' },
                            { id: 'circle', icon: <Circle size={14} />, label: 'Circle' },
                            { id: 'rounded_rect', icon: <RectangleHorizontal size={14} />, label: 'Rounded' },
                        ].map(t => (
                            <button key={t.id} onClick={() => setActiveTool(t.id)}
                                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium
                            transition-all duration-200 ${activeTool === t.id
                                        ? 'bg-violet-600 text-white shadow-glow-sm'
                                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                                    }`}>
                                {t.icon}<span className="hidden sm:inline">{t.label}</span>
                            </button>
                        ))}
                    </div>

                    {/* Edit actions */}
                    <div className="glass-strong rounded-2xl border border-white/10 p-1.5 flex items-center gap-1">
                        <button onClick={handleDuplicate} disabled={selectedIdx === null}
                            title="Duplicate (Ctrl+D)"
                            className="p-2 rounded-xl text-gray-400 hover:text-violet-400 hover:bg-violet-500/10
                         disabled:opacity-30 transition-all">
                            <Copy size={14} />
                        </button>
                        <button onClick={handleDelete} disabled={selectedIdx === null}
                            title="Delete (Del)"
                            className="p-2 rounded-xl text-gray-400 hover:text-red-400 hover:bg-red-500/10
                         disabled:opacity-30 transition-all">
                            <Trash2 size={14} />
                        </button>
                    </div>

                    {/* Align tools */}
                    <div className="glass-strong rounded-2xl border border-white/10 p-1.5 flex items-center gap-1">
                        {[
                            { dir: 'left', icon: <AlignLeft size={13} />, title: 'Align Left' },
                            { dir: 'center-h', icon: <AlignCenter size={13} />, title: 'Align Center H' },
                            { dir: 'right', icon: <AlignRight size={13} />, title: 'Align Right' },
                            { dir: 'top', icon: <AlignStartVertical size={13} />, title: 'Align Top' },
                            { dir: 'center-v', icon: <AlignCenterVertical size={13} />, title: 'Align Center V' },
                            { dir: 'bottom', icon: <AlignEndVertical size={13} />, title: 'Align Bottom' },
                            { dir: 'center', icon: <AlignCenter size={13} className="rotate-45" />, title: 'Center Both' },
                        ].map(a => (
                            <button key={a.dir} onClick={() => align(a.dir)} disabled={selectedIdx === null}
                                title={a.title}
                                className="p-2 rounded-xl text-gray-400 hover:text-violet-400 hover:bg-violet-500/10
                           disabled:opacity-30 transition-all">
                                {a.icon}
                            </button>
                        ))}
                    </div>

                    {/* Toggles */}
                    <div className="glass-strong rounded-2xl border border-white/10 p-1.5 flex items-center gap-1">
                        <button onClick={() => setSnapEnabled(s => !s)} title="Toggle snap to grid"
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${snapEnabled ? 'bg-violet-600/30 text-violet-400 border border-violet-500/30' : 'text-gray-500 hover:text-white hover:bg-white/10'
                                }`}>
                            <Grid3x3 size={13} />
                            <span className="hidden sm:inline">Snap</span>
                        </button>
                        <button onClick={() => setAspectLock(a => !a)} title="Lock aspect ratio (or hold Shift)"
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${aspectLock ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-gray-500 hover:text-white hover:bg-white/10'
                                }`}>
                            <Lock size={13} />
                            <span className="hidden sm:inline">1:1</span>
                        </button>
                        <button onClick={() => setShowPreview(p => !p)} title="Toggle photo preview"
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${showPreview ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-gray-500 hover:text-white hover:bg-white/10'
                                }`}>
                            {showPreview ? <Eye size={13} /> : <EyeOff size={13} />}
                            <span className="hidden sm:inline">Preview</span>
                        </button>
                    </div>

                    {/* Undo/Redo */}
                    <div className="glass-strong rounded-2xl border border-white/10 p-1.5 flex items-center gap-1">
                        <button onClick={undo} disabled={historyIdx <= 0} title="Undo (Ctrl+Z)"
                            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-30 transition-all">
                            <Undo2 size={14} />
                        </button>
                        <button onClick={redo} disabled={historyIdx >= history.length - 1} title="Redo (Ctrl+Y)"
                            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-30 transition-all">
                            <Redo2 size={14} />
                        </button>
                    </div>

                    {/* Zoom */}
                    <div className="glass-strong rounded-2xl border border-white/10 p-1.5 flex items-center gap-1">
                        <button onClick={() => setZoom(z => Math.max(0.5, z - 0.25))}
                            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                            <ZoomOut size={14} />
                        </button>
                        <span className="text-gray-400 text-xs font-mono w-12 text-center">
                            {Math.round(zoom * 100)}%
                        </span>
                        <button onClick={() => setZoom(z => Math.min(3, z + 0.25))}
                            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                            <ZoomIn size={14} />
                        </button>
                    </div>
                </div>

                {/* Hint bar */}
                <div className="text-center pb-2 shrink-0 h-6">
                    <span className="text-gray-700 text-xs">
                        {interactMode === 'move' && '↔ Dragging slot'}
                        {interactMode === 'resize' && '⤡ Resizing — hold Shift to lock ratio'}
                        {interactMode === 'draw' && `Drawing ${activeTool.replace('_', ' ')} — hold Shift for 1:1`}
                        {!interactMode && selectedIdx !== null && 'Drag to move · Drag corners to resize · Del to delete'}
                        {!interactMode && selectedIdx === null && 'Click+drag on canvas to draw a slot · Ctrl+scroll to zoom'}
                    </span>
                </div>

                {/* Canvas scroll area */}
                <div
                    className="flex-1 overflow-auto min-h-0 px-4 pb-4"
                    onWheel={handleWheel}
                >
                    <div className="min-h-full flex items-start justify-center">
                        <div style={{
                            transform: `scale(${zoom})`,
                            transformOrigin: 'top center',
                            width: '100%',
                        }}>
                            <canvas
                                ref={canvasRef}
                                onMouseDown={handleMouseDown}
                                onMouseMove={handleMouseMoveCursor}
                                onMouseUp={handleMouseUp}
                                onMouseLeave={() => { if (interactModeRef.current) handleMouseUp(); setCursor('crosshair'); }}
                                className="block rounded-2xl border border-white/[0.06] shadow-card max-w-full mx-auto"
                                style={{
                                    cursor,
                                    touchAction: 'none',
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* ── RIGHT: Sidebar ── */}
            <div className="w-72 shrink-0 glass-strong border-l border-white/[0.06] flex flex-col overflow-hidden">

                {/* Slot list with drag-to-reorder */}
                <div className="p-4 border-b border-white/[0.06] shrink-0">
                    <div className="flex items-center justify-between mb-3">
                        <p className="text-gray-500 text-xs font-semibold uppercase tracking-wider">
                            Slots ({slots.length})
                        </p>
                        {slots.length > 1 && (
                            <span className="text-gray-700 text-xs">drag to reorder</span>
                        )}
                    </div>

                    {slots.length === 0 ? (
                        <p className="text-gray-700 text-xs leading-relaxed">
                            Select a tool and draw on the canvas.
                        </p>
                    ) : (
                        <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto pr-1">
                            {slots.map((s, idx) => (
                                <div key={idx}
                                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm
                              cursor-pointer transition-all duration-200 border group ${selectedIdx === idx
                                            ? 'bg-violet-500/15 border-violet-500/40 text-violet-300'
                                            : 'border-transparent hover:bg-white/[0.04] text-gray-300 hover:border-white/10'
                                        }`}
                                    onClick={() => setSelectedIdx(idx === selectedIdx ? null : idx)}
                                >
                                    <GripVertical size={12} className="text-gray-700 group-hover:text-gray-500 shrink-0" />
                                    <span className="w-2.5 h-2.5 rounded-full shrink-0"
                                        style={{ background: COLORS[idx % COLORS.length] }} />
                                    <span className="font-medium flex-1">Slot {idx + 1}</span>
                                    <span className="text-gray-600 text-xs capitalize">
                                        {s.shape_type === 'rounded_rect' ? 'rounded' : s.shape_type}
                                    </span>
                                    {/* Reorder arrows */}
                                    <div className="flex flex-col opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={e => { e.stopPropagation(); handleReorder(idx, idx - 1); }}
                                            disabled={idx === 0}
                                            className="text-gray-600 hover:text-white disabled:opacity-20 leading-none text-xs">
                                            ▲
                                        </button>
                                        <button onClick={e => { e.stopPropagation(); handleReorder(idx, idx + 1); }}
                                            disabled={idx === slots.length - 1}
                                            className="text-gray-600 hover:text-white disabled:opacity-20 leading-none text-xs">
                                            ▼
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Fine-tune panel */}
                <div className="flex-1 overflow-y-auto p-4">
                    {selectedIdx === null || !slots[selectedIdx] ? (
                        <div className="flex flex-col items-center justify-center h-full text-center pb-8">
                            <div className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/[0.06]
                              flex items-center justify-center mb-3">
                                <MousePointer2 size={18} className="text-gray-700" />
                            </div>
                            <p className="text-gray-600 text-sm">
                                Click a slot on the canvas to select and fine-tune it
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider">
                                Fine-tune — Slot {selectedIdx + 1}
                            </p>

                            {/* Position */}
                            <div>
                                <p className="text-gray-600 text-xs mb-2">Position</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {[{ label: 'X %', val: fineX, set: setFineX }, { label: 'Y %', val: fineY, set: setFineY }].map(f => (
                                        <div key={f.label}>
                                            <label className="text-gray-500 text-xs block mb-1">{f.label}</label>
                                            <input type="number" min="0" max="100" step="0.5"
                                                value={f.val} onChange={e => f.set(e.target.value)}
                                                onKeyDown={e => e.key === 'Enter' && applyFineTune()}
                                                className="w-full bg-white/[0.05] border border-white/10 text-white rounded-xl
                                   px-3 py-3 text-sm outline-none text-center
                                   focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20
                                   transition-all [appearance:textfield]
                                   [&::-webkit-inner-spin-button]:appearance-none" />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Size */}
                            <div>
                                <p className="text-gray-600 text-xs mb-2">Size</p>
                                <div className="grid grid-cols-2 gap-2">
                                    {[{ label: 'W %', val: fineW, set: setFineW }, { label: 'H %', val: fineH, set: setFineH }].map(f => (
                                        <div key={f.label}>
                                            <label className="text-gray-500 text-xs block mb-1">{f.label}</label>
                                            <input type="number" min="0.1" max="100" step="0.5"
                                                value={f.val} onChange={e => f.set(e.target.value)}
                                                onKeyDown={e => e.key === 'Enter' && applyFineTune()}
                                                className="w-full bg-white/[0.05] border border-white/10 text-white rounded-xl
                                   px-3 py-3 text-sm outline-none text-center
                                   focus:border-violet-500/60 focus:ring-2 focus:ring-violet-500/20
                                   transition-all [appearance:textfield]
                                   [&::-webkit-inner-spin-button]:appearance-none" />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Radius — rounded_rect only */}
                            {slots[selectedIdx]?.shape_type === 'rounded_rect' && (
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-gray-600 text-xs">Corner Radius</p>
                                        <span className="text-violet-400 text-xs font-mono">{fineR}%</span>
                                    </div>
                                    <input type="range" min="0" max="50" step="1"
                                        value={fineR} onChange={e => setFineR(e.target.value)}
                                        className="w-full accent-violet-500 mb-2 cursor-pointer" />
                                    <input type="number" min="0" max="50" step="1"
                                        value={fineR} onChange={e => setFineR(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && applyFineTune()}
                                        className="w-full bg-white/[0.05] border border-white/10 text-white rounded-xl
                               px-3 py-3 text-sm outline-none text-center
                               focus:border-violet-500/60 transition-all
                               [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
                                </div>
                            )}

                            {/* Apply */}
                            <button onClick={applyFineTune}
                                className="w-full bg-gradient-to-r from-violet-600 to-indigo-600
                           hover:from-violet-500 hover:to-indigo-500 text-white
                           text-sm font-semibold py-3 rounded-xl shadow-glow-sm
                           hover:shadow-glow transition-all active:scale-95
                           flex items-center justify-center gap-2">
                                <Check size={14} /> Apply Changes
                            </button>

                            {/* Duplicate + Delete */}
                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={handleDuplicate}
                                    className="flex items-center justify-center gap-1.5
                             border border-violet-500/20 hover:border-violet-500/50
                             hover:bg-violet-500/10 text-violet-400 text-xs
                             font-medium py-2.5 rounded-xl transition-all active:scale-95">
                                    <Copy size={12} /> Duplicate
                                </button>
                                <button onClick={handleDelete}
                                    className="flex items-center justify-center gap-1.5
                             border border-red-500/20 hover:border-red-500/50
                             hover:bg-red-500/10 text-red-500 text-xs
                             font-medium py-2.5 rounded-xl transition-all active:scale-95">
                                    <Trash2 size={12} /> Delete
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Keyboard shortcuts footer */}
                <div className="p-3 border-t border-white/[0.06] shrink-0">
                    <p className="text-gray-700 text-xs leading-relaxed space-y-0.5">
                        <span className="block"><kbd className="font-mono">Ctrl+Z</kbd> Undo · <kbd className="font-mono">Ctrl+Y</kbd> Redo</span>
                        <span className="block"><kbd className="font-mono">Del</kbd> Delete · <kbd className="font-mono">Ctrl+D</kbd> Duplicate</span>
                        <span className="block"><kbd className="font-mono">Shift</kbd> Lock ratio · <kbd className="font-mono">Esc</kbd> Deselect</span>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ShapeSlotDefiner;
