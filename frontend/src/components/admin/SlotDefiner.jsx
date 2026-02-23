import { useState, useRef, useEffect } from 'react';

const SlotDefiner = ({ imageUrl: propImageUrl, template, initialSlots, onSave, slots: controlledSlots, onSlotsChange }) => {
    // Derive imageUrl from prop or template
    const imageUrl = propImageUrl || (template ? `/uploads/templates/${template.filename}` : '');

    // Determine if controlled
    const isControlled = controlledSlots !== undefined;

    // Internal state for uncontrolled mode
    const [internalSlots, setInternalSlots] = useState([]);

    // Use either controlled or internal slots
    const slots = isControlled ? controlledSlots : internalSlots;
    const updateSlots = (newSlots) => {
        if (isControlled) {
            onSlotsChange(newSlots);
        } else {
            setInternalSlots(newSlots);
        }
    };

    const [isDrawing, setIsDrawing] = useState(false);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });
    const [currentRect, setCurrentRect] = useState(null);
    const containerRef = useRef(null);

    useEffect(() => {
        // Initialize internal state if not controlled and initialSlots provided
        if (!isControlled && initialSlots) {
            setInternalSlots(initialSlots);
        }
    }, [initialSlots, isControlled]);

    const getMousePos = (e) => {
        const rect = containerRef.current.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    };

    const handleMouseDown = (e) => {
        setIsDrawing(true);
        const pos = getMousePos(e);
        setStartPos(pos);
        setCurrentRect({ x: pos.x, y: pos.y, width: 0, height: 0 });
    };

    const handleMouseMove = (e) => {
        if (!isDrawing) return;
        const pos = getMousePos(e);

        const width = pos.x - startPos.x;
        const height = pos.y - startPos.y;

        setCurrentRect({
            x: width > 0 ? startPos.x : pos.x,
            y: height > 0 ? startPos.y : pos.y,
            width: Math.abs(width),
            height: Math.abs(height)
        });
    };

    const handleMouseUp = () => {
        if (!isDrawing) return;
        setIsDrawing(false);

        if (currentRect && currentRect.width > 5 && currentRect.height > 5) {
            const rect = containerRef.current.getBoundingClientRect();
            const newSlot = {
                // Calculate percentages immediately
                x: currentRect.x / rect.width,
                y: currentRect.y / rect.height,
                width: currentRect.width / rect.width,
                height: currentRect.height / rect.height,
                slot_index: slots.length
            };
            updateSlots([...slots, newSlot]);
        }
        setCurrentRect(null);
    };

    const handleDeleteSlot = (index) => {
        const newSlots = slots.filter((_, i) => i !== index).map((slot, i) => ({
            ...slot,
            slot_index: i // Re-index
        }));
        updateSlots(newSlots);
    };

    const handleInternalSave = () => {
        if (onSave) onSave(slots);
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="relative border-2 border-gray-700 inline-block select-none rounded overflow-hidden" ref={containerRef}>
                <img
                    src={imageUrl}
                    alt="Template"
                    className="max-w-full h-auto block pointer-events-none select-none"
                    style={{ maxHeight: '70vh' }}
                    draggable="false"
                />

                {/* Overlay for drawing */}
                <div
                    className="absolute inset-0 cursor-crosshair"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                >
                    {/* Existing Slots */}
                    {slots.map((slot, index) => (
                        <div
                            key={index}
                            className="absolute border-2 border-amber-500 bg-amber-500 bg-opacity-20 flex items-center justify-center group"
                            style={{
                                left: `${slot.x * 100}%`,
                                top: `${slot.y * 100}%`,
                                width: `${slot.width * 100}%`,
                                height: `${slot.height * 100}%`
                            }}
                        >
                            <span className="text-white font-bold drop-shadow-md bg-black/50 px-1 rounded">{index + 1}</span>
                            <button
                                onClick={(e) => { e.stopPropagation(); handleDeleteSlot(index); }}
                                className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition shadow-sm"
                            >
                                ×
                            </button>
                        </div>
                    ))}

                    {/* Currently drawing rect */}
                    {currentRect && (
                        <div
                            className="absolute border-2 border-green-500 bg-green-500 bg-opacity-20"
                            style={{
                                left: currentRect.x,
                                top: currentRect.y,
                                width: currentRect.width,
                                height: currentRect.height
                            }}
                        />
                    )}
                </div>
            </div>

            {/* If not controlled (legacy mode), show save button here */}
            {!isControlled && (
                <div className="flex justify-between items-center bg-gray-900 p-4 rounded border border-gray-800">
                    <div>
                        <p className="font-semibold text-white">Defined Slots: {slots.length}</p>
                        <p className="text-sm text-gray-500">Click and drag to draw slots. Click '×' to remove.</p>
                    </div>
                    <button
                        onClick={handleInternalSave}
                        className="bg-amber-500 text-black px-6 py-2 rounded font-bold hover:bg-amber-400 transition"
                    >
                        Save Slots
                    </button>
                </div>
            )}
        </div>
    );
};

export default SlotDefiner;
