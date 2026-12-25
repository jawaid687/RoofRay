import type { AnalysisStatus } from '../types';

interface AnalysisStore {
  getState(): { analysisStatus: AnalysisStatus };
  subscribe(listener: (state: { analysisStatus: AnalysisStatus }) => void): () => void;
}

/** Resolves once no roof analysis is running, whether it finished, failed or was cancelled. */
export function analysisSettled(store: AnalysisStore): Promise<void> {
  if (store.getState().analysisStatus !== 'analyzing') return Promise.resolve();
  return new Promise((resolve) => {
    const stop = store.subscribe((state) => {
      if (state.analysisStatus === 'analyzing') return;
      stop();
      resolve();
    });
  });
}
