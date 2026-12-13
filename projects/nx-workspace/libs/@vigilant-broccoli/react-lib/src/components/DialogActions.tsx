import { ComponentProps, ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';
import { cn } from '../utils/cn';

export const DIALOG_CANCEL_LABEL = 'Cancel';

export interface DialogActionsProps {
  onCancel: () => void;
  cancelLabel?: ReactNode;
  submitLabel: ReactNode;
  /** Omit inside a `<form>` so the submit button submits it. */
  onSubmit?: () => void;
  submitDisabled?: boolean;
  submitVariant?: ComponentProps<typeof Button>['variant'];
  /** Shows a spinner on the submit button and disables both buttons. */
  submitting?: boolean;
  className?: string;
}

// The footer of a form dialog: Cancel (with an × icon) and the submit button,
// right-aligned, side by side on every screen size.
export const DialogActions = ({
  onCancel,
  cancelLabel = DIALOG_CANCEL_LABEL,
  submitLabel,
  onSubmit,
  submitDisabled,
  submitVariant,
  submitting,
  className,
}: DialogActionsProps) => (
  <div className={cn('flex justify-end gap-2', className)}>
    <Button
      type="button"
      variant="outline"
      onClick={onCancel}
      disabled={submitting}
    >
      <X size={14} />
      {cancelLabel}
    </Button>
    <Button
      type={onSubmit ? 'button' : 'submit'}
      variant={submitVariant}
      onClick={onSubmit}
      loading={submitting}
      disabled={submitDisabled}
    >
      {submitLabel}
    </Button>
  </div>
);
