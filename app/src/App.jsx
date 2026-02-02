import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SyncProvider, useSync } from './contexts/SyncContext';
import { Shell } from './components/layout/Shell';
import { Card } from './components/ui/Card';
import { Button } from './components/ui/Button';
import { SupervisorDashboard } from './pages/SupervisorDashboard';
import { TechnicianDashboard } from './pages/TechnicianDashboard';
import { RequestMaterial } from './pages/RequestMaterial';
import { WarehouseRequests } from './pages/WarehouseRequests';
import { VehicleStock } from './pages/VehicleStock';
import { ActivityExecution } from './pages/ActivityExecution';
import { ShiftReconciliation } from './pages/ShiftReconciliation';

function MainContent() {
  const { user, signInWithGoogle, loginWithUsername } = useAuth();
  const [currentView, setCurrentView] = useState('dashboard');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const result = await loginWithUsername(username, password);

    if (!result.success) {
      setError(result.error);
    }
  };

  if (user) {
    // Routing Logic based on state and role
    const renderView = () => {
      switch (currentView) {
        case 'request': return <RequestMaterial />;
        case 'stock': return <VehicleStock />;
        case 'activity': return <ActivityExecution onComplete={() => setCurrentView('dashboard')} />;
        case 'reconcile': return <ShiftReconciliation onComplete={() => setCurrentView('dashboard')} />;

        case 'dashboard':
        default:
          if (user.role === 'tecnico') return <TechnicianDashboard onViewChange={setCurrentView} />;
          if (user.role === 'supervisor') return <SupervisorDashboard />;
          if (user.role === 'bodega') return <WarehouseRequests />;
          return <div>Rol no reconocido: {user.role}</div>;
      }
    };

    return (
      <div className="dashboard-container">
        {currentView === 'dashboard' && (
          <header style={{ marginBottom: '20px' }}>
            <h2 style={{ margin: 0 }}>Hola, {user.name ? user.name.split(' ')[0] : 'Usuario'}</h2>
            <p style={{ margin: '4px 0 0 0', color: 'var(--text-secondary)', fontSize: '14px' }}>
              {user.role ? user.role.toUpperCase() : 'USUARIO'}
            </p>
          </header>
        )}

        {/* Back Button if not in dashboard */}
        {currentView !== 'dashboard' && (
          <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Button variant="secondary" onClick={() => setCurrentView('dashboard')} style={{ width: 'auto' }}>
              ← Volver
            </Button>
            <h3 style={{ margin: 0, textTransform: 'capitalize' }}>{currentView}</h3>
          </div>
        )}

        {renderView()}
      </div>
    );
  }

  return (
    <div className="login-view text-center">
      <Card>
        <h2 style={{ marginBottom: '8px' }}>Bienvenido</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Inicia sesión para continuar
        </p>

        {error && (
          <div style={{ color: 'var(--danger)', fontSize: '14px', marginBottom: '16px', background: 'rgba(239,68,68,0.1)', padding: '8px', borderRadius: '6px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
          <input
            type="text"
            placeholder="Usuario"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-surface)' }}
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-surface)' }}
          />
          <Button type="submit" className="btn-primary">
            Ingresar
          </Button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', margin: '0 0 24px 0' }}>
          <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
          <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>O continúa con</span>
          <div style={{ flex: 1, height: '1px', background: 'var(--border)' }}></div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Button
            type="button"
            onClick={signInWithGoogle}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', background: '#fff', color: '#757575', border: '1px solid #ddd' }}
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" style={{ width: '18px', height: '18px' }} />
            <span>Google</span>
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SyncProvider>
        <Shell title="Control Operativo">
          <MainContent />
        </Shell>
      </SyncProvider>
    </AuthProvider>
  );
}
