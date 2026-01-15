import { useState, useCallback, useMemo } from 'react';
import { KernelSimulator, getKernel, resetKernel } from '../simulation/kernel';
import { ProcFsSimulator } from '../simulation/procfs';
import { DebugFsSimulator } from '../simulation/debugfs';
import { TimingSimulator } from '../simulation/timing';
import { CacheSimulator } from '../simulation/cache';
import type { LevelId } from '../types';

interface KernelState {
  kernel: KernelSimulator;
  procfs: ProcFsSimulator;
  debugfs: DebugFsSimulator;
  timing: TimingSimulator;
  cache: CacheSimulator;
}

interface UseKernelReturn extends KernelState {
  reset: () => void;
  configureForLevel: (level: LevelId) => void;
  validateGuess: (guess: bigint) => boolean;
  getActualBase: () => bigint;
}

export const useKernel = (): UseKernelReturn => {
  const [state, setState] = useState<KernelState>(() => {
    const kernel = getKernel();
    return {
      kernel,
      procfs: new ProcFsSimulator(kernel, { kptrRestrict: 0 }),
      debugfs: new DebugFsSimulator(kernel),
      timing: new TimingSimulator(kernel),
      cache: new CacheSimulator(kernel),
    };
  });

  const reset = useCallback(() => {
    const kernel = resetKernel();
    setState({
      kernel,
      procfs: new ProcFsSimulator(kernel, { kptrRestrict: 0 }),
      debugfs: new DebugFsSimulator(kernel),
      timing: new TimingSimulator(kernel),
      cache: new CacheSimulator(kernel),
    });
  }, []);

  const configureForLevel = useCallback(
    (level: LevelId) => {
      const kernel = state.kernel;

      switch (level) {
        case 1:
          // Level 1: kallsyms exposed (kptr_restrict=0)
          setState((prev) => ({
            ...prev,
            procfs: new ProcFsSimulator(kernel, { kptrRestrict: 0, dmesgRestrict: false }),
          }));
          break;

        case 2:
          // Level 2: kallsyms hidden, dmesg leaks
          setState((prev) => ({
            ...prev,
            procfs: new ProcFsSimulator(kernel, { kptrRestrict: 1, dmesgRestrict: false }),
          }));
          break;

        case 3:
          // Level 3: Everything hidden, timing attack
          setState((prev) => ({
            ...prev,
            procfs: new ProcFsSimulator(kernel, { kptrRestrict: 2, dmesgRestrict: true }),
          }));
          break;

        case 4:
          // Level 4: debugfs exposed
          setState((prev) => ({
            ...prev,
            procfs: new ProcFsSimulator(kernel, { kptrRestrict: 2, dmesgRestrict: true }),
          }));
          break;

        case 5:
          // Level 5: Spectre attack
          setState((prev) => ({
            ...prev,
            procfs: new ProcFsSimulator(kernel, { kptrRestrict: 2, dmesgRestrict: true }),
            cache: new CacheSimulator(kernel),
          }));
          break;

        case 6:
          // Level 6: eBPF attack
          setState((prev) => ({
            ...prev,
            procfs: new ProcFsSimulator(kernel, { kptrRestrict: 2, dmesgRestrict: true }),
          }));
          break;
      }
    },
    [state.kernel]
  );

  const validateGuess = useCallback(
    (guess: bigint): boolean => {
      return state.kernel.validateBase(guess);
    },
    [state.kernel]
  );

  const getActualBase = useCallback((): bigint => {
    return state.kernel.getBase();
  }, [state.kernel]);

  return useMemo(
    () => ({
      ...state,
      reset,
      configureForLevel,
      validateGuess,
      getActualBase,
    }),
    [state, reset, configureForLevel, validateGuess, getActualBase]
  );
};
