'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
} from '@vigilant-broccoli/react-lib';
import { X } from 'lucide-react';

const CONFIRM_LABEL = 'Learn';
const CLOSE_LABEL = 'Close';

type LearnWordDialogProps = {
  word: string | null;
  onConfirm: (word: string) => void;
  onCancel: () => void;
};

export const LearnWordDialog = ({
  word,
  onConfirm,
  onCancel,
}: LearnWordDialogProps) => (
  <AlertDialog open={word !== null} onOpenChange={open => !open && onCancel()}>
    <AlertDialogContent className="sm:max-w-[425px]">
      <AlertDialogCancel asChild>
        <button
          type="button"
          aria-label={CLOSE_LABEL}
          className="absolute right-3 top-3 rounded p-1 text-muted-foreground hover:bg-muted"
        >
          <X size={16} />
        </button>
      </AlertDialogCancel>
      <AlertDialogHeader>
        <AlertDialogTitle>Learn &ldquo;{word}&rdquo;?</AlertDialogTitle>
        <AlertDialogDescription className="sr-only">
          Replaces the current word.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter className="flex-row justify-end">
        <AlertDialogAction asChild>
          <Button onClick={() => word && onConfirm(word)}>
            {CONFIRM_LABEL}
          </Button>
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
