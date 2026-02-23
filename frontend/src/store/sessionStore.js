import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useSessionStore = create(
    persist(
        (set) => ({
            registerNumber: null,
            customerId: null,
            customerName: null,
            photos: [],

            setSession: (data) => set({
                registerNumber: data.registerNumber,
                customerId: data.customerId,
                customerName: data.customerName,
            }),

            setPhotos: (photos) => set({ photos }),

            clearSession: () => set({
                registerNumber: null,
                customerId: null,
                customerName: null,
                photos: []
            }),
        }),
        {
            name: 'customer-session-storage',
        }
    )
);

export default useSessionStore;
