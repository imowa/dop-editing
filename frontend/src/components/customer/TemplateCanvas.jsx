import { useEffect, useRef, useState, useCallback } from 'react';
import { Stage, Layer, Image as KonvaImage, Rect, Shape, Group, Text } from 'react-konva';

// ─── Math helpers ──────────────────────────────────────────────────────────

const coverFit = (imgW, imgH, slotW, slotH, extraScale = 1) => {
    const baseScale = Math.max(slotW / imgW, slotH / imgH) * extraScale;
    const scaledW = imgW * baseScale;
    const scaledH = imgH * baseScale;
    const baseX = (slotW - scaledW) / 2;
    const baseY = (slotH - scaledH) / 2;
    return { baseScale, scaledW, scaledH, baseX, baseY };
};

const pinchDist = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
};

const makeClipFunc = (slot, x, y, w, h) => (ctx) => {
    ctx.beginPath();
    if (slot.shape_type === 'circle') {
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else if (slot.shape_type === 'rounded_rect') {
        const r = Math.min((slot.radius || 0.1) * Math.min(w, h), w / 2, h / 2);
        ctx.roundRect(x, y, w, h, r);
    } else {
        ctx.rect(x, y, w, h);
    }
    ctx.closePath();
};

const SlotToolbar = ({ slot, slotPxBounds, canvasRect, onFit, onDone, onRemove }) => {
    if (!slotPxBounds || !canvasRect) return null;

    const { x, y, w } = slotPxBounds;

    // Convert canvas px → screen px (account for canvas CSS scaling)
    const scaleX = canvasRect.width / (slot._canvasW || canvasRect.width);
    const scaleY = canvasRect.height / (slot._canvasH || canvasRect.height);

    const screenX = canvasRect.left + x * scaleX;
    const screenY = canvasRect.top + y * scaleY;
    const screenW = w * scaleX;

    // Clamp toolbar position so it stays on screen
    const TOOLBAR_W = 200;
    const TOOLBAR_H = 44;

    const clampedX = Math.min(
        window.innerWidth - TOOLBAR_W - 8,
        Math.max(8, screenX + screenW / 2 - TOOLBAR_W / 2)
    );
    const clampedY = Math.max(
        8, // never above viewport
        Math.min(
            window.innerHeight - TOOLBAR_H - 8, // never below viewport
            screenY - TOOLBAR_H - 6 // 6px gap above slot
        )
    );

    return (
        <div
            style={{
                position: 'fixed',
                left: clampedX,
                top: clampedY,
                zIndex: 50,
                pointerEvents: 'all',
            }}
            className="flex items-center justify-center animate-fade-in-up origin-bottom"
        >
            <div className="glass-ultra rounded-full border border-white/10
                    shadow-card p-1.5 flex items-center gap-1 backdrop-blur-3xl">
                {/* Reset position */}
                <button onClick={onFit}
                    className="flex items-center gap-1.5 text-xs font-semibold text-text-muted
                   hover:text-white px-4 py-2.5 rounded-full
                   hover:bg-white/10 transition-all active:scale-95 group">
                    <span className="text-lg leading-none transition-transform group-hover:rotate-90">⊡</span>
                    Reset
                </button>

                <div className="w-px h-5 bg-white/10 mx-1" />

                {/* Remove photo */}
                <button onClick={onRemove}
                    className="flex items-center gap-1.5 text-xs font-semibold text-red-400
                   hover:text-red-300 px-4 py-2.5 rounded-full
                   hover:bg-red-500/10 transition-all active:scale-95 group">
                    <span className="text-lg leading-none transition-transform group-hover:rotate-90">✕</span>
                    Remove
                </button>

                <div className="w-px h-5 bg-white/10 mx-1" />

                {/* Tap outside or this to close */}
                <button onClick={onDone}
                    className="flex items-center justify-center w-10 h-10 bg-accent hover:bg-accent-light text-white
                   rounded-full transition-all active:scale-95 font-medium shadow-glow hover:shadow-glow-lg ml-1">
                    ✓
                </button>
            </div>
        </div>
    );
};

// ─── Main Component ────────────────────────────────────────────────────────

const TemplateCanvas = ({
    overlayFilename,
    slots,
    bgColor,
    selectedPhoto,
    placedPhotos,
    flashSlot,
    replacingSlot,
    onSlotClick,
    onRemovePhoto,
    onDownloadReady,
    forwardedRef,       // Support EditorPage ref
}) => {
    const containerRef = useRef(null);
    const internalStageRef = useRef(null);
    const stageRef = forwardedRef || internalStageRef;
    const [size, setSize] = useState({ w: 800, h: 600 });
    const [overlayImg, setOverlayImg] = useState(null);
    const [loadedImgs, setLoadedImgs] = useState({});
    const [photoOffsets, setPhotoOffsets] = useState({});
    const [photoScales, setPhotoScales] = useState({});
    const [activeSlot, setActiveSlot] = useState(null);
    const [canvasRect, setCanvasRect] = useState(null);
    const [isDownloading, setIsDownloading] = useState(false);
    const dragMovedRef = useRef(false);
    const lastPinchDistRef = useRef(null);

    // ── Load overlay ────────────────────────────────────────────────────────
    useEffect(() => {
        if (!overlayFilename) return;
        const img = new window.Image();
        img.crossOrigin = 'anonymous';
        img.src = `/uploads/templates/${overlayFilename}`;
        img.onload = () => {
            setOverlayImg(img);
            if (containerRef.current) {
                const w = containerRef.current.offsetWidth || 800;
                const h = w * (img.naturalHeight / img.naturalWidth);
                setSize({ w: Math.round(w), h: Math.round(h) });
            }
        };
    }, [overlayFilename]);

    // ── Update canvas rect for toolbar positioning ──────────────────────────
    useEffect(() => {
        const update = () => {
            const canvas = stageRef.current?.container?.();
            if (canvas) setCanvasRect(canvas.getBoundingClientRect());
        };
        update();

        window.addEventListener('resize', update);
        window.addEventListener('scroll', update);

        // Also listen on the container div itself
        const container = containerRef.current;
        if (container) container.addEventListener('scroll', update);

        // Listen on any parent with overflow scroll
        let el = container?.parentElement;
        const parents = [];
        while (el) {
            el.addEventListener('scroll', update);
            parents.push(el);
            el = el.parentElement;
        }

        return () => {
            window.removeEventListener('resize', update);
            window.removeEventListener('scroll', update);
            if (container) container.removeEventListener('scroll', update);
            parents.forEach(p => p.removeEventListener('scroll', update));
        };
    }, [size]);

    // ── Global click listener to close toolbar ──────────────────────────────
    useEffect(() => {
        const handleOutsideClick = (e) => {
            const canvas = stageRef.current?.container?.();
            if (canvas && !canvas.contains(e.target)) {
                setActiveSlot(null);
            }
        };
        window.addEventListener('mousedown', handleOutsideClick);
        window.addEventListener('touchstart', handleOutsideClick);
        return () => {
            window.removeEventListener('mousedown', handleOutsideClick);
            window.removeEventListener('touchstart', handleOutsideClick);
        };
    }, []);

    // ── Pulse Animation for empty slots when photo selected ─────────────────
    const animRef = useRef(null);
    const pulseRef = useRef(0);

    useEffect(() => {
        if (!stageRef.current) return;

        if (selectedPhoto) {
            // Start pulse animation
            const anim = new window.Konva.Animation((frame) => {
                pulseRef.current = Math.sin(frame.time * 0.004) * 0.5 + 0.5; // 0 to 1
                stageRef.current?.getLayers()[1]?.batchDraw();
            }, stageRef.current.getLayers()[1]);
            anim.start();
            animRef.current = anim;
        } else {
            animRef.current?.stop();
            animRef.current = null;
            pulseRef.current = 0;
            // Force one final redraw to clear pulse
            stageRef.current?.getLayers()[1]?.batchDraw();
        }

        return () => { animRef.current?.stop(); };
    }, [selectedPhoto]);

    // ── Load placed photos ──────────────────────────────────────────────────
    useEffect(() => {
        slots.forEach((_, idx) => {
            const url = placedPhotos[idx];
            if (url && !loadedImgs[idx]) {
                const img = new window.Image();
                img.crossOrigin = 'anonymous';
                img.src = url;
                img.onload = () => {
                    setLoadedImgs(prev => ({ ...prev, [idx]: img }));
                    setPhotoOffsets(prev => ({ ...prev, [idx]: { dx: 0, dy: 0 } }));
                    setPhotoScales(prev => ({ ...prev, [idx]: 1 }));
                };
            }
            if (!url && loadedImgs[idx]) {
                setLoadedImgs(prev => { const n = { ...prev }; delete n[idx]; return n; });
                setPhotoOffsets(prev => { const n = { ...prev }; delete n[idx]; return n; });
                setPhotoScales(prev => { const n = { ...prev }; delete n[idx]; return n; });
            }
        });
    }, [placedPhotos, slots]);

    // ── Slot pixel bounds ───────────────────────────────────────────────────
    const slotPx = (slot) => ({
        x: slot.x * size.w,
        y: slot.y * size.h,
        w: slot.width * size.w,
        h: slot.height * size.h,
    });

    // ── Photo render params ─────────────────────────────────────────────────
    const getPhotoParams = (idx, slot) => {
        const img = loadedImgs[idx];
        if (!img) return null;
        const { x, y, w, h } = slotPx(slot);
        const scale = photoScales[idx] || 1;
        const offset = photoOffsets[idx] || { dx: 0, dy: 0 };
        const { scaledW, scaledH, baseX, baseY } = coverFit(
            img.naturalWidth, img.naturalHeight, w, h, scale
        );
        const clampedDx = Math.min(-baseX, Math.max(-baseX - (scaledW - w), offset.dx));
        const clampedDy = Math.min(-baseY, Math.max(-baseY - (scaledH - h), offset.dy));
        return {
            x: x + baseX + clampedDx,
            y: y + baseY + clampedDy,
            width: scaledW, height: scaledH,
            slotX: x, slotY: y, slotW: w, slotH: h,
            scaledW, scaledH, baseX, baseY,
        };
    };

    // ── Touch pinch zoom ────────────────────────────────────────────────────
    const handleTouchMove = useCallback((e, slotIdx) => {
        const touches = e.evt?.touches;
        if (!touches) return;

        if (touches.length === 2) {
            // Pinch zoom
            const dist = pinchDist(touches);
            if (lastPinchDistRef.current) {
                const ratio = dist / lastPinchDistRef.current;
                setPhotoScales(prev => {
                    const cur = prev[slotIdx] || 1;
                    // Clamp scale between 1x and 4x
                    const next = Math.min(4, Math.max(1, cur * ratio));
                    return { ...prev, [slotIdx]: next };
                });
            }
            lastPinchDistRef.current = dist;
        } else if (touches.length === 0) {
            lastPinchDistRef.current = null;
        }
    }, []);

    // ── Slot click handler ──────────────────────────────────────────────────
    const handleShapeClick = useCallback((idx) => {
        if (dragMovedRef.current) {
            dragMovedRef.current = false;
            return; // was a drag, ignore click
        }

        if (activeSlot === idx) {
            // Deactivate
            setActiveSlot(null);
            onSlotClick(idx);
            return;
        }

        if (placedPhotos[idx] && selectedPhoto) {
            // Replace photo
            onSlotClick(idx);
            return;
        }

        if (placedPhotos[idx]) {
            // Activate for toolbar
            setActiveSlot(idx);
            return;
        }

        // Empty slot — place photo
        onSlotClick(idx);
    }, [activeSlot, placedPhotos, selectedPhoto, onSlotClick]);

    // ── Reset photo to cover-fit center ────────────────────────────────────
    const handleFitReset = useCallback((idx) => {
        setPhotoOffsets(prev => ({ ...prev, [idx]: { dx: 0, dy: 0 } }));
        setPhotoScales(prev => ({ ...prev, [idx]: 1 }));
    }, []);

    // ── Download ────────────────────────────────────────────────────────────
    useEffect(() => {
        onDownloadReady?.(() => {
            // 1. Deactivate any active slot
            setActiveSlot(null);

            // 2. Enter download mode — hides all slot UI
            setIsDownloading(true);

            // 3. Wait for React to re-render with clean canvas
            setTimeout(() => {
                const uri = stageRef.current?.toDataURL({
                    pixelRatio: 2,
                    mimeType: 'image/jpeg',
                    quality: 0.95,
                });

                // 4. Exit download mode — restore slot UI
                setIsDownloading(false);

                // 5. Trigger file download
                if (!uri) return;
                const a = document.createElement('a');
                a.href = uri;
                a.download = 'photo-studio.jpg';
                a.click();
            }, 100); // 100ms gives React time to re-render
        });
    }, [onDownloadReady]);

    // ── Dismiss active slot when clicking outside ───────────────────────────
    const handleStageClick = useCallback((e) => {
        // Only clear activeSlot if clicking TRUE background
        // (not a shape that already handled the click)
        const className = e.target.getClassName?.();
        if (className === 'Rect' && !e.target.hasName?.('slot')) {
            setActiveSlot(null);
        }
    }, []);

    // ─── Render ─────────────────────────────────────────────────────────────

    // Active slot bounds for toolbar
    const activeSlotData = activeSlot !== null ? slots[activeSlot] : null;
    const activeSlotPx = activeSlotData
        ? { ...slotPx(activeSlotData), _canvasW: size.w, _canvasH: size.h }
        : null;

    return (
        <div ref={containerRef}
            className="relative w-full h-full flex items-start justify-center p-4 overflow-auto">

            {/* Floating toolbar — HTML overlay, outside Konva */}
            {activeSlot !== null && activeSlotPx && (
                <SlotToolbar
                    slot={slots[activeSlot]}
                    slotPxBounds={activeSlotPx}
                    canvasRect={canvasRect}
                    onFit={() => handleFitReset(activeSlot)}
                    onRemove={() => { onRemovePhoto(activeSlot); setActiveSlot(null); }}
                    onDone={() => setActiveSlot(null)}
                />
            )}

            <Stage
                ref={stageRef}
                width={size.w}
                height={size.h}
                onClick={handleStageClick}
                onTap={handleStageClick}
                style={{ cursor: activeSlot !== null ? 'crosshair' : 'default' }}
            >
                {/* ── Layer 1: Background (no events) ── */}
                <Layer listening={false}>
                    <Rect x={0} y={0} width={size.w} height={size.h}
                        fill={bgColor || '#ffffff'} listening={false} />
                </Layer>

                {/* ── Layer 2: Photos + outlines ── */}
                <Layer>
                    {slots.map((slot, idx) => {
                        const { x, y, w, h } = slotPx(slot);
                        const params = getPhotoParams(idx, slot);
                        const isActive = activeSlot === idx;
                        const isFilled = !!placedPhotos[idx];
                        const isFlashing = flashSlot === idx;
                        const isReplacing = replacingSlot === idx;
                        const isSelected = !!selectedPhoto && !isFilled;

                        return (
                            <Group key={idx}>
                                {/* Hit area rect (always present, catches clicks on empty slots) */}
                                <Rect
                                    name="slot"
                                    x={x} y={y} width={w} height={h}
                                    fill="transparent"
                                    onClick={(e) => { e.cancelBubble = true; handleShapeClick(idx); }}
                                    onTap={(e) => { e.cancelBubble = true; handleShapeClick(idx); }}
                                />

                                {/* Clipped photo */}
                                {params && (
                                    <Group clipFunc={makeClipFunc(slot, x, y, w, h)}>
                                        <KonvaImage
                                            image={loadedImgs[idx]}
                                            x={params.x} y={params.y}
                                            width={params.width} height={params.height}

                                            // ── Konva built-in drag (handles mouse + touch + pointer capture) ──
                                            draggable={!!loadedImgs[idx]}

                                            dragBoundFunc={(pos) => {
                                                const minX = x - (params.scaledW - w);
                                                const maxX = x;
                                                const minY = y - (params.scaledH - h);
                                                const maxY = y;
                                                return {
                                                    x: Math.min(maxX, Math.max(minX, pos.x)),
                                                    y: Math.min(maxY, Math.max(minY, pos.y)),
                                                };
                                            }}

                                            onDragStart={() => {
                                                dragMovedRef.current = false;
                                            }}

                                            onDragMove={(e) => {
                                                dragMovedRef.current = true;
                                                const newX = e.target.x();
                                                const newY = e.target.y();
                                                setPhotoOffsets(prev => ({
                                                    ...prev,
                                                    [idx]: {
                                                        dx: newX - (x + params.baseX),
                                                        dy: newY - (y + params.baseY),
                                                    },
                                                }));
                                            }}

                                            onDragEnd={(e) => {
                                                const newX = e.target.x();
                                                const newY = e.target.y();
                                                setPhotoOffsets(prev => ({
                                                    ...prev,
                                                    [idx]: {
                                                        dx: newX - (x + params.baseX),
                                                        dy: newY - (y + params.baseY),
                                                    },
                                                }));
                                            }}

                                            onClick={(e) => {
                                                e.cancelBubble = true;
                                                if (dragMovedRef.current) return;
                                                setActiveSlot(prev => prev === idx ? null : idx);
                                                onSlotClick(idx);
                                            }}
                                            onTap={(e) => {
                                                e.cancelBubble = true;
                                                if (dragMovedRef.current) return;
                                                setActiveSlot(prev => prev === idx ? null : idx);
                                                onSlotClick(idx);
                                            }}

                                            onTouchMove={(e) => { handleTouchMove(e, idx); }}
                                            onTouchEnd={() => { lastPinchDistRef.current = null; }}

                                            onMouseEnter={(e) => {
                                                if (!!loadedImgs[idx]) {
                                                    e.target.getStage().container().style.cursor = 'grab';
                                                }
                                            }}
                                            onMouseLeave={(e) => {
                                                e.target.getStage().container().style.cursor = activeSlot !== null ? 'crosshair' : 'default';
                                            }}
                                        />
                                    </Group>
                                )}

                                {/* Slot outline (decorative only, no events) */}
                                <Shape
                                    listening={false}
                                    sceneFunc={(ctx) => {
                                        // ── If downloading — draw NOTHING (slot is invisible) ──
                                        if (isDownloading) return;

                                        ctx.beginPath();
                                        if (slot.shape_type === 'circle') {
                                            ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
                                        } else if (slot.shape_type === 'rounded_rect') {
                                            const r = Math.min((slot.radius || 0.1) * Math.min(w, h), w / 2, h / 2);
                                            ctx.roundRect(x, y, w, h, r);
                                        } else {
                                            ctx.rect(x, y, w, h);
                                        }

                                        // Border style
                                        if (isFlashing) {
                                            ctx.strokeStyle = '#34d399'; ctx.lineWidth = 4;
                                            ctx.fillStyle = 'rgba(52, 211, 153, 0.2)'; ctx.fill();
                                            ctx.setLineDash([]); ctx.stroke();
                                            
                                            // Add bright inner glow for flash
                                            ctx.shadowColor = '#34d399';
                                            ctx.shadowBlur = 20;
                                            ctx.stroke();
                                            ctx.shadowBlur = 0;
                                        } else if (isActive) {
                                            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3;
                                            ctx.fillStyle = 'rgba(192, 132, 252, 0.08)'; ctx.fill();
                                            ctx.setLineDash([]); ctx.stroke();
                                            // Soft active glow
                                            ctx.shadowColor = '#c084fc';
                                            ctx.shadowBlur = 10;
                                            ctx.stroke();
                                            ctx.shadowBlur = 0;
                                        } else if (isReplacing) {
                                            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
                                            ctx.fillStyle = 'rgba(251, 191, 36, 0.12)'; ctx.fill();
                                            ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
                                        } else if (isSelected && !isFilled) {
                                            const pulse = pulseRef.current; // 0 to 1
                                            ctx.fillStyle = `rgba(192, 132, 252, ${0.1 + pulse * 0.15})`;
                                            ctx.fill();

                                            ctx.strokeStyle = `rgba(167, 139, 250, ${0.4 + pulse * 0.5})`;
                                            ctx.lineWidth = 3;
                                            ctx.setLineDash([]);
                                            ctx.stroke();
                                        } else if (!isFilled) {
                                            ctx.strokeStyle = 'rgba(255,255,255,0.3)';
                                            ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
                                            ctx.stroke(); ctx.setLineDash([]);
                                        } else {
                                            // Filled inactive — thin subtle border
                                            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
                                            ctx.lineWidth = 1; ctx.stroke();
                                        }

                                        // Number label — empty or selected
                                        if (!isFilled || isSelected || isReplacing) {
                                            const fs = Math.max(16, Math.min(36, w * 0.2));
                                            ctx.font = `bold ${fs}px 'Outfit', sans-serif`;
                                            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                                            ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10;
                                            ctx.fillStyle = isReplacing ? '#fcd34d'
                                                : isSelected ? '#ddd6fe'
                                                    : 'rgba(255,255,255,0.7)';
                                            ctx.fillText(`${(slot.slot_index ?? 0) + 1}`, x + w / 2, y + h / 2);
                                            ctx.shadowBlur = 0;
                                        }

                                        // Subtle drag hint indicator
                                        if (isFilled && !dragMovedRef.current && activeSlot !== idx) {
                                            const iconSize = Math.max(16, Math.min(24, w * 0.1));
                                            const iconX = x + w - iconSize - 8;
                                            const iconY = y + 8;

                                            // Icon background pill
                                            ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
                                            ctx.beginPath();
                                            ctx.roundRect(iconX - 4, iconY - 2, iconSize + 8, iconSize + 4, 8);
                                            ctx.fill();
                                            
                                            // subtle border on hint
                                            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
                                            ctx.lineWidth = 1;
                                            ctx.stroke();

                                            // Draw a simple move/drag icon (4 arrows)
                                            ctx.fillStyle = 'rgba(255,255,255,0.9)';
                                            ctx.font = `${iconSize}px sans-serif`;
                                            ctx.textAlign = 'center';
                                            ctx.textBaseline = 'middle';
                                            ctx.fillText('⤢', iconX + iconSize / 2, iconY + iconSize / 2);
                                        }
                                    }}
                                />
                            </Group>
                        );
                    })}
                </Layer>

                {/* ── Layer 3: PNG overlay (top, no events) ── */}
                <Layer listening={false}>
                    {overlayImg && (
                        <KonvaImage image={overlayImg} x={0} y={0}
                            width={size.w} height={size.h} listening={false} />
                    )}
                </Layer>
            </Stage>
        </div >
    );
};

export default TemplateCanvas;

