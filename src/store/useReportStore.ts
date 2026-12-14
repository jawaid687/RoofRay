import { create } from 'zustand';

/** Open state of the one report dialog, so any button can open it and it is mounted once (in App). */
interface ReportState {
  isReportOpen: boolean;
  openReport: () => void;
  closeReport: () => void;
}

export const useReportStore = create<ReportState>((set) => ({
  isReportOpen: false,
  openReport: () => set({ isReportOpen: true }),
  closeReport: () => set({ isReportOpen: false }),
}));
