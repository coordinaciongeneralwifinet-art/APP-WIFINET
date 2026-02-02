import React, { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Wrench, MapPin, Package, Clock, PlusCircle, CheckCircle, Box } from 'lucide-react';
import { dbService } from '../services/db';
import { useAuth } from '../contexts/AuthContext';

export const TechnicianDashboard = ({ onViewChange }) => {
    const { user } = useAuth();
    const [recentActivities, setRecentActivities] = useState([]);
    const [inventory, setInventory] = useState({});

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        const [all, items] = await Promise.all([
            dbService.getAll('activities'),
            dbService.getAll('inventory')
        ]);

        const mine = all
            .filter(a => a.technicianId === user.id && a.type === 'completed_task')
            .sort((a, b) => new Date(b.date) - new Date(a.date)); // Newest first
        setRecentActivities(mine);

        // Build inventory lookup
        const invMap = {};
        items.forEach(item => {
            invMap[item.id] = item;
        });
        setInventory(invMap);
    };

    return (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {/* Quick Actions Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Button
                    className="btn-primary"
                    style={{ flexDirection: 'column', padding: '16px', gap: '8px' }}
                    onClick={() => onViewChange && onViewChange('activity')}
                >
                    <PlusCircle size={24} />
                    <span>Actividad</span>
                </Button>
                <Button
                    className="btn-secondary"
                    style={{ flexDirection: 'column', padding: '16px', gap: '8px' }}
                    onClick={() => onViewChange && onViewChange('request')}
                >
                    <Package size={24} />
                    <span>Pedir</span>
                </Button>
                <Button
                    className="btn-secondary"
                    style={{ flexDirection: 'column', padding: '16px', gap: '8px' }}
                    onClick={() => onViewChange && onViewChange('stock')}
                >
                    <Package size={24} />
                    <span>Stock</span>
                </Button>
                <Button
                    className="btn-danger"
                    style={{ flexDirection: 'column', padding: '16px', gap: '8px', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', border: '1px solid var(--danger)' }}
                    onClick={() => onViewChange && onViewChange('reconcile')}
                >
                    <Clock size={24} />
                    <span>Cerrar</span>
                </Button>
            </div>

            {/* Current Shift Status */}
            <Card>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <div style={{
                        width: '40px', height: '40px',
                        borderRadius: '50%', background: 'rgba(16, 185, 129, 0.2)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: 'var(--success)'
                    }}>
                        <Clock size={20} />
                    </div>
                    <div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Turno iniciado</div>
                        <div style={{ fontWeight: 600 }}>08:00 AM</div>
                    </div>
                    <div style={{ marginLeft: 'auto', fontWeight: 'bold', color: 'var(--success)' }}>
                        En Curso
                    </div>
                </div>
            </Card>

            {/* Activities History */}
            <Card title="Actividades Finalizadas">
                {recentActivities.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>No hay actividades registradas hoy.</p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                        {recentActivities.map((act, idx) => (
                            <div key={idx} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '16px 0',
                                borderBottom: idx < recentActivities.length - 1 ? '1px solid var(--border-subtle)' : 'none'
                            }}>
                                <div style={{
                                    width: '32px', height: '32px', borderRadius: '50%',
                                    background: 'var(--bg-surface-elevated)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    color: 'var(--success)'
                                }}>
                                    <CheckCircle size={16} />
                                </div>

                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                        <span style={{ fontWeight: 600, fontSize: '14px' }}>{act.activityType}</span>
                                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                            {new Date(act.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '4px' }}>
                                        <MapPin size={12} />
                                        <span>{act.clientName}</span>
                                    </div>
                                    {act.materialsUsed && Object.keys(act.materialsUsed).length > 0 && (
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
                                            <Box size={12} style={{ marginTop: '2px', flexShrink: 0 }} />
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                                {Object.entries(act.materialsUsed).map(([matId, qty], index) => {
                                                    const material = inventory[matId];
                                                    const name = material ? material.name : matId;
                                                    const unit = material ? material.unit : 'un';
                                                    return (
                                                        <span key={matId} style={{
                                                            background: 'var(--bg-surface-elevated)',
                                                            padding: '2px 8px',
                                                            borderRadius: '12px',
                                                            whiteSpace: 'nowrap'
                                                        }}>
                                                            {qty} {unit} {name}
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Card>

        </div>
    );
};
