import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

const STORAGE_KEY = 'jacom_settings';

interface SettingsState {
  darkMode: boolean;
  notificationsEnabled: boolean;
  isLoaded: boolean;
  load: () => Promise<void>;
  setDarkMode: (value: boolean) => Promise<void>;
  setNotificationsEnabled: (value: boolean) => Promise<void>;
}

async function persist(state: Pick<SettingsState, 'darkMode' | 'notificationsEnabled'>) {
  await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify({
    darkMode: state.darkMode,
    notificationsEnabled: state.notificationsEnabled,
  }));
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  darkMode: false,
  notificationsEnabled: true,
  isLoaded: false,

  load: async () => {
    try {
      const raw = await SecureStore.getItemAsync(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        set({
          darkMode: saved.darkMode ?? false,
          notificationsEnabled: saved.notificationsEnabled ?? true,
          isLoaded: true,
        });
      } else {
        set({ isLoaded: true });
      }
    } catch {
      set({ isLoaded: true });
    }
  },

  setDarkMode: async (value) => {
    set({ darkMode: value });
    await persist({ darkMode: value, notificationsEnabled: get().notificationsEnabled });
  },

  setNotificationsEnabled: async (value) => {
    set({ notificationsEnabled: value });
    await persist({ darkMode: get().darkMode, notificationsEnabled: value });
  },
}));
