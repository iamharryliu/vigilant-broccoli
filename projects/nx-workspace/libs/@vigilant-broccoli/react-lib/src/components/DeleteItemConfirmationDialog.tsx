import { X } from 'lucide-react';
import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './AlertDialog';
import { Button } from './Button';

const DEFAULT_DELETE_LABEL = 'Delete';
const DEFAULT_CANCEL_LABEL = 'Cancel';
const DEFAULT_DELETE_TITLE = 'Delete Item';
const DEFAULT_DELETE_DESCRIPTION = 'Are you sure you want to delete this item?';

export const DeleteItemConfirmationDialog = ({
  deleteItem,
  open,
  onOpenChange,
  title = DEFAULT_DELETE_TITLE,
  description = DEFAULT_DELETE_DESCRIPTION,
  confirmLabel = DEFAULT_DELETE_LABEL,
  cancelLabel = DEFAULT_CANCEL_LABEL,
}: {
  deleteItem: () => Promise<void>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <AlertDialog
      open={isControlled ? open : internalOpen}
      onOpenChange={setOpen}
    >
      {!isControlled && (
        <AlertDialogTrigger asChild>
          <Button className="w-min" variant="destructive">
            {confirmLabel}
          </Button>
        </AlertDialogTrigger>
      )}
      <AlertDialogContent className="sm:max-w-[425px]">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="flex-row justify-end gap-2 space-x-0">
          <AlertDialogCancel asChild>
            <Button variant="outline">{cancelLabel}</Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              variant="destructive"
              onClick={async event => {
                event.preventDefault();
                // A rejection means the delete failed and the caller reports
                // it; closing keeps that report visible instead of behind
                // the dialog.
                await deleteItem().catch(() => undefined);
                setOpen(false);
              }}
            >
              {confirmLabel}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
        <AlertDialogCancel className="absolute right-6 top-6 flex h-[1.125rem] w-4 items-center justify-center rounded-sm border-0 bg-transparent p-0 opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
          <X className="h-4 w-4" />
          <span className="sr-only">{cancelLabel}</span>
        </AlertDialogCancel>
      </AlertDialogContent>
    </AlertDialog>
  );
};
