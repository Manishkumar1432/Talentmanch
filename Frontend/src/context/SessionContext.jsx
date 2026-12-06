import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest, clearCachedUser, clearToken, mapApiUser, readCachedUser, readToken, saveCachedUser } from '../api';

const demoUser = {
  name: 'Aarav Kapoor', phone: '+91 98765 43210', email: 'aarav.kapoor@email.com',
  qualification: 'BCA, 2nd year', role: 'student', subject: 'Java & Spring Boot',
  topics: ['OOP', 'Collections', 'Spring Boot'], availability: 'Weekdays, after 6 PM',
  budget: '₹400–600 / hr', resume: 'aarav_resume.pdf',
  photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&h=240&fit=crop&crop=faces',
};

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUserState] = useState(demoUser);
  const userRef = useRef(demoUser);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  function setUser(nextUser) {
    const updatedUser = typeof nextUser === 'function' ? nextUser(userRef.current) : nextUser;
    userRef.current = updatedUser;
    setUserState(updatedUser);
    if (updatedUser?.id) {
      return saveCachedUser(updatedUser)
        .then(() => true)
        .catch((error) => {
          console.error('Unable to cache the signed-in profile.', error);
          return false;
        });
    }
    return Promise.resolve(true);
  }

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const token = await readToken();
        if (token) {
          let cachedUser = null;
          try {
            cachedUser = await readCachedUser();
          } catch (error) {
            console.error('Unable to read the cached profile; validating the saved token online.', error);
          }
          if (!active) return;
          if (cachedUser) {
            userRef.current = cachedUser;
            setUserState(cachedUser);
            setIsAuthenticated(true);
            setAuthReady(true);
          }

          try {
            const result = await apiRequest('/me');
            if (!active) return;
            setUser(mapApiUser(result.user));
            setIsAuthenticated(true);
          } catch (error) {
            if (error.status === 401) {
              await clearToken();
              if (!active) return;
              setUser(cachedUser || demoUser);
              setIsAuthenticated(false);
            } else {
              console.error('Unable to refresh the saved session.', error);
            }
          }
        } else {
          const cachedUser = await readCachedUser();
          if (!active) return;
          if (cachedUser) setUser(cachedUser);
        }
      } catch (error) {
        console.error('Unable to restore the saved session.', error);
      } finally {
        if (active) setAuthReady(true);
      }
    }

    restoreSession();
    return () => { active = false; };
  }, []);

  async function logout() {
    await clearToken();
    await clearCachedUser();
    setIsAuthenticated(false);
    setUser(demoUser);
  }

  return (
    <SessionContext.Provider value={{ user, setUser, isAuthenticated, setIsAuthenticated, authReady, logout }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside SessionProvider');
  return context;
}