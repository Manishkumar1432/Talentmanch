import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest, clearCachedUser, clearToken, mapApiUser, readCachedUser, readToken, saveCachedUser, setUnauthorizedHandler } from '../api';

const demoUser = {
  name: 'Aarav Kapoor', phone: '+91 98765 43210', email: 'aarav.kapoor@email.com',
  qualification: 'BCA, 2nd year', role: 'student', subject: 'Java & Spring Boot',
  topics: ['OOP', 'Collections', 'Spring Boot'], availability: 'Weekdays, after 6 PM',
  address: null,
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
    // Any authenticated request that comes back 401 means the saved token is dead:
    // drop it so the tabs layout sends the user back to login instead of showing empty data.
    setUnauthorizedHandler(() => {
      clearToken().catch(() => {});
      setIsAuthenticated(false);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchProfile(attempts) {
      for (let attempt = 1; ; attempt += 1) {
        try {
          return await apiRequest('/me');
        } catch (error) {
          if (error.status === 401 || attempt >= attempts) throw error;
          await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
          if (!active) throw error;
        }
      }
    }

    async function restoreSession() {
      try {
        const token = await readToken();
        let cachedUser = null;
        try {
          cachedUser = await readCachedUser();
        } catch (error) {
          console.error('Unable to read the cached profile.', error);
        }
        // Older builds could cache an empty profile (id only); treat that as no cache.
        if (cachedUser && !(cachedUser.role && cachedUser.name)) cachedUser = null;
        if (!active) return;

        if (!token) {
          if (cachedUser) {
            userRef.current = cachedUser;
            setUserState(cachedUser);
          }
          return;
        }

        if (cachedUser) {
          // Show the cached profile right away; refresh it from the API in the background.
          userRef.current = cachedUser;
          setUserState(cachedUser);
          setIsAuthenticated(true);
          setAuthReady(true);
        }

        try {
          const result = await fetchProfile(cachedUser ? 2 : 3);
          if (!active) return;
          const freshUser = mapApiUser(result.user || {});
          if (freshUser.id && freshUser.role && freshUser.name) {
            await setUser(freshUser);
            setIsAuthenticated(true);
          } else if (!cachedUser) {
            // Incomplete profile from the server: never cache or show it as the signed-in user.
            throw new Error('The server returned an incomplete profile.');
          } else {
            console.warn('Ignoring an incomplete profile from /me; keeping the cached profile.');
          }
        } catch (error) {
          if (!active) return;
          if (error.status === 401) {
            await clearToken();
            setIsAuthenticated(false);
          } else if (!cachedUser) {
            // Token is still valid but the profile could not be loaded and nothing is cached.
            // Stay signed out for this launch without deleting the token, so the next launch can retry.
            console.error('Unable to load the saved profile.', error);
            setIsAuthenticated(false);
          } else {
            console.error('Unable to refresh the saved session.', error);
          }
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