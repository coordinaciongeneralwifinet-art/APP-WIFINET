import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { dbService } from '../services/db';
import { useAuth } from '../contexts/AuthContext';
import { ClipboardCheck, FileText, AlertCircle } from 'lucide-react';
import { exportShiftToExcel } from '../services/excelExport';

export const ShiftReconciliation = ({ onComplete }) => {
    const { user, logout } = useAuth();
    const [activities, setActivities] = useState([]);
    const [summary, setSummary] = useState({});
    const [inventory, setInventory] = useState({});
    const [vehicles, setVehicles] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDailySummary();
    }, []);

    const loadDailySummary = async () => {
        // In a real app we would filter by date, for now we load all 'completed_task'
        const [allActivities, allInventory, allVehicles] = await Promise.all([
            dbService.getAll('activities'),
            dbService.getAll('inventory'),
            dbService.getAll('vehicles')
        ]);

        const myActivities = allActivities.filter(a =>
            a.technicianId === user.id &&
            a.type === 'completed_task' &&
            new Date(a.date).toDateString() === new Date().toDateString()
        );

        setActivities(myActivities);

        // Build inventory and vehicles lookup
        const invMap = {};
        allInventory.forEach(item => {
            invMap[item.id] = item;
        });
        setInventory(invMap);

        const vehMap = {};
        allVehicles.forEach(vehicle => {
            vehMap[vehicle.id] = vehicle;
        });
        setVehicles(vehMap);

        // Calculate material totals
        const matSummary = {};
        myActivities.forEach(act => {
            if (act.materialsUsed) {
                Object.entries(act.materialsUsed).forEach(([itemId, qty]) => {
                    matSummary[itemId] = (matSummary[itemId] || 0) + qty;
                });
            }
        });
        setSummary(matSummary);
        setLoading(false);
    };

    const closeShift = async () => {
        if (confirm('¿Confirmar cierre de turno y conciliación de inventario?')) {
            const closeEvent = {
                date: new Date().toISOString(),
                technicianId: user.id,
                type: 'shift_close',
                summary: summary,
                activitiesCount: activities.length
            };
            await dbService.add('activities', closeEvent);

            // Generate Excel report
            try {
                const shiftData = {
                    technicianName: user.name,
                    closeDate: new Date().toISOString(),
                    summary: summary
                };
                const filename = exportShiftToExcel(shiftData, activities, inventory, vehicles);
                alert(`Turno cerrado correctamente. ¡Buen descanso!\n\nReporte generado: ${filename}`);
            } catch (error) {
                console.error('Error generando Excel:', error);
                alert('Turno cerrado correctamente. ¡Buen descanso!\n\nHubo un problema generando el reporte Excel.');
            }

            // Logout user and return to login screen
            await logout();

            if (onComplete) onComplete();
        }
    };

    if (loading) return <div>Calculando cierre...</div>;

    return (
        <div className="animate-fade-in">
            <h2 style={{ marginTop: 0 }}>Cierre de Turno</h2>

            <div style={{ display: 'grid', gap: '16px' }}>
                <Card title="Resumen de Actividades">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <FileText size={24} color="var(--primary)" />
                        <div>
                            <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{activities.length}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Actividades Completadas Hoy</div>
                        </div>
                    </div>
                </Card>

                <Card title="Materiales Consumidos">
                    {Object.keys(summary).length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>No se registró consumo de materiales hoy.</p>
                    ) : (
                        <ul style={{ margin: 0, paddingLeft: '20px' }}>
                            {Object.entries(summary).map(([itemId, qty]) => (
                                <li key={itemId} style={{ marginBottom: '4px' }}>
                                    {itemId}: <strong>{qty}</strong>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <Card className="flex-row" style={{ background: 'rgba(234, 179, 8, 0.1)', border: '1px solid rgba(234, 179, 8, 0.3)' }}>
                    <AlertCircle color="var(--warning)" size={20} />
                    <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-main)' }}>
                        Al cerrar turno, declaras que el inventario restante físico coincide con el sistema.
                    </p>
                </Card>

                <Button className="btn-primary" onClick={closeShift} style={{ height: '50px' }}>
                    <ClipboardCheck size={20} style={{ marginRight: '8px' }} />
                    Confirmar Cierre de Turno
                </Button>
            </div>
        </div>
    );
};
