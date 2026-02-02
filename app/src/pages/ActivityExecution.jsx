import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { dbService } from '../services/db';
import { useAuth } from '../contexts/AuthContext';
import { CheckCircle, Minus, Plus, Clock, Truck } from 'lucide-react';

const ACTIVITY_TYPES = [
    'Instalación',
    'Cambio de domicilio',
    'Revisión',
    'Cambio de contraseña',
    'Fibra atenuada',
    'Fibra rota',
    'Cambio de equipo'
];

export const ActivityExecution = ({ activityId, onComplete }) => {
    const { user } = useAuth();
    const [vehicles, setVehicles] = useState([]);
    const [selectedVehicleId, setSelectedVehicleId] = useState('');
    const [vehicleStock, setVehicleStock] = useState({});

    const [usedMaterials, setUsedMaterials] = useState({});
    const [inventoryInfo, setInventoryInfo] = useState({});
    const [loading, setLoading] = useState(true);

    // Form Fields
    const [formData, setFormData] = useState({
        type: '',
        clientName: '',
        contractId: '',
        observations: ''
    });
    const [startTime, setStartTime] = useState(null);

    useEffect(() => {
        loadData();
        setStartTime(new Date());
    }, []);

    // Effect to update stock view when vehicle changes
    useEffect(() => {
        if (selectedVehicleId) {
            const v = vehicles.find(x => x.id === selectedVehicleId);
            setVehicleStock(v ? (v.stock || {}) : {});
            setUsedMaterials({}); // Reset used materials when switching vehicle
        }
    }, [selectedVehicleId, vehicles]);

    const loadData = async () => {
        const [allVehicles, items] = await Promise.all([
            dbService.getAll('vehicles'),
            dbService.getAll('inventory')
        ]);

        setVehicles(allVehicles);

        // Default to user's vehicle if possible, or first available
        // Try to match by "Camioneta Ploma" etc if we had a user-vehicle mapping, but for now just pick first or none?
        // User asked to "SELECT" the vehicle, so maybe default to none or a sensible default.
        // Let's try to find one associated with userId if any, else blank.
        // Given the new specific list, maybe we don't strictly link to userId anymore or we do?
        // For flexibility, let's let them choose.
        if (allVehicles.length > 0) {
            setSelectedVehicleId(allVehicles[0].id);
        }

        const info = {};
        items.forEach(i => info[i.id] = i);
        setInventoryInfo(info);

        setLoading(false);
    };

    const updateUsage = (itemId, change) => {
        setUsedMaterials(prev => {
            const current = prev[itemId] || 0;
            const next = Math.max(0, current + change);

            const available = vehicleStock[itemId] || 0;
            if (next > available) return prev;

            if (next === 0) {
                const { [itemId]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [itemId]: next };
        });
    };

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const finishActivity = async () => {
        if (!formData.type || !formData.clientName || !formData.contractId) {
            alert('Por favor completa los campos obligatorios: Tipo, Cliente y Contrato.');
            return;
        }

        if (!selectedVehicleId) {
            alert('Por favor selecciona un vehículo.');
            return;
        }

        if (confirm('¿Finalizar actividad y descontar materiales?')) {
            const endTime = new Date();

            // 1. Update Selected Vehicle Stock
            let vehicle = vehicles.find(v => v.id === selectedVehicleId);

            // Re-fetch to be safe? In a real app yes. Here we rely on local state or simple fetch.
            // Let's use db service directly for safety.
            const freshVehicles = await dbService.getAll('vehicles');
            let myVehicle = freshVehicles.find(v => v.id === selectedVehicleId);

            if (myVehicle) {
                Object.entries(usedMaterials).forEach(([itemId, qty]) => {
                    if (myVehicle.stock[itemId]) {
                        myVehicle.stock[itemId] -= qty;
                        if (myVehicle.stock[itemId] < 0) myVehicle.stock[itemId] = 0;
                    }
                });
                await dbService.put('vehicles', myVehicle);
            }

            // 2. Log Activity
            const activityLog = {
                date: endTime.toISOString(),
                technicianId: user.id,
                vehicleId: selectedVehicleId, // Track which vehicle was used
                type: 'completed_task',
                activityType: formData.type,
                clientName: formData.clientName,
                contractId: formData.contractId,
                observations: formData.observations,
                startTime: startTime.toISOString(),
                endTime: endTime.toISOString(),
                durationMinutes: Math.round((endTime - startTime) / 60000),
                materialsUsed: usedMaterials
            };
            await dbService.add('activities', activityLog);

            alert('Actividad finalizada. Stock actualizado.');
            if (onComplete) onComplete();
        }
    };

    if (loading) return <div>Cargando...</div>;

    const inputStyle = {
        width: '100%',
        padding: '10px',
        borderRadius: '6px',
        border: '1px solid var(--border-subtle)',
        background: 'var(--bg-surface)',
        color: 'var(--text-main)',
        fontSize: '14px',
        marginBottom: '12px'
    };

    return (
        <div className="animate-fade-in">
            <h2 style={{ marginTop: 0 }}>Ejecución de Actividad</h2>

            <Card title="Detalles del Servicio" className="mb-4">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', color: 'var(--primary)' }}>
                    <Clock size={16} />
                    <span style={{ fontSize: '14px' }}>Inicio: {startTime?.toLocaleTimeString()}</span>
                </div>

                <div className="form-group">
                    <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Tipo de Actividad *</label>
                    <select
                        name="type"
                        value={formData.type}
                        onChange={handleFormChange}
                        style={inputStyle}
                    >
                        <option value="">-- Seleccionar --</option>
                        {ACTIVITY_TYPES.map(t => (
                            <option key={t} value={t}>{t}</option>
                        ))}
                    </select>
                </div>

                <div className="form-group">
                    <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Nombre del Cliente *</label>
                    <input
                        type="text"
                        name="clientName"
                        value={formData.clientName}
                        onChange={handleFormChange}
                        placeholder="Ej: Juan Perez"
                        style={inputStyle}
                    />
                </div>

                <div className="form-group">
                    <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Contrato *</label>
                    <input
                        type="text"
                        name="contractId"
                        value={formData.contractId}
                        onChange={handleFormChange}
                        placeholder="Ej: 123456"
                        style={inputStyle}
                    />
                </div>

                <div className="form-group">
                    <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>Observaciones</label>
                    <textarea
                        name="observations"
                        value={formData.observations}
                        onChange={handleFormChange}
                        placeholder="Detalles adicionales..."
                        rows={3}
                        style={{ ...inputStyle, resize: 'vertical' }}
                    />
                </div>
            </Card>

            <Card title="Registro de Materiales">
                <p style={{ color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    Selecciona el vehículo y los materiales utilizados.
                </p>

                {/* Vehicle Selection in Materials Card */}
                <div className="form-group" style={{ marginBottom: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', fontWeight: 600 }}>
                        <Truck size={16} />
                        <span>Vehículo de Origen</span>
                    </div>

                    <select
                        value={selectedVehicleId}
                        onChange={(e) => setSelectedVehicleId(e.target.value)}
                        style={inputStyle}
                    >
                        <option value="">-- Seleccionar Vehículo --</option>
                        {vehicles.map(v => (
                            <option key={v.id} value={v.id}>
                                {v.name} ({v.plate})
                            </option>
                        ))}
                    </select>
                </div>

                {Object.keys(vehicleStock).length === 0 ? (
                    <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                        {selectedVehicleId ? 'Este vehículo no tiene materiales.' : 'Selecciona un vehículo para ver el stock.'}
                    </div>
                ) : (
                    <div style={{ display: 'grid', gap: '12px', marginBottom: '20px' }}>
                        {Object.entries(vehicleStock).map(([itemId, qty]) => {
                            if (qty <= 0) return null;
                            const item = inventoryInfo[itemId] || { name: itemId, unit: 'un' };
                            const used = usedMaterials[itemId] || 0;

                            return (
                                <div key={itemId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                                    <div>
                                        <div style={{ fontWeight: 500 }}>{item.name}</div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Disp: {qty} {item.unit}</div>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <button className="btn-secondary" style={{ width: '28px', height: '28px', padding: 0 }} onClick={() => updateUsage(itemId, -1)}>
                                            <Minus size={14} />
                                        </button>
                                        <span style={{ fontWeight: 'bold', width: '20px', textAlign: 'center' }}>{used}</span>
                                        <button className="btn-primary" style={{ width: '28px', height: '28px', padding: 0 }} onClick={() => updateUsage(itemId, 1)}>
                                            <Plus size={14} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <Button onClick={finishActivity} className="btn-success" style={{ background: 'var(--success)' }}>
                    <CheckCircle size={18} style={{ marginRight: '8px' }} />
                    Finalizar Actividad
                </Button>
            </Card>
        </div>
    );
};
