import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setColorMode } from '../theme';

const STORAGE_KEY = 'talentmanch-appearance-mode';
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState('light');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((savedMode) => {
        if (!active || (savedMode !== 'light' && savedMode !== 'dark')) return;
        setColorMode(savedMode);
        setModeState(savedMode);
      })
      .catch((error) => console.error('Unable to load appearance preference.', error))
      .finally(() => {
        if (active) setReady(true);
      });

    return () => { active = false; };
  }, []);

  const setMode = useCallback(async (nextMode) => {
    if (nextMode !== 'light' && nextMode !== 'dark') {
      throw new Error('Choose either light or dark mode.');
    }
    try {
      await AsyncStorage.setItem(STORAGE_KEY, nextMode);
    } catch (error) {
      console.error('Unable to save appearance preference.', error);
      throw error;
    }
    setColorMode(nextMode);
    setModeState(nextMode);
  }, []);

  const value = useMemo(() => ({ mode, setMode, ready }), [mode, setMode, ready]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useAppTheme must be used inside ThemeProvider');
  return context;
}
