import React, { useState, useEffect, createContext, useContext } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import CaseWizard from './components/CaseWizard';
import CaseDetails from './components/CaseDetails';
import AdminAnalytics from './components/AdminAnalytics';
import CrimeHeatmap from './components/CrimeHeatmap';
import api from './utils/api';

// Theme context
export const ThemeContext = createContext({
  isDark: false,
  toggleTheme: () => {}
});

export function useTheme() {
  return useContext(ThemeContext);
}

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('dashboard');
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('crimegpt_theme');
    return saved === 'dark';
  });

  // Apply/remove dark class on html element
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('crimegpt_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const toggleTheme = () => setIsDark(prev => !prev);

  useEffect(() => {
    const storedUser = localStorage.getItem('crimegpt_user');
    const storedToken = localStorage.getItem('crimegpt_token');
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
    }

    const handleAuthChange = () => {
      setUser(null);
      setView('dashboard');
    };

    window.addEventListener('auth_change', handleAuthChange);
    return () => {
      window.removeEventListener('auth_change', handleAuthChange);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch (err) {
      console.error("Error calling logout endpoint:", err);
    }
    localStorage.removeItem('crimegpt_token');
    localStorage.removeItem('crimegpt_user');
    setUser(null);
    setView('dashboard');
  };

  const handleSelectCase = (id) => {
    setSelectedCaseId(id);
    setView('details');
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme }}>
      {!user ? (
        <Login onLoginSuccess={(u) => setUser(u)} />
      ) : (
        <>
          {view === 'dashboard' && (
            <Dashboard
              user={user}
              onLogout={handleLogout}
              onSelectCase={handleSelectCase}
              onCreateCaseClick={() => setView('create')}
              onNavigateToLogs={() => setView('logs')}
              onNavigateToHeatmap={() => setView('heatmap')}
            />
          )}

          {view === 'create' && (
            <CaseWizard
              onBack={() => setView('dashboard')}
              onSaveSuccess={() => setView('dashboard')}
            />
          )}

          {view === 'details' && (
            <CaseDetails
              caseId={selectedCaseId}
              user={user}
              onBack={() => setView('dashboard')}
              onStatusChange={() => setView('dashboard')}
            />
          )}

          {view === 'logs' && (
            <AdminAnalytics
              onBack={() => setView('dashboard')}
            />
          )}

          {view === 'heatmap' && (
            <CrimeHeatmap
              onBack={() => setView('dashboard')}
            />
          )}
        </>
      )}
    </ThemeContext.Provider>
  );
}
