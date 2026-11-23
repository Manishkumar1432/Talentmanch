import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, clearToken, mapApiUser, readToken } from '../api';

const demoUser = {
  name: 'Aarav Kapoor', phone: '+91 98765 43210', email: 'aarav.kapoor@email.com',
  qualification: 'BCA, 2nd year', role: 'student', subject: 'Java & Spring Boot',
  topics: ['OOP', 'Collections', 'Spring Boot'], availability: 'Weekdays, after 6 PM',
  budget: '₹400–600 / hr', resume: 'aarav_resume.pdf',
  photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&h=240&fit=crop&crop=faces',
};

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(demoUser);
  const [hasRequirements, setHasRequirements] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    async function restoreSession() {
      try {
        if (await readToken()) {
          const result = await apiRequest('/me');
          setUser(mapApiUser(result.user));
          setIsAuthenticated(true);
          setHasRequirements(Boolean(result.user.subject));
        }
      } catch {
        await clearToken();
      } finally {
        setAuthReady(true);
      }
    }
    restoreSession();
  }, []);

  async function logout() {
    await clearToken();
    setIsAuthenticated(false);
    setUser(demoUser);
    setHasRequirements(false);
  }

  return (
    <SessionContext.Provider value={{ user, setUser, hasRequirements, setHasRequirements, isAuthenticated, setIsAuthenticated, authReady, logout }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}