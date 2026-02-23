import { create } from 'zustand';

const useEditorStore = create((set) => ({
    selectedTemplate: null,
    selectedPhoto: null,
    slotAssignments: {}, // Map of slotIndex -> photoUrl

    setTemplate: (template) => set({ selectedTemplate: template }),

    setSelectedPhoto: (photoUrl) => set((state) => ({
        selectedPhoto: state.selectedPhoto === photoUrl ? null : photoUrl
    })),

    assignPhotoToSlot: (slotIndex, photoUrl) => set((state) => ({
        slotAssignments: {
            ...state.slotAssignments,
            [slotIndex]: photoUrl
        }
    })),

    clearSelectedPhoto: () => set({ selectedPhoto: null }),

    reset: () => set({
        selectedTemplate: null,
        selectedPhoto: null,
        slotAssignments: {}
    }),
}));

export default useEditorStore;
