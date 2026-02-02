import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { dbService } from '../services/db';
import { useAuth } from '../contexts/AuthContext';
import { Package, AlertTriangle } from 'lucide-react';

export const VehicleStock = () => {
    const { user } = useAuth();
    const [stock, setStock] = useState([]);
    const [loading, setLoading] = useState(true);
    const [allVehicles, setAllVehicles] = useState([]);
    const [selectedVehicleId, setSelectedVehicleId] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        if (selectedVehicleId && allVehicles.length > 0) {
            updateStockDisplay(selectedVehicleId);
        }
    }, [selectedVehicleId, allVehicles]);

    const loadData = async () => {
        try {
            const vehicles = await dbService.getAll('vehicles');
            setAllVehicles(vehicles);

            // Default to user's vehicle or the first one
            const myVehicle = vehicles.find(v => v.userId === user.id);
            if (myVehicle) {
                setSelectedVehicleId(myVehicle.id);
            } else if (vehicles.length > 0) {
                setSelectedVehicleId(vehicles[0].id);
            }
        } catch (e) {
            console.error("Error loading data", e);
        }
        setLoading(false);
    };

    const updateStockDisplay = async (vehicleId) => {
        const vehicle = allVehicles.find(v => v.id === vehicleId);
        if (vehicle && vehicle.stock) {
            const inventory = await dbService.getAll('inventory');
            const stockItems = Object.entries(vehicle.stock).map(([itemId, qty]) => {
                const itemDef = inventory.find(i => i.id === itemId) || { name: itemId, unit: '?' };
                return { ...itemDef, qty };
            });
            setStock(stockItems);
        } else {
            setStock([]);
        }
    };

    if (loading) return <div>Cargando stock...</div>;

    return (
        <div className="animate-fade-in">
            <h2 style={{ marginTop: 0 }}>Stock de Vehículos</h2>

            <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Seleccionar Vehículo:</label>
                <select
                    value={selectedVehicleId}
                    onChange={(e) => setSelectedVehicleId(e.target.value)}
                    style={{
                        width: '100%',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: '16px'
                    }}
                >
                    {allVehicles.map(v => (
                        <option key={v.id} value={v.id}>
                            {v.name} ({v.plate})
                        </option>
                    ))}
                </select>
            </div>

            {stock.length === 0 ? (
                <Card className="text-center" style={{ padding: '40px' }}>
                    <Package size={48} color="var(--text-muted)" />
                    <p style={{ color: 'var(--text-muted)' }}>Este vehículo no tiene stock asignado.</p>
                </Card>
            ) : (
                <div style={{ display: 'grid', gap: '12px' }}>
                    {stock.map((item, idx) => (
                        <Card key={idx} className="flex-row" style={{ alignItems: 'center', padding: '16px' }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>{item.name}</div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>ID: {item.id}</div>
                            </div>

                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--primary)' }}>
                                    {item.qty}
                                </div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.unit}</div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};
