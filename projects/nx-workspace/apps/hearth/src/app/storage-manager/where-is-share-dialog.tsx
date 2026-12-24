'use client';

import {
  cn,
  Dialog,
  DialogContent,
  DialogTitle,
  FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
  IconButton,
} from '@vigilant-broccoli/react-lib';
import { WhereIsLabel } from './where-is-label';

type Props = {
  itemId: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const WhereIsShareDialog = ({
  itemId,
  title,
  open,
  onOpenChange,
}: Props) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        className={cn(
          'block w-[calc(100%-2rem)] max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto',
          FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
          'max-sm:flex max-sm:flex-col',
        )}
        style={{ maxWidth: 400 }}
      >
        <div className="relative flex shrink-0 items-center justify-center">
          <IconButton
            variant="ghost"
            icon="arrow-left"
            aria-label="Back"
            onClick={() => onOpenChange(false)}
            className="absolute left-0 sm:hidden"
          />
          <DialogTitle className="mb-3 text-xl font-bold leading-7 tracking-normal text-center">
            Share
          </DialogTitle>
        </div>
        <div className="space-y-4 max-sm:flex max-sm:flex-1 max-sm:flex-col max-sm:justify-center">
          <WhereIsLabel itemId={itemId} title={title} />
        </div>
      </DialogContent>
    </Dialog>
  );
};
