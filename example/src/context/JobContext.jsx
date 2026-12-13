/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  startEtlJob,
  getEtlJobProgress,
  cancelEtlJob,
  pauseEtlJob,
  resumeEtlJob,
  invalidateApiCache,
} from '../api/borderoApi';
import { useNotifications } from './NotificationContext';

export const JobContext = createContext(null);

export function JobProvider({ children }) {
  const { addNotification } = useNotifications();

  const [jobs, setJobs] = useState(() => {
    try {
      const savedJobId = sessionStorage.getItem('active_etl_job_id');
      const savedCedant = sessionStorage.getItem('active_etl_cedant_name');
      const savedTotal = Number(sessionStorage.getItem('active_etl_total_files')) || 1;
      if (savedJobId) {
        return [
          {
            id: savedJobId,
            jobId: savedJobId,
            status: 'PROCESSING',
            progress: 10,
            stepMessage: 'Resuming file processing monitor...',
            currentFile: 1,
            totalFiles: savedTotal,
            cedantName: savedCedant || 'Bordereau',
            cob: 'FIRE',
            period: '',
            rowsStaged: 0,
            results: null,
            error: null,
            startedAt: Date.now(),
            elapsedSec: '0.0',
          },
        ];
      }
    } catch {
      // Fallback
    }
    return [];
  });

  const [isOpen, setIsOpen] = useState(() => jobs.length > 0);
  const [isMinimized, setIsMinimized] = useState(false);

  const pollIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const jobsRef = useRef(jobs);
  const notifiedJobsRef = useRef(new Set());

  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  useEffect(() => {
    try {
      const active = jobs.find(
        (j) =>
          j.status === 'PROCESSING' ||
          j.status === 'AWAITING_COMMIT' ||
          j.status === 'PAUSED'
      );
      if (active && active.jobId) {
        sessionStorage.setItem('active_etl_job_id', active.jobId);
        sessionStorage.setItem('active_etl_cedant_name', active.cedantName || 'Bordereau');
        sessionStorage.setItem('active_etl_total_files', String(active.totalFiles || 1));
      } else {
        sessionStorage.removeItem('active_etl_job_id');
        sessionStorage.removeItem('active_etl_cedant_name');
        sessionStorage.removeItem('active_etl_total_files');
      }
    } catch {
      // ignore
    }
  }, [jobs]);

  const hasRunningJobs = jobs.some((j) => j.status === 'PROCESSING');

  useEffect(() => {
    if (hasRunningJobs) {
      timerIntervalRef.current = setInterval(() => {
        setJobs((prevJobs) =>
          prevJobs.map((j) => {
            if (j.status === 'PROCESSING' && j.startedAt) {
              const diff = ((Date.now() - j.startedAt) / 1000).toFixed(1);
              return { ...j, elapsedSec: diff };
            }
            return j;
          })
        );
      }, 500);
    } else if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [hasRunningJobs]);

  // Kunci stabil daftar job aktif agar update stopwatch elapsedSec (tiap 500ms) TIDAK mereset interval polling (1000ms)
  const activePollKey = jobs
    .filter(
      (j) =>
        j.jobId &&
        (j.status === 'PROCESSING' ||
          j.status === 'PAUSED' ||
          j.status === 'AWAITING_COMMIT' ||
          j.status === 'PENDING' ||
          j.status === 'QUEUED')
    )
    .map((j) => `${j.jobId}:${j.status}`)
    .sort()
    .join('|');

  useEffect(() => {
    if (!activePollKey) {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      return;
    }

    let isPolling = false;
    let consecutivePollErrors = 0;

    const runPoll = async () => {
      if (isPolling) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      isPolling = true;

      try {
        const currentActive = jobsRef.current.filter(
          (j) =>
            j.jobId &&
            (j.status === 'PROCESSING' ||
              j.status === 'PAUSED' ||
              j.status === 'AWAITING_COMMIT' ||
              j.status === 'PENDING' ||
              j.status === 'QUEUED')
        );

        for (const job of currentActive) {
          try {
            const res = await getEtlJobProgress(job.jobId);
            consecutivePollErrors = 0;
            const data = res?.data;
            if (!data) continue;

            if (data.status === 'COMPLETED' && !notifiedJobsRef.current.has(data.job_id)) {
              notifiedJobsRef.current.add(data.job_id);
              invalidateApiCache();
              const totalRows =
                (data.results || []).reduce(
                  (acc, r) =>
                    acc + (r.total_rows_loaded || r.rows_loaded || r.rows_inserted || 0),
                  0
                ) ||
                data.rows_loaded ||
                data.rows_staged ||
                0;
              if (addNotification) {
                addNotification({
                  title: `Import Completed: ${job.cedantName || 'Partner'}`,
                  message: `Bordereau ${job.cedantName || 'Partner'} (${job.cob || 'COB'} — ${
                    job.period || 'Period'
                  }) loaded successfully (${Number(totalRows).toLocaleString('en-US')} rows).`,
                  category: 'etl',
                  type: 'success',
                  actionUrl: '/history',
                  meta: {
                    results: data.results || [],
                    totalRows,
                    cedantName: job.cedantName,
                    cob: job.cob,
                    period: job.period,
                    durationSec: job.elapsedSec,
                  },
                });
              }
            } else if (data.status === 'FAILED' && !notifiedJobsRef.current.has(data.job_id)) {
              notifiedJobsRef.current.add(data.job_id);
              if (addNotification) {
                addNotification({
                  title: 'Import Failed',
                  message: `Processing for ${job.cedantName || 'Partner'} failed: ${
                    data.error || 'An unexpected error occurred.'
                  }`,
                  category: 'etl',
                  type: 'error',
                  actionUrl: '/upload',
                });
              }
            } else if (
              data.status === 'AWAITING_COMMIT' &&
              !notifiedJobsRef.current.has(`awaiting-${data.job_id}`)
            ) {
              notifiedJobsRef.current.add(`awaiting-${data.job_id}`);
              if (addNotification) {
                addNotification({
                  title: 'Awaiting Commit Approval',
                  message: `Staging for ${job.cedantName || 'Partner'} completed (${Number(
                    data.rows_staged || 0
                  ).toLocaleString('en-US')} rows). Confirm to commit records.`,
                  category: 'etl',
                  type: 'warning',
                  actionUrl: '/upload',
                });
              }
            }

            setJobs((prevJobs) =>
              prevJobs.map((j) => {
                if (j.jobId !== data.job_id) return j;
                // Jangan biarkan respons polling tertunda menimpa status terminal (CANCELLED/COMPLETED/FAILED)
                if (j.status === 'CANCELLED' || j.status === 'COMPLETED' || j.status === 'FAILED') {
                  return j;
                }

                const newStartedAt =
                  data.status === 'PROCESSING' && !j.startedAt ? Date.now() : j.startedAt;

                const calcRowsLoaded =
                  data.rows_loaded ||
                  (data.results || []).reduce(
                    (acc, r) =>
                      acc + (r.total_rows_loaded || r.rows_loaded || r.rows_inserted || 0),
                    0
                  ) ||
                  j.rows_loaded ||
                  0;

                return {
                  ...j,
                  progress: data.progress ?? j.progress,
                  stepMessage: data.step_message || j.stepMessage,
                  currentFile: data.current_file ?? j.currentFile,
                  totalFiles: data.total_files ?? j.totalFiles,
                  status: data.status,
                  rowsStaged: data.rows_staged ?? j.rowsStaged,
                  rows_loaded: calcRowsLoaded,
                  results: data.results || j.results,
                  error: data.error || null,
                  startedAt: newStartedAt,
                };
              })
            );
          } catch (jobErr) {
            const status = jobErr?.response?.status;
            if (status === 404 || status === 401 || status === 403) {
              setJobs((prevJobs) => prevJobs.filter((j) => j.jobId !== job.jobId));
              continue;
            }
            consecutivePollErrors += 1;
            if (consecutivePollErrors >= 5) {
              setJobs((prevJobs) =>
                prevJobs.map((j) =>
                  j.jobId === job.jobId
                    ? { ...j, status: 'FAILED', error: 'Connection lost while monitoring job progress.' }
                    : j
                )
              );
            }
            console.warn(`[-] Polling error for job ${job.jobId}:`, jobErr);
          }
        }
      } finally {
        isPolling = false;
      }
    };

    runPoll();
    pollIntervalRef.current = setInterval(runPoll, 1000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [activePollKey, addNotification]);

  const startJob = useCallback(async (payload, meta = {}) => {
    const totalFiles = (payload?.files || []).length || 1;
    const cedantName = meta.cedantName || payload.cedant_name || 'Bordereau';
    const cob = meta.cob || payload?.files?.[0]?.cob || 'FIRE';
    const period = meta.period || payload?.files?.[0]?.period || '';

    const res = await startEtlJob(payload);
    const newJobId = res?.job_id;
    if (!newJobId) {
      throw new Error('Failed to start processing queue on server.');
    }

    const isCurrentlyBusy = jobsRef.current.some(
      (j) => j.status === 'PROCESSING' || j.status === 'AWAITING_COMMIT'
    );

    const initialStatus = isCurrentlyBusy ? 'PENDING' : 'PROCESSING';
    const initialMsg = isCurrentlyBusy
      ? 'Waiting in processing queue...'
      : 'Preparing files for processing...';

    const newJob = {
      id: newJobId,
      jobId: newJobId,
      status: initialStatus,
      progress: isCurrentlyBusy ? 0 : 5,
      stepMessage: initialMsg,
      currentFile: isCurrentlyBusy ? 0 : 1,
      totalFiles,
      cedantName,
      cob,
      period,
      rowsStaged: 0,
      rows_loaded: 0,
      results: null,
      error: null,
      startedAt: isCurrentlyBusy ? null : Date.now(),
      elapsedSec: '0.0',
    };

    setJobs((prev) => {
      const existing = prev.filter(
        (j) => j.id !== newJobId && !(j.status === 'FAILED' && j.cedantName === cedantName)
      );
      return [...existing, newJob];
    });

    setIsOpen(true);
    setIsMinimized(false);
    return res;
  }, []);

  const pauseJob = useCallback(async (targetId) => {
    const job = jobsRef.current.find((j) => j.id === targetId || j.jobId === targetId);
    if (!job || !job.jobId) return;

    try {
      await pauseEtlJob(job.jobId);
    } catch (err) {
      console.warn('[-] Failed to send pause signal:', err);
    }

    setJobs((prev) =>
      prev.map((j) => {
        if (j.id === job.id || j.jobId === job.jobId) {
          return {
            ...j,
            status: 'PAUSED',
            stepMessage: 'Processing paused. Awaiting confirmation before committing records.',
          };
        }
        return j;
      })
    );
  }, []);

  const resumeJob = useCallback(async (targetId) => {
    const job = jobsRef.current.find((j) => j.id === targetId || j.jobId === targetId);
    if (!job || !job.jobId) return;

    try {
      await resumeEtlJob(job.jobId);
    } catch (err) {
      console.warn('[-] Failed to send resume signal:', err);
    }

    setJobs((prev) =>
      prev.map((j) => {
        if (j.id === job.id || j.jobId === job.jobId) {
          return {
            ...j,
            status: 'PROCESSING',
            stepMessage: 'Committing validated records to the repository...',
          };
        }
        return j;
      })
    );
  }, []);

  const cancelJob = useCallback(
    async (targetId) => {
      const job = jobsRef.current.find((j) => j.id === targetId || j.jobId === targetId);
      if (!job) return;
      if (job.status === 'CANCELLED' || job.status === 'COMPLETED' || job.status === 'FAILED') return;

      // Hentikan polling segera sebelum menunggu round-trip API cancel
      setJobs((prev) =>
        prev.map((j) => {
          if (j.id === job.id || j.jobId === job.jobId) {
            return {
              ...j,
              status: 'CANCELLED',
              stepMessage: 'Processing cancelled by operator.',
            };
          }
          return j;
        })
      );

      if (job.jobId) {
        try {
          await cancelEtlJob(job.jobId);
        } catch (e) {
          console.warn('[-] Failed to cancel job:', e);
        }
      }

      if (addNotification) {
        addNotification({
          title: 'Import Cancelled',
          message: `Bordereau processing for ${job.cedantName || 'Partner'} was cancelled.`,
          category: 'etl',
          type: 'info',
          actionUrl: '/upload',
        });
      }
    },
    [addNotification]
  );

  const dismissJob = useCallback((targetId) => {
    setJobs((prev) => prev.filter((j) => j.id !== targetId && j.jobId !== targetId));
  }, []);

  const clearFinishedJobs = useCallback(() => {
    setJobs((prev) =>
      prev.filter(
        (j) =>
          j.status === 'PROCESSING' ||
          j.status === 'PENDING' ||
          j.status === 'PAUSED' ||
          j.status === 'AWAITING_COMMIT'
      )
    );
  }, []);

  const waitForJob = useCallback((targetId, onUpdate, signal) => {
    return new Promise((resolve, reject) => {
      const checkInterval = setInterval(() => {
        if (signal?.aborted) {
          clearInterval(checkInterval);
          reject(new Error('Canceled'));
          return;
        }

        const current = jobsRef.current.find((j) => j.id === targetId || j.jobId === targetId);
        if (!current) return;

        if (onUpdate && typeof onUpdate === 'function') {
          onUpdate(current);
        }

        if (current.status === 'COMPLETED') {
          clearInterval(checkInterval);
          resolve(current);
          return;
        }

        if (current.status === 'FAILED') {
          clearInterval(checkInterval);
          reject(new Error(current.error || 'An error occurred during file processing.'));
          return;
        }

        if (current.status === 'CANCELLED') {
          clearInterval(checkInterval);
          reject(new Error('Canceled'));
          return;
        }
      }, 200);
    });
  }, []);

  const activeJob =
    jobs.find(
      (j) =>
        j.status === 'PROCESSING' ||
        j.status === 'AWAITING_COMMIT' ||
        j.status === 'PAUSED' ||
        j.status === 'PENDING'
    ) ||
    jobs[jobs.length - 1] ||
    null;

  return (
    <JobContext.Provider
      value={{
        jobs,
        job: activeJob,
        isOpen: isOpen && jobs.length > 0,
        isMinimized,
        elapsedSec: activeJob?.elapsedSec || '0.0',
        setIsOpen,
        setIsMinimized,
        startJob,
        pauseJob,
        resumeJob,
        cancelJob,
        dismissJob,
        clearFinishedJobs,
        waitForJob,
      }}
    >
      {children}
    </JobContext.Provider>
  );
}

export function useJob() {
  const ctx = useContext(JobContext);
  if (!ctx) {
    throw new Error('useJob must be used within a JobProvider');
  }
  return ctx;
}
