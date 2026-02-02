import { createContext, useContext, useState, useEffect } from 'react';
import { dbService } from '../services/db';

const SyncContext = createContext(null);

export const SyncProvider = ({ children }) => {
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [pendingSyncs, setPendingSyncs] = useState(0);

    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
            processSyncQueue();
        };
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        // Check queue on load
        updatePendingCount();

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    const updatePendingCount = async () => {
        const db = await import('../services/db').then(m => m.initDB());
        const count = await db.count('syncQueue');
        setPendingSyncs(count);
    };

    const addToSyncQueue = async (action) => {
        await dbService.add('syncQueue', {
            action,
            timestamp: Date.now(),
            status: 'pending'
        });
        updatePendingCount();

        if (isOnline) {
            processSyncQueue();
        }
    };

    const processSyncQueue = async () => {
        console.log('Processing sync queue...');
        // Implementation for actual API sync would go here
        // For now, we simulate success
        const db = await import('../services/db').then(m => m.initDB());
        const queue = await db.getAll('syncQueue');

        for (const item of queue) {
            console.log('Syncing item:', item);
            // Simulate API call
            await new Promise(r => setTimeout(r, 500));
            await db.delete('syncQueue', item.id);
        }
        updatePendingCount();
    };

    return (
        <SyncContext.Provider value={{ isOnline, pendingSyncs, addToSyncQueue }}>
            {children}
        </SyncContext.Provider>
    );
};

export const useSync = () => useContext(SyncContext);
