import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { dbService } from '../services/db';
import { Check, X, Package, Truck, Hash, Download } from 'lucide-react';
import { exportInventoryToExcel } from '../services/excelExport';

export const WarehouseRequests = () => {
    const [requests, setRequests] = useState([]);
    const [history, setHistory] = useState([]);
    const [inventory, setInventory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadRequests();
    }, []);

    const loadRequests = async () => {
        try {
            const [allRequests, allInventory] = await Promise.all([
                dbService.getAll('requests'),
                dbService.getAll('inventory')
            ]);

            const pending = allRequests.filter(r => r.status === 'pending');
            const done = allRequests
                .filter(r => r.status === 'approved' || r.status === 'rejected')
                .sort((a, b) => new Date(b.date) - new Date(a.date)); // Newest first

            setRequests(pending);
            setHistory(done);
            setInventory(allInventory);
        } catch (e) {
            console.error("Error loading requests", e);
            setRequests([]);
            setHistory([]);
            setInventory([]);
        }
        setLoading(false);
    };

    const handleApprove = async (request) => {
        // Check warehouse inventory availability first
        const currentInventory = await dbService.getAll('inventory');

        // Validate that we have enough stock for all items
        const insufficientItems = [];
        for (const [itemId, qty] of Object.entries(request.items)) {
            const inventoryItem = currentInventory.find(i => i.id === itemId);
            if (!inventoryItem || (inventoryItem.stock || 0) < qty) {
                insufficientItems.push({
                    id: itemId,
                    requested: qty,
                    available: inventoryItem ? (inventoryItem.stock || 0) : 0
                });
            }
        }

        // If there's insufficient stock, don't approve
        if (insufficientItems.length > 0) {
            const itemsList = insufficientItems.map(item =>
                `${item.id}: solicitado ${item.requested}, disponible ${item.available}`
            ).join('\n');
            alert(`No hay suficiente stock en bodega para aprobar esta solicitud:\n\n${itemsList}`);
            return;
        }

        // Update Request Status
        request.status = 'approved';
        await dbService.put('requests', request);

        // Deduct from warehouse inventory
        for (const [itemId, qty] of Object.entries(request.items)) {
            const inventoryItem = currentInventory.find(i => i.id === itemId);
            if (inventoryItem) {
                inventoryItem.stock = (inventoryItem.stock || 0) - qty;
                if (inventoryItem.stock < 0) inventoryItem.stock = 0;
                await dbService.put('inventory', inventoryItem);
            }
        }

        // Add to Vehicle Stock
        let targetVehicleId = request.vehicleId;

        const vehicles = await dbService.getAll('vehicles');
        let vehicle = vehicles.find(v => v.id === targetVehicleId);

        if (!vehicle && !targetVehicleId) {
            // Legacy fallback if no vehicle selected
            vehicle = vehicles.find(v => v.userId === request.requesterId);
            if (!vehicle) {
                vehicle = { id: `v-${request.requesterId}`, userId: request.requesterId, stock: {} };
            }
        }

        if (vehicle) {
            // Update vehicle stock
            Object.entries(request.items).forEach(([itemId, qty]) => {
                vehicle.stock = vehicle.stock || {};
                vehicle.stock[itemId] = (vehicle.stock[itemId] || 0) + qty;
            });
            await dbService.put('vehicles', vehicle);
            alert(`Aprobado. Stock descontado de bodega y enviado a ${vehicle.name || 'Vehículo ' + vehicle.id}`);
        } else {
            alert('Error: Vehículo no encontrado');
        }

        loadRequests();
    };

    const handleReject = async (request) => {
        request.status = 'rejected';
        await dbService.put('requests', request);
        loadRequests();
    };

    const handleExportInventory = async () => {
        try {
            // Get all requests from the database
            const allRequests = await dbService.getAll('requests');
            const filename = exportInventoryToExcel(inventory, allRequests);
            alert(`Inventario exportado exitosamente:\n${filename}`);
        } catch (error) {
            console.error('Error exportando inventario:', error);
            alert('Hubo un error al exportar el inventario. Por favor intenta de nuevo.');
        }
    };

    if (loading) return <div>Cargando solicitudes...</div>;

    return (
        <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2 style={{ margin: 0 }}>Gestión de Bodega</h2>
                <Button
                    className="btn-primary"
                    onClick={handleExportInventory}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', width: 'auto' }}
                >
                    <Download size={18} />
                    Exportar Inventario
                </Button>
            </div>

            <h3 style={{ marginTop: '24px', marginBottom: '16px' }}>Solicitudes Pendientes</h3>

            {requests.length === 0 ? (
                <Card className="text-center" style={{ padding: '40px', marginBottom: '24px' }}>
                    <Package size={48} color="var(--text-muted)" />
                    <p style={{ color: 'var(--text-muted)' }}>No hay solicitudes pendientes</p>
                </Card>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
                    {requests.map((req, idx) => (
                        <Card key={idx}>
                            {/* Header with ID and Requester */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                <div>
                                    <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{req.requesterName}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <Hash size={12} /> Solicitud #{req.id}
                                    </div>
                                </div>
                                <div style={{ background: 'var(--bg-surface-elevated)', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>
                                    {new Date(req.date).toLocaleDateString()}
                                </div>
                            </div>

                            {/* Vehicle Info */}
                            {req.vehicleName && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', color: 'var(--primary)' }}>
                                    <Truck size={16} />
                                    <span style={{ fontSize: '14px', fontWeight: 600 }}>Para: {req.vehicleName}</span>
                                </div>
                            )}

                            <div style={{ marginBottom: '16px', background: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '8px' }}>
                                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                    {Object.entries(req.items).map(([itemId, qty]) => (
                                        <li key={itemId}>{itemId}: <strong>{qty}</strong></li>
                                    ))}
                                </ul>
                            </div>

                            <div className="flex-row">
                                <Button
                                    className="btn-danger"
                                    onClick={() => handleReject(req)}
                                    style={{ flex: 1 }}
                                >
                                    <X size={18} style={{ marginRight: '8px' }} /> Rechazar
                                </Button>
                                <Button
                                    className="btn-primary"
                                    style={{ backgroundColor: 'var(--success)', flex: 1 }}
                                    onClick={() => handleApprove(req)}
                                >
                                    <Check size={18} style={{ marginRight: '8px' }} /> Aprobar
                                </Button>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            <h2 style={{ marginTop: '24px', borderTop: '1px solid var(--border)', paddingTop: '24px' }}>Historial de Solicitudes</h2>

            {history.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No hay historial reciente.</p>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {history.map((req, idx) => (
                        <Card key={'h-' + idx} style={{ opacity: 0.8 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <div style={{ fontWeight: 'bold' }}>{req.requesterName}</div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                        #{req.id} - {new Date(req.date).toLocaleDateString()}
                                    </div>
                                </div>
                                <div style={{
                                    padding: '4px 12px',
                                    borderRadius: '12px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    background: req.status === 'approved' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                                    color: req.status === 'approved' ? 'var(--success)' : 'var(--danger)'
                                }}>
                                    {req.status === 'approved' ? 'Aprobado' : 'Rechazado'}
                                </div>
                            </div>
                            <div style={{ marginTop: '8px', fontSize: '14px' }}>
                                {req.vehicleName && <span style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>{req.vehicleName}</span>}
                                <div style={{ background: 'rgba(0,0,0,0.2)', padding: '8px', borderRadius: '6px', marginTop: '4px' }}>
                                    <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-muted)' }}>
                                        {Object.entries(req.items).map(([itemId, qty]) => (
                                            <li key={itemId}>{itemId}: <strong>{qty}</strong></li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};
