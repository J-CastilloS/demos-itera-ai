'use client';

import { useEffect, useRef, useCallback } from 'react';

interface SmartPollingOptions {
  onPoll: () => Promise<void>;
  shouldContinue: () => boolean;
  initialInterval?: number;
  maxInterval?: number;
  backoffMultiplier?: number;
  maxRetries?: number;
}

export const useSmartPolling = ({
  onPoll,
  shouldContinue,
  initialInterval = 2000,
  maxInterval = 30000,
  backoffMultiplier = 1.5,
  maxRetries = 50
}: SmartPollingOptions) => {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const currentIntervalRef = useRef(initialInterval);
  const retriesRef = useRef(0);
  const startTimeRef = useRef<number>(Date.now());

  const clearPolling = useCallback(() => {
    if (intervalRef.current) {
      clearTimeout(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const scheduleNextPoll = useCallback(() => {
    if (!shouldContinue() || retriesRef.current >= maxRetries) {
      clearPolling();
      return;
    }

    intervalRef.current = setTimeout(async () => {
      try {
        await onPoll();
        retriesRef.current += 1;
        
        // Increase interval with backoff, but cap at maxInterval
        currentIntervalRef.current = Math.min(
          currentIntervalRef.current * backoffMultiplier,
          maxInterval
        );
        
        scheduleNextPoll();
      } catch (error) {
        console.error('Polling error:', error);
        // On error, continue polling but with longer interval
        currentIntervalRef.current = Math.min(
          currentIntervalRef.current * 2,
          maxInterval
        );
        scheduleNextPoll();
      }
    }, currentIntervalRef.current);
  }, [onPoll, shouldContinue, maxRetries, maxInterval, backoffMultiplier, clearPolling]);

  const startPolling = useCallback(() => {
    startTimeRef.current = Date.now();
    currentIntervalRef.current = initialInterval;
    retriesRef.current = 0;
    scheduleNextPoll();
  }, [initialInterval, scheduleNextPoll]);

  const getPollingStats = useCallback(() => {
    const elapsedTime = Date.now() - startTimeRef.current;
    return {
      elapsedTime,
      currentInterval: currentIntervalRef.current,
      retries: retriesRef.current,
      isActive: intervalRef.current !== null
    };
  }, []);

  useEffect(() => {
    return clearPolling;
  }, [clearPolling]);

  return {
    startPolling,
    clearPolling,
    getPollingStats
  };
};

export default useSmartPolling;