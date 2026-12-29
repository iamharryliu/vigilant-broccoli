'use client';
import { useRouter } from 'next/navigation';
import { QuickLinksDialog } from '@vigilant-broccoli/react-lib-quick-links';
import { QUICK_LINKS } from '../constants/quick-links';
import { toEmbedRoute } from '@vigilant-broccoli/common-js';
import { isDesktopEmbedEnvironment } from '../utils/embed.utils';
import { handleCopied, handleShellExecute } from '../utils/quick-links.utils';
import { useJournalContactLinks } from '../hooks/useJournalContactLinks';

type SearchDialogComponentProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function SearchDialogComponent({
  open,
  onOpenChange,
}: SearchDialogComponentProps) {
  const router = useRouter();
  const phoneLinks = useJournalContactLinks(open);
  return (
    <QuickLinksDialog
      links={[...QUICK_LINKS, ...phoneLinks]}
      enableFavorites
      open={open}
      onOpenChange={onOpenChange}
      onShellExecute={handleShellExecute}
      onEmbedOpen={link => router.push(toEmbedRoute(link))}
      onInternalOpen={router.push}
      onCopy={handleCopied}
      canEmbed={isDesktopEmbedEnvironment}
    />
  );
}
