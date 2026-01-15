import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

interface UseTimerReturn {
  time: number;
  isRunning: boolean;
  start: () => void;
  stop: () => number;
  reset: () => void;
  pause: () => void;
  resume: () => void;
}

export const useTimer = (initialTime: number = 0): UseTimerReturn => {
  const [time, setTime] = useState(initialTime);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const accumulatedRef = useRef<number>(initialTime);
  const isRunningRef = useRef(false);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const start = useCallback(() => {
    if (isRunningRef.current) return;

    startTimeRef.current = Date.now();
    accumulatedRef.current = 0;
    setTime(0);
    setIsRunning(true);
    isRunningRef.current = true;

    intervalRef.current = window.setInterval(() => {
      if (startTimeRef.current) {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        setTime(accumulatedRef.current + elapsed);
      }
    }, 1000);
  }, []);

  const stop = useCallback((): number => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    let finalTime = accumulatedRef.current;
    if (startTimeRef.current) {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      finalTime = accumulatedRef.current + elapsed;
    }

    setIsRunning(false);
    isRunningRef.current = false;
    startTimeRef.current = null;
    setTime(finalTime);

    return finalTime;
  }, []);

  const reset = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setTime(0);
    setIsRunning(false);
    isRunningRef.current = false;
    startTimeRef.current = null;
    accumulatedRef.current = 0;
  }, []);

  const pause = useCallback(() => {
    if (!isRunningRef.current) return;

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (startTimeRef.current) {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      accumulatedRef.current += elapsed;
      setTime(accumulatedRef.current);
    }

    setIsRunning(false);
    isRunningRef.current = false;
    startTimeRef.current = null;
  }, []);

  const resume = useCallback(() => {
    if (isRunningRef.current) return;

    startTimeRef.current = Date.now();
    setIsRunning(true);
    isRunningRef.current = true;

    intervalRef.current = window.setInterval(() => {
      if (startTimeRef.current) {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        setTime(accumulatedRef.current + elapsed);
      }
    }, 1000);
  }, []);

  return useMemo(
    () => ({
      time,
      isRunning,
      start,
      stop,
      reset,
      pause,
      resume,
    }),
    [time, isRunning, start, stop, reset, pause, resume]
  );
};
