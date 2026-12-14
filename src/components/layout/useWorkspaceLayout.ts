import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { getWorkspaceLayout, WorkspaceLayout } from './workspaceLayout';

const read = (): WorkspaceLayout =>
  typeof window === 'undefined' ? 'side' : getWorkspaceLayout(window.innerWidth, window.innerHeight);

/** The workspace layout for the current window: 'sheet' on portrait screens below 1024px, else 'side'. */
export function useWorkspaceLayout(): WorkspaceLayout {
  const [layout, setLayout] = useState<WorkspaceLayout>(read);
  useEffect(() => {
    const update = () => setLayout(read());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);
  return layout;
}

/**
 * How far (CSS px) the 3D picture is shifted up so the scene centre sits in the part of the canvas
 * the bottom sheet leaves visible. Set when the sheet settles on a snap (never while dragging), read
 * inside the canvas by SheetViewOffset. 0 in the side layout.
 */
export const useSheetViewShift = create<{ shiftPx: number }>(() => ({ shiftPx: 0 }));
