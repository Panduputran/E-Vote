/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getUserSettingsApi, updateUserSettingsApi } from '../api/borderoApi';
import { useAuth } from './AuthContext';

const SETTINGS_STORAGE_KEY = 'indore_etl_settings';

const DEFAULT_SETTINGS = {
  replaceExistingPeriod: true,
  defaultPeriodFormat: 'quarterly', // 'quarterly' | 'monthly'
  autoDismissCompletedJobs: false,
  enableAdaptiveKnowledge: true,
};

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  replaceExistingPeriod: true,
  setReplaceExistingPeriod: () => {},
  defaultPeriodFormat: 'quarterly',
  setDefaultPeriodFormat: () => {},
  enableAdaptiveKnowledge: true,
  setEnableAdaptiveKnowledge: () => {},
  updateSetting: () => {},
  resetSettings: () => {},
  fetchSettings: () => {},
});

export function SettingsProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [settings, setSettings] = useState(() => {
    try {
      const stored = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.warn('[-] Failed to read preferences from localStorage:', e);
    }
    return DEFAULT_SETTINGS;
  });

  const fetchSettings = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const dbSettings = await getUserSettingsApi();
      if (dbSettings && typeof dbSettings === 'object') {
        setSettings((prev) => {
          const repVal =
            dbSettings.replace_existing_period !== undefined
              ? dbSettings.replace_existing_period
              : dbSettings.replaceExistingPeriod;

          const periodFmt =
            dbSettings.default_period_format !== undefined
              ? dbSettings.default_period_format
              : dbSettings.defaultPeriodFormat;

          const updated = {
            ...prev,
            replaceExistingPeriod:
              repVal !== undefined ? Boolean(repVal) : prev.replaceExistingPeriod,
            defaultPeriodFormat:
              periodFmt !== undefined ? String(periodFmt).toLowerCase() : prev.defaultPeriodFormat || 'quarterly',
            autoDismissCompletedJobs: Boolean(
              dbSettings.auto_dismiss_completed_jobs ??
                dbSettings.autoDismissCompletedJobs ??
                prev.autoDismissCompletedJobs
            ),
          };

          try {
            localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(updated));
          } catch {
            // ignore
          }
          return updated;
        });
      }
    } catch (err) {
      console.warn('[-] Failed to sync user settings (using local cache):', err);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    queueMicrotask(() => {
      fetchSettings();
    });
  }, [fetchSettings, isAuthenticated]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {
      console.warn('[-] Failed to persist settings to localStorage:', e);
    }
  }, [settings]);

  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    if (!isAuthenticated) return;
    try {
      const payload = {};
      if (key === 'defaultPeriodFormat') {
        payload.default_period_format = String(value).toLowerCase();
        payload.defaultPeriodFormat = String(value).toLowerCase();
      } else if (key === 'replaceExistingPeriod') {
        payload.replace_existing_period = Boolean(value);
        payload.replaceExistingPeriod = Boolean(value);
      } else {
        payload[key] = value;
      }
      Promise.resolve(updateUserSettingsApi(payload)).catch((e) => {
        console.warn(`[-] Failed to sync setting ${key}:`, e);
      });
    } catch (e) {
      console.warn(`[-] Failed to sync setting ${key}:`, e);
    }
  }, [isAuthenticated]);

  const setReplaceExistingPeriod = useCallback(
    (val) => {
      updateSetting('replaceExistingPeriod', Boolean(val));
    },
    [updateSetting]
  );

  const setDefaultPeriodFormat = useCallback(
    (val) => {
      updateSetting('defaultPeriodFormat', String(val).toLowerCase());
    },
    [updateSetting]
  );

  const setEnableAdaptiveKnowledge = useCallback(
    (val) => {
      updateSetting('enableAdaptiveKnowledge', Boolean(val));
    },
    [updateSetting]
  );

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
      if (isAuthenticated) {
        Promise.resolve(
          updateUserSettingsApi({
            replace_existing_period: true,
            replaceExistingPeriod: true,
            default_period_format: 'quarterly',
            defaultPeriodFormat: 'quarterly',
            auto_dismiss_completed_jobs: false,
          })
        ).catch((e) => {
          console.warn('[-] Failed to reset user settings:', e);
        });
      }
    } catch (e) {
      console.warn('[-] Failed to reset user settings:', e);
    }
  }, [isAuthenticated]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        replaceExistingPeriod: settings.replaceExistingPeriod,
        setReplaceExistingPeriod,
        defaultPeriodFormat: settings.defaultPeriodFormat || 'quarterly',
        setDefaultPeriodFormat,
        enableAdaptiveKnowledge: settings.enableAdaptiveKnowledge !== false,
        setEnableAdaptiveKnowledge,
        updateSetting,
        resetSettings,
        fetchSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
