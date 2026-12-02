export const MAX_HISTORY_ENTRIES = 50;
export const COALESCE_WINDOW_MS = 450;

export interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
  lastCommitKey: string | null;
  lastCommitAt: number;
}

export function createHistory<T>(initial: T): HistoryState<T> {
  return {
    past: [],
    present: initial,
    future: [],
    lastCommitKey: null,
    lastCommitAt: 0,
  };
}

export function pushHistory<T>(
  state: HistoryState<T>,
  next: T,
  coalesceKey?: string,
  now = Date.now()
): HistoryState<T> {
  const shouldCoalesce =
    Boolean(coalesceKey) &&
    state.lastCommitKey === coalesceKey &&
    now - state.lastCommitAt <= COALESCE_WINDOW_MS;

  if (shouldCoalesce) {
    return {
      past: state.past,
      present: next,
      future: [],
      lastCommitKey: coalesceKey ?? null,
      lastCommitAt: now,
    };
  }

  const nextPast = [...state.past, state.present];
  const trimmedPast =
    nextPast.length > MAX_HISTORY_ENTRIES
      ? nextPast.slice(nextPast.length - MAX_HISTORY_ENTRIES)
      : nextPast;

  return {
    past: trimmedPast,
    present: next,
    future: [],
    lastCommitKey: coalesceKey ?? null,
    lastCommitAt: now,
  };
}

/**
 * Replaces the current snapshot in-place without pushing a new undo entry
 * (used during pointer scrubbing so a drag collapses to a single undo step).
 */
export function replacePresentHistory<T>(
  state: HistoryState<T>,
  next: T
): HistoryState<T> {
  return {
    ...state,
    present: next,
    future: [],
  };
}

export function undoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.past.length === 0) return state;
  const previous = state.past[state.past.length - 1];
  const nextPast = state.past.slice(0, -1);
  return {
    past: nextPast,
    present: previous,
    future: [state.present, ...state.future],
    lastCommitKey: null,
    lastCommitAt: 0,
  };
}

export function redoHistory<T>(state: HistoryState<T>): HistoryState<T> {
  if (state.future.length === 0) return state;
  const next = state.future[0];
  const nextFuture = state.future.slice(1);
  return {
    past: [...state.past, state.present],
    present: next,
    future: nextFuture,
    lastCommitKey: null,
    lastCommitAt: 0,
  };
}

export function canUndo<T>(state: HistoryState<T>): boolean {
  return state.past.length > 0;
}

export function canRedo<T>(state: HistoryState<T>): boolean {
  return state.future.length > 0;
}
