import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { dbService } from '../services/db';
import { useAuth } from '../contexts/AuthContext';
import { useSync } from '../contexts/SyncContext';
import { Plus, Minus, ShoppingCart, Truck } from 'lucide-react';

export const RequestMaterial = () => {
    const { user } = useAuth();
    const { addToSyncQueue, isOnline } = useSync();
    const [inventory, setInventory] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [selectedVehicle, setSelectedVehicle] = useState('');
    const [cart, setCart] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        const [items, allVehicles] = await Promise.all([
            dbService.getAll('inventory'),
            dbService.getAll('vehicles')
        ]);
        setInventory(items);
        // Clean 'v-' prefix from dynamically created vehicles if any, or just show predefined
        setVehicles(allVehicles);
        setLoading(false);
    };

    const updateCart = (itemId, change) => {
        setCart(prev => {
            const current = prev[itemId] || 0;
            const next = Math.max(0, current + change); // Prevent negative
            if (next === 0) {
                const { [itemId]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [itemId]: next };
        });
    };

    const submitRequest = async () => {
        if (!selectedVehicle) {
            alert('Por favor selecciona un vehículo.');
            return;
        }

        const vehicle = vehicles.find(v => v.id === selectedVehicle);

        const request = {
            requesterId: user.id,
            requesterName: user.name,
            vehicleId: vehicle.id,
            vehicleName: vehicle.name,
            items: cart,
            status: 'pending',
            date: new Date().toISOString(),
            type: 'replenishment'
        };

        await dbService.add('requests', request);

        if (!isOnline) {
            await addToSyncQueue({ type: 'create_request', payload: request });
        }

        setCart({});
        setSelectedVehicle('');
        alert('Solicitud enviada a Bodega');
    };

    if (loading) return <div>Cargando inventario...</div>;

    return (
        <div className="animate-fade-in">
            <h2 style={{ marginTop: 0 }}>Solicitar Material</h2>

            {/* Vehicle Selection */}
            <Card className="mb-4">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                    <Truck size={20} color="var(--primary)" />
                    <label style={{ fontWeight: 600 }}>Seleccionar Vehículo:</label>
                </div>
                <select
                    value={selectedVehicle}
                    onChange={(e) => setSelectedVehicle(e.target.value)}
                    style={{
                        width: '100%',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle)',
                        background: 'var(--bg-surface-elevated)',
                        color: 'var(--text-main)',
                        fontSize: '16px'
                    }}
                >
                    <option value="">-- Seleccionar --</option>
                    {vehicles.map(v => (
                        <option key={v.id} value={v.id}>
                            {v.name} ({v.plate || 'Sin Placa'})
                        </option>
                    ))}
                </select>
            </Card>

            <div style={{ display: 'grid', gap: '12px', marginBottom: '80px' }}>
                {inventory.map(item => (
                    <Card key={item.id} className="flex-row" style={{ alignItems: 'center', padding: '12px' }}>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600 }}>{item.name}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Unidad: {item.unit}</div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <button
                                className="btn-secondary"
                                style={{ width: '32px', height: '32px', padding: 0, borderRadius: '50%' }}
                                onClick={() => updateCart(item.id, -1)}
                            >
                                <Minus size={16} />
                            </button>
                            <span style={{ width: '20px', textAlign: 'center', fontWeight: 'bold' }}>
                                {cart[item.id] || 0}
                            </span>
                            <button
                                className="btn-primary"
                                style={{ width: '32px', height: '32px', padding: 0, borderRadius: '50%' }}
                                onClick={() => updateCart(item.id, 1)}
                            >
                                <Plus size={16} />
                            </button>
                        </div>
                    </Card>
                ))}
            </div>

            {/* Floating Action Button / Cart Summary */}
            {Object.keys(cart).length > 0 && (
                <div style={{
                    position: 'fixed', bottom: '20px', left: '50%', transform: 'translateX(-50%)',
                    width: '90%', maxWidth: '400px', zIndex: 100
                }}>
                    <Button onClick={submitRequest} style={{ boxShadow: 'var(--shadow-glow)' }}>
                        <ShoppingCart size={18} style={{ marginRight: '8px' }} />
                        Confirmar Solicitud ({Object.values(cart).reduce((a, b) => a + b, 0)} items)
                    </Button>
                </div>
            )}
        </div>
    );
};
