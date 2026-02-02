import { openDB } from 'idb';

const DB_NAME = 'material-control-db';
const DB_VERSION = 4; // Incremented version to force upgrade

export const initDB = async () => {
    return openDB(DB_NAME, DB_VERSION, {
        upgrade(db) {
            // Store for Users (Técnico, Bodega, Supervisor)
            if (!db.objectStoreNames.contains('users')) {
                db.createObjectStore('users', { keyPath: 'id' });
            }

            // Store for Materials/Inventory
            if (!db.objectStoreNames.contains('inventory')) {
                db.createObjectStore('inventory', { keyPath: 'id' });
            }

            // Store for Vehicles (Mini-bodegas)
            if (!db.objectStoreNames.contains('vehicles')) {
                db.createObjectStore('vehicles', { keyPath: 'id' });
            }

            // Store for Daily Activities/Transactions
            if (!db.objectStoreNames.contains('activities')) {
                const store = db.createObjectStore('activities', { keyPath: 'id', autoIncrement: true });
                store.createIndex('date', 'date');
                store.createIndex('vehicleId', 'vehicleId');
            }

            // Store for Offline Sync Queue
            if (!db.objectStoreNames.contains('syncQueue')) {
                db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true });
            }

            // Store for Material Requests
            if (!db.objectStoreNames.contains('requests')) {
                db.createObjectStore('requests', { keyPath: 'id', autoIncrement: true });
            }
        },
    });
};

export const dbService = {
    async getAll(storeName) {
        const db = await initDB();
        return db.getAll(storeName);
    },

    async get(storeName, id) {
        const db = await initDB();
        return db.get(storeName, id);
    },

    async add(storeName, item) {
        const db = await initDB();
        return db.add(storeName, item);
    },

    async put(storeName, item) {
        const db = await initDB();
        return db.put(storeName, item);
    },

    async delete(storeName, id) {
        const db = await initDB();
        return db.delete(storeName, id);
    },

    // Seed initial data for testing/demo
    async seedData() {
        const db = await initDB();

        await db.put('inventory', { id: 'fiber-cable', name: 'Cable Fibra Óptica', type: 'consumable', stock: 1000, unit: 'm' });
        await db.put('inventory', { id: 'router-ax', name: 'Router Wifi 6', type: 'asset', stock: 50, unit: 'und' });

        // Always ensure these users exist with the correct password
        await db.put('users', { id: 1, name: 'Roberto Paredes', username: 'rparedes', password: 'rparedes1234', role: 'bodega', pin: '1234' });
        await db.put('users', { id: 2, name: 'Roberto J. Paredes', username: 'rjparedes', password: 'rjparedes123789', role: 'tecnico', pin: '5678' });
        await db.put('users', { id: 3, name: 'Roberto J. Paredes B.', username: 'rjparedesb', password: 'rjparedesb456123', role: 'supervisor', pin: '9000' });

        const vehicleCount = await db.count('vehicles');

        await db.put('vehicles', { id: 'v_ploma', name: 'Camioneta Ploma', plate: 'PLC-001', stock: {} });
        await db.put('vehicles', { id: 'v_blanca', name: 'Camioneta Blanca', plate: 'BLC-002', stock: {} });
        await db.put('vehicles', { id: 'v_changan', name: 'Changan', plate: 'CHG-003', stock: {} });
        await db.put('vehicles', { id: 'v_shineray', name: 'Shineray', plate: 'SHY-004', stock: {} });
        await db.put('vehicles', { id: 'v_byd', name: 'BYD', plate: 'BYD-005', stock: {} });
    }
};

