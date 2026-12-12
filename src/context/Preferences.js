import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const PREFERENCES_STORAGE_KEY = 'maktabi_mobile_preferences_v2';
const PreferencesContext = createContext(null);

const defaultPrefs = {
  darkMode: false,
  lastEmail: '',
};

export function parsePreferences(raw) {
  if (!raw) return { ...defaultPrefs };
  try {
    const parsed = JSON.parse(raw);
    return {
      darkMode: parsed?.darkMode === true,
      lastEmail: typeof parsed?.lastEmail === 'string' ? parsed.lastEmail : '',
    };
  } catch {
    return { ...defaultPrefs };
  }
}

export function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(defaultPrefs);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(PREFERENCES_STORAGE_KEY)
      .then((value) => {
        if (active) setPrefs(parsePreferences(value));
      })
      .catch(() => {
        // Les valeurs par défaut restent utilisables si le stockage local échoue.
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function updatePrefs(patch) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    await AsyncStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(next));
  }

  async function toggleDarkMode() {
    await updatePrefs({ darkMode: !prefs.darkMode });
  }

  async function saveLastEmail(email) {
    await updatePrefs({ lastEmail: String(email || '').trim() });
  }

  return (
    <PreferencesContext.Provider
      value={{
        darkMode: prefs.darkMode,
        lastEmail: prefs.lastEmail,
        ready,
        toggleDarkMode,
        saveLastEmail,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export const usePreferences = () => useContext(PreferencesContext);
