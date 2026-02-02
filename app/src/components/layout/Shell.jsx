import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSync } from '../../contexts/SyncContext';
import './Shell.css';
import { LogOut, Wifi, WifiOff } from 'lucide-react';

export const Shell = ({ children, title }) => {
    const { user, logout } = useAuth();
    const { pendingSyncs } = useSync();

    // We can use navigator.onLine for simple checking,
    // combined with our SyncContext which might already track some state.
    const [isOnline, setIsOnline] = useState(navigator.onLine);

    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    return (
        <div className="shell-container">
            {/* Top Navigation Bar */}
            <header className="shell-header glass-effect">
                <div className="header-content">
                    <div className="logo-section">
                        <img src="/wifinet-logo.png" alt="WIFINET Logo" className="nav-logo" />
                        {title && <h1 className="nav-title">{title}</h1>}
                    </div>

                    <div className="actions-section">
                        {!isOnline ? (
                            <div className="badge badge-danger" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <WifiOff size={14} />
                                <span>Offline {pendingSyncs > 0 && `(${pendingSyncs})`}</span>
                            </div>
                        ) : (
                            // Optional: Show online indicator or nothing
                            <Wifi size={18} color="var(--success)" style={{ opacity: 0.5 }} />
                        )}

                        {user && (
                            <div className="user-avatar" onClick={logout} title="Cerrar Sesión">
                                {user.name.charAt(0)}
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="shell-main">
                {children}
            </main>

            {/* Bottom Navigation (Could be added later for easy switching) */}
        </div>
    );
};
