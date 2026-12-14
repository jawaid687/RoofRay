import React from 'react';
import { useDialogA11y } from '../../../hooks/useDialogA11y';
import { isBackdropClick } from '../../../hooks/dialogFocus';

interface DialogProps {
  /** Called on Escape and on a click on the backdrop itself. */
  onClose: () => void;
  /** Id of the heading that names the dialog. */
  labelledBy: string;
  children: React.ReactNode;
  /** Classes of the dialog box. */
  className?: string;
  /** Classes of the full-screen backdrop that centres the box. */
  backdropClassName?: string;
  /** Id of the backdrop element. */
  id?: string;
}

/**
 * A modal dialog shell. Render it only while open: focus moves in on mount, Tab and Shift+Tab
 * stay inside, Escape and a backdrop click close it, and focus returns to the opener on unmount.
 */
export function Dialog({ onClose, labelledBy, children, className = '', backdropClassName = '', id }: DialogProps) {
  const dialogRef = useDialogA11y<HTMLDivElement>(true, onClose);
  return (
    <div
      id={id}
      className={backdropClassName}
      onClick={(e) => {
        if (isBackdropClick(e.target, e.currentTarget)) onClose();
      }}
    >
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1} className={className}>
        {children}
      </div>
    </div>
  );
}
