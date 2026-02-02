import React from 'react';
import { Card } from '../components/ui/Card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Activity, Package, AlertTriangle, TrendingUp } from 'lucide-react';

const data = [
    { name: 'Lun', actividades: 12 },
    { name: 'Mar', actividades: 19 },
    { name: 'Mie', actividades: 15 },
    { name: 'Jue', actividades: 22 },
    { name: 'Vie', actividades: 18 },
    { name: 'Sab', actividades: 10 },
    { name: 'Dom', actividades: 5 },
];

const StatCard = ({ icon: Icon, label, value, color }) => (
    <div style={{ flex: 1, padding: '15px', background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{label}</span>
            <Icon size={16} color={color} />
        </div>
        <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--text-main)' }}>{value}</div>
    </div>
);

export const SupervisorDashboard = () => {
    return (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Stats Row */}
            <div className="flex-row">
                <StatCard icon={Activity} label="Actividades" value="101" color="var(--primary)" />
                <StatCard icon={AlertTriangle} label="Alertas" value="3" color="var(--danger)" />
                <StatCard icon={Package} label="Inventario" value="95%" color="var(--success)" />
            </div>

            {/* Main Chart */}
            <Card title="Actividad Semanal">
                <div style={{ width: '100%', height: 200 }}>
                    <ResponsiveContainer>
                        <BarChart data={data}>
                            <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} tickLine={false} axisLine={false} />
                            <Tooltip
                                contentStyle={{ background: 'var(--bg-surface-elevated)', border: 'none', borderRadius: '8px' }}
                                itemStyle={{ color: 'var(--text-main)' }}
                            />
                            <Bar dataKey="actividades" radius={[4, 4, 0, 0]}>
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={index === 3 ? 'var(--primary)' : 'var(--bg-surface-elevated)'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </Card>

            {/* Stock Alerts */}
            <Card title="Alertas de Stock">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {[
                        { item: 'Router WiFi 6', stock: 2, min: 5 },
                        { item: 'Cable UTP (Bobina)', stock: 1, min: 3 },
                    ].map((alert, idx) => (
                        <div key={idx} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '12px',
                            background: 'rgba(239, 68, 68, 0.1)',
                            borderRadius: '8px',
                            borderLeft: '4px solid var(--danger)'
                        }}>
                            <div>
                                <div style={{ fontWeight: 600 }}>{alert.item}</div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Stock: {alert.stock} / Min: {alert.min}</div>
                            </div>
                            <button style={{
                                background: 'transparent',
                                border: '1px solid var(--danger)',
                                color: 'var(--danger)',
                                padding: '4px 8px',
                                borderRadius: '4px',
                                fontSize: '12px'
                            }}>Reponer</button>
                        </div>
                    ))}
                </div>
            </Card>

        </div>
    );
};
