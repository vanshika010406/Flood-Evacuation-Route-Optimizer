import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (token) {
            localStorage.setItem('token', token);
            fetchUser(token);
        } else {
            localStorage.removeItem('token');
            setUser(null);
            setLoading(false);
        }
    }, [token]);

    const fetchUser = async (authToken) => {
        try {
            const res = await axios.get('http://localhost:8000/auth/me', {
                headers: { Authorization: `Bearer ${authToken}` }
            });
            setUser(res.data.username);
        } catch (error) {
            console.error("Invalid token:", error);
            setToken(null);
        } finally {
            setLoading(false);
        }
    };

    const login = async (username, password) => {
        const res = await axios.post('http://localhost:8000/auth/login', { username, password });
        setToken(res.data.access_token);
        return true;
    };

    const signup = async (username, password) => {
        const res = await axios.post('http://localhost:8000/auth/signup', { username, password });
        setToken(res.data.access_token);
        return true;
    };

    const logout = () => {
        setToken(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, login, signup, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
