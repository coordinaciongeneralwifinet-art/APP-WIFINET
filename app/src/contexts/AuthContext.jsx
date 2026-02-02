import { createContext, useContext, useState, useEffect } from 'react';
import { dbService } from '../services/db';
import { auth } from '../services/firebase';
import { signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Init persistence check
        const init = async () => {
            // Check local storage for persisted session
            const storedUser = localStorage.getItem('currentUser');
            if (storedUser) {
                setUser(JSON.parse(storedUser));
            }

            // Seed DB data on init
            await dbService.seedData();
        };
        init();

        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                try {
                    // Check if user exists in our local DB
                    const users = await dbService.getAll('users');
                    let appUser = users.find(u => u.email === firebaseUser.email);

                    if (!appUser) {
                        // New user -> Default to 'tecnico'
                        appUser = {
                            id: firebaseUser.uid,
                            name: firebaseUser.displayName || 'Usuario',
                            email: firebaseUser.email,
                            role: 'tecnico', // Default role
                            photoURL: firebaseUser.photoURL
                        };
                        await dbService.put('users', appUser);
                    }

                    setUser(appUser);
                    localStorage.setItem('currentUser', JSON.stringify(appUser));
                } catch (error) {
                    console.error("Error setting up user:", error);
                }
            }
            // If firebaseUser is null, we don't automatically clear 'user' here strictly
            // because efficient local username/pass might be active and not using firebase.
            // But 'logout' clears both.
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const signInWithGoogle = async () => {
        const provider = new GoogleAuthProvider();
        try {
            await signInWithPopup(auth, provider);
            return { success: true };
        } catch (error) {
            console.error("Error signing in with Google", error);
            return { success: false, error: error.message };
        }
    };

    const loginWithUsername = async (username, password) => {
        try {
            const users = await dbService.getAll('users');
            const validUser = users.find(u => u.username === username && u.password === password);

            if (validUser) {
                // Determine user-friendly name if nickname or full name
                // If it was a google user, it has photoURL etc. Local user doesn't.
                setUser(validUser);
                localStorage.setItem('currentUser', JSON.stringify(validUser));
                return { success: true };
            } else {
                return { success: false, error: 'Credenciales incorrectas' };
            }
        } catch (error) {
            console.error("Error signing in with username", error);
            return { success: false, error: 'Error de conexión' };
        }
    };

    const logout = async () => {
        await signOut(auth);
        setUser(null);
        localStorage.removeItem('currentUser');
    };

    return (
        <AuthContext.Provider value={{ user, signInWithGoogle, loginWithUsername, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
