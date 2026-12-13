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
import { BookOpen, CircleCheck, Loader2, X } from 'lucide-react';

const CONFIRM_LABEL = 'Learn';
const MASTER_LABEL = 'Mastered';
const CLOSE_LABEL = 'Close';

type LearnWordDialogProps = {
  word: string | null;
  // Shown under the word once looked up; `null` while loading.
  definition: string | null;
  onConfirm: (word: string) => void;
  onMaster: (word: string) => void;
  isMastering: boolean;
  onCancel: () => void;
};

export const LearnWordDialog = ({
  word,
  definition,
  onConfirm,
  onMaster,
  isMastering,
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
        <AlertDialogTitle>&ldquo;{word}&rdquo;</AlertDialogTitle>
        <AlertDialogDescription className="sr-only">
          Learn the word, replacing the current one, or mark it as mastered.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <p className="min-h-5 text-sm text-muted-foreground">
        {definition ?? <Loader2 size={16} className="animate-spin" />}
      </p>
      <AlertDialogFooter className="flex-row justify-end gap-2">
        <Button
          variant="outline"
          disabled={isMastering}
          onClick={() => word && onMaster(word)}
        >
          {isMastering ? (
            <Loader2 size={16} className="mr-2 animate-spin" />
          ) : (
            <CircleCheck size={16} className="mr-2" />
          )}
          {MASTER_LABEL}
        </Button>
        <AlertDialogAction asChild>
          <Button
            disabled={isMastering}
            onClick={() => word && onConfirm(word)}
          >
            <BookOpen size={16} className="mr-2" />
            {CONFIRM_LABEL}
          </Button>
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
