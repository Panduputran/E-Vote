/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  startValidationJob,
  getActiveValidationJob,
  getValidationJobProgress,
  cancelValidationJob,
  invalidateApiCache,
} from '../api/borderoApi';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';

export const ValidationJobContext = createContext(null);

function clearValSessionStorage() {
  try {
    sessionStorage.removeItem('active_val_job_id');
    sessionStorage.removeItem('active_val_cedant_name');
    sessionStorage.removeItem('active_val_cedant_code');
    sessionStorage.removeItem('active_val_category');
    sessionStorage.removeItem('active_val_started_at');
  } catch {
    // ignore
  }
}

export function ValidationJobProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { addNotification } = useNotifications();
  const [validationJob, setValidationJob] = useState(() => {
    try {
      const savedValJobId = sessionStorage.getItem('active_val_job_id');
      const savedValCedantName = sessionStorage.getItem('active_val_cedant_name');
      const savedValCedantCode = sessionStorage.getItem('active_val_cedant_code');
      const savedValCategory = sessionStorage.getItem('active_val_category') || 'PREMI';
      const savedValStartedAt =
        Number(sessionStorage.getItem('active_val_started_at')) || Date.now();
      if (savedValJobId) {
        return {
          jobId: savedValJobId,
          status: 'PROCESSING',
          progress: 15,
          stepMessage: 'Resuming SAS Viya validation monitoring...',
          cedant: savedValCedantCode || 'LT043',
          cedantName: savedValCedantName || savedValCedantCode || 'Bordero',
          category: savedValCategory,
          cob: 'FIRE',
          results: null,
          error: null,
          startedAt: savedValStartedAt,
        };
      }
    } catch {
      // Fallback
    }
    return null;
  });

  const [isValOpen, setIsValOpen] = useState(() => Boolean(validationJob?.jobId));
  const [isValMinimized, setIsValMinimized] = useState(false);
  const [valElapsedSec, setValElapsedSec] = useState('0.0');

  const valPollIntervalRef = useRef(null);
  const valTimerIntervalRef = useRef(null);
  const activeValJobIdRef = useRef(validationJob?.jobId || null);
  const completedDispatchedRef = useRef(null);

  const isValidationRunning =
    validationJob?.status === 'PROCESSING' || validationJob?.status === 'QUEUED';

  const syncActiveValidationJob = useCallback(async () => {
    try {
      const res = await getActiveValidationJob();
      const active = res?.active_job;
      if (active && (active.status === 'QUEUED' || active.status === 'PROCESSING')) {
        const startedEpochMs = active.created_at_epoch
          ? Math.round(active.created_at_epoch * 1000)
          : Date.now();
        const cedantLabel = active.cedant_name || active.cedant || 'Bordero';

        try {
          sessionStorage.setItem('active_val_job_id', active.job_id);
          sessionStorage.setItem('active_val_cedant_name', cedantLabel);
          sessionStorage.setItem('active_val_cedant_code', active.cedant || 'LT043');
          sessionStorage.setItem('active_val_category', active.category || 'PREMI');
          sessionStorage.setItem('active_val_started_at', String(startedEpochMs));
        } catch {
          // ignore
        }

        setValidationJob({
          jobId: active.job_id,
          status: active.status,
          progress: active.progress ?? 15,
          stepMessage: active.step_message || 'Executing Treaty RU validation script...',
          cedant: active.cedant || 'LT043',
          cedantName: cedantLabel,
          category: active.category || 'PREMI',
          cob: active.cob || 'FIRE',
          results: active.results || null,
          error: active.error || null,
          startedAt: startedEpochMs,
        });
        setIsValOpen(true);
        return active;
      }
    } catch {
      // Silently ignore if unauthenticated on /login or network offline
    }
    return null;
  }, []);

  // Check active server-side validation job only when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    queueMicrotask(() => syncActiveValidationJob());
  }, [isAuthenticated, syncActiveValidationJob]);

  // Validation elapsed time stopwatch
  useEffect(() => {
    if (validationJob?.status === 'PROCESSING' || validationJob?.status === 'QUEUED') {
      const start = validationJob.startedAt || Date.now();
      valTimerIntervalRef.current = setInterval(() => {
        const diff = Math.max(0, (Date.now() - start) / 1000).toFixed(1);
        setValElapsedSec(diff);
      }, 500);
    } else {
      if (valTimerIntervalRef.current) clearInterval(valTimerIntervalRef.current);
    }

    return () => {
      if (valTimerIntervalRef.current) clearInterval(valTimerIntervalRef.current);
    };
  }, [validationJob?.status, validationJob?.startedAt]);

  // Polling loop for active validation job
  useEffect(() => {
    const currentValJobId = validationJob?.jobId;
    activeValJobIdRef.current = currentValJobId;

    if (
      !currentValJobId ||
      (validationJob.status !== 'QUEUED' && validationJob.status !== 'PROCESSING')
    ) {
      if (valPollIntervalRef.current) {
        clearInterval(valPollIntervalRef.current);
        valPollIntervalRef.current = null;
      }
      return;
    }

    let isPolling = false;

    valPollIntervalRef.current = setInterval(async () => {
      if (isPolling || !activeValJobIdRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      isPolling = true;

      try {
        const res = await getValidationJobProgress(activeValJobIdRef.current);
        const data = res?.data;
        if (!data) {
          isPolling = false;
          return;
        }

        setValidationJob((prev) => {
          if (!prev || prev.jobId !== data.job_id) return prev;

          const updated = {
            ...prev,
            progress: data.progress ?? prev.progress,
            stepMessage: data.step_message || prev.stepMessage,
            cedant: data.cedant || prev.cedant,
            cedantName: data.cedant_name || prev.cedantName,
            category: data.category || prev.category,
            status: data.status,
            results: data.results || prev.results,
            error: data.error || null,
          };

          if (data.status === 'COMPLETED') {
            clearValSessionStorage();
            invalidateApiCache('validation');
            invalidateApiCache();

            if (completedDispatchedRef.current !== data.job_id) {
              completedDispatchedRef.current = data.job_id;
              const cedantLabel = data.cedant_name || prev.cedantName || data.cedant || prev.cedant || 'Bordereau';
              const catLabel = String(data.category || prev.category || 'PREMI').toUpperCase();
              addNotification({
                title: `Validation Completed: ${cedantLabel}`,
                message: `SAS Viya validation (${catLabel}) for ${cedantLabel} completed successfully.`,
                category: 'validation',
                type: 'success',
                actionUrl: '/validasi-bordero',
              });
              window.dispatchEvent(
                new CustomEvent('validation-job-completed', {
                  detail: {
                    jobId: data.job_id,
                    cedant: data.cedant || prev.cedant,
                    cedantName: data.cedant_name || prev.cedantName,
                    category: data.category || prev.category,
                    results: data.results,
                  },
                })
              );
            }
          } else if (data.status === 'FAILED' || data.status === 'CANCELLED') {
            clearValSessionStorage();
            if (completedDispatchedRef.current !== `${data.job_id}-${data.status}`) {
              completedDispatchedRef.current = `${data.job_id}-${data.status}`;
              const cedantLabel = data.cedant_name || prev.cedantName || data.cedant || prev.cedant || 'Bordereau';
              addNotification({
                title: data.status === 'FAILED' ? `Validation Failed: ${cedantLabel}` : `Validation Cancelled: ${cedantLabel}`,
                message:
                  data.status === 'FAILED'
                    ? `SAS Viya validation for ${cedantLabel} failed: ${data.error || 'Unexpected validation error.'}`
                    : `SAS Viya validation for ${cedantLabel} was cancelled.`,
                category: 'validation',
                type: data.status === 'FAILED' ? 'error' : 'warning',
                actionUrl: '/validasi-bordero',
              });
            }
          }

          return updated;
        });
      } catch (err) {
        const status = err?.response?.status;
        if (status === 404 || status === 401 || status === 403) {
          clearValSessionStorage();
          setValidationJob(null);
          setIsValOpen(false);
        } else {
          console.warn('[-] Failed polling validation job progress:', err);
        }
      } finally {
        isPolling = false;
      }
    }, 1500);

    return () => {
      if (valPollIntervalRef.current) {
        clearInterval(valPollIntervalRef.current);
        valPollIntervalRef.current = null;
      }
    };
  }, [validationJob?.jobId, validationJob?.status, addNotification]);

  const startValidation = useCallback(async (payload = {}, meta = {}) => {
    const res = await startValidationJob(payload);
    const newJobId = res?.job_id;
    if (!newJobId) {
      throw new Error('Failed to start validation job on server.');
    }

    const cedantCode = res.cedant || payload.cedant || 'LT043';
    const cedantName =
      meta.cedantName || res.cedant_name || payload.cedant_name || cedantCode;
    const category = res.category || payload.category || 'PREMI';
    const nowMs = Date.now();

    try {
      sessionStorage.setItem('active_val_job_id', newJobId);
      sessionStorage.setItem('active_val_cedant_name', cedantName);
      sessionStorage.setItem('active_val_cedant_code', cedantCode);
      sessionStorage.setItem('active_val_category', category);
      sessionStorage.setItem('active_val_started_at', String(nowMs));
    } catch {
      // ignore
    }

    setValidationJob({
      jobId: newJobId,
      status: 'PROCESSING',
      progress: 5,
      stepMessage: 'Initializing SAS Viya session...',
      cedant: cedantCode,
      cedantName,
      category,
      cob: res.cob || payload.cob || 'FIRE',
      results: null,
      error: null,
      startedAt: nowMs,
    });

    setIsValOpen(true);
    setIsValMinimized(false);
    return res;
  }, []);

  const cancelValidation = useCallback(async () => {
    const targetId = activeValJobIdRef.current;
    if (!targetId) return;
    try {
      await cancelValidationJob(targetId);
    } catch (e) {
      console.warn('[-] Failed cancelling validation job:', e);
    }
    setValidationJob((prev) =>
      prev
        ? { ...prev, status: 'CANCELLED', stepMessage: 'Validation cancelled by user.' }
        : null
    );
    clearValSessionStorage();
  }, []);

  const dismissValidation = useCallback(() => {
    setIsValOpen(false);
    setIsValMinimized(false);
    setValidationJob(null);
    clearValSessionStorage();
  }, []);

  return (
    <ValidationJobContext.Provider
      value={{
        validationJob,
        isValOpen,
        isValMinimized,
        valElapsedSec,
        isValidationRunning,
        setIsValOpen,
        setIsValMinimized,
        startValidation,
        cancelValidation,
        dismissValidation,
        syncActiveValidationJob,
      }}
    >
      {children}
    </ValidationJobContext.Provider>
  );
}

export function useValidationJob() {
  const ctx = useContext(ValidationJobContext);
  if (!ctx) {
    throw new Error('useValidationJob must be used within a ValidationJobProvider');
  }
  return ctx;
}

