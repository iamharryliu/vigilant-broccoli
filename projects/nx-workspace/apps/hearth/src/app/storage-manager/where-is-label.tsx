'use client';

import { useEffect, useState } from 'react';

import { Check, Copy, Download, Link2, Printer, Share2 } from 'lucide-react';
import { Button, Text } from '@vigilant-broccoli/react-lib';
import { WhereIsSinglePrintLabel } from './where-is-print-sheet';
import { generateQrDataUrl, whereIsShareUrl } from './where-is-qr';

const DOWNLOAD_FILENAME_SUFFIX = '-qr-code.png';
const QR_IMAGE_MIME_TYPE = 'image/png';
const FEEDBACK_RESET_MS = 1500;

type Props = {
  itemId: string;
  title: string;
};

export const WhereIsLabel = ({ itemId, title }: Props) => {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [detailUrl, setDetailUrl] = useState<string | null>(null);
  const [imageCopied, setImageCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [printing, setPrinting] = useState(false);
  const canCopyImage =
    typeof window !== 'undefined' && 'ClipboardItem' in window;
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;

  useEffect(() => {
    const url = whereIsShareUrl(itemId);
    setDetailUrl(url);
    generateQrDataUrl(url).then(setQrDataUrl);
  }, [itemId]);

  if (!qrDataUrl || !detailUrl) return null;

  const getQrBlob = () => fetch(qrDataUrl).then(r => r.blob());

  const handleDownload = async () => {
    const blob = await getQrBlob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `${title}${DOWNLOAD_FILENAME_SUFFIX}`;
    link.click();
    URL.revokeObjectURL(objectUrl);
  };

  const handleCopyImage = async () => {
    const blob = await getQrBlob();
    await navigator.clipboard.write([
      new ClipboardItem({ [QR_IMAGE_MIME_TYPE]: blob }),
    ]);
    setImageCopied(true);
    setTimeout(() => setImageCopied(false), FEEDBACK_RESET_MS);
  };

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(detailUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), FEEDBACK_RESET_MS);
  };

  const handleShare = async () => {
    try {
      await navigator.share({ title, url: detailUrl });
    } catch (error) {
      if ((error as DOMException).name !== 'AbortError') throw error;
    }
  };

  const actions = [
    {
      icon: Download,
      activeIcon: Download,
      label: 'Save image',
      hint: 'Downloads the QR code as a PNG.',
      onClick: handleDownload,
    },
    ...(canCopyImage
      ? [
          {
            icon: Copy,
            activeIcon: imageCopied ? Check : Copy,
            label: 'Copy image',
            hint: 'Copies the QR code image to the clipboard.',
            onClick: handleCopyImage,
          },
        ]
      : []),
    {
      icon: Link2,
      activeIcon: linkCopied ? Check : Link2,
      label: 'Copy link',
      hint: 'Copies the link to the clipboard.',
      onClick: handleCopyLink,
    },
    ...(canShare
      ? [
          {
            icon: Share2,
            activeIcon: Share2,
            label: 'Share link',
            hint: 'Opens your device’s share sheet with the link.',
            onClick: handleShare,
          },
        ]
      : []),
    {
      icon: Printer,
      activeIcon: Printer,
      label: 'Print label',
      hint: 'Prints the QR code with the title as a label.',
      onClick: () => setPrinting(true),
    },
  ];

  return (
    <div className="flex flex-col items-center gap-2">
      <img
        src={qrDataUrl}
        alt={`QR code linking to ${title}`}
        className="h-40 w-40"
      />
      <Text size="4" weight="bold" className="text-center">
        {title}
      </Text>
      <div className="flex items-center gap-1">
        {actions.map(({ activeIcon: Icon, label, onClick }) => (
          <Button
            key={label}
            variant="outline"
            size="icon"
            aria-label={label}
            title={label}
            onClick={onClick}
          >
            <Icon size={16} />
          </Button>
        ))}
      </div>
      <ul className="w-full space-y-1.5 pt-2">
        {actions.map(({ icon: Icon, label, hint }) => (
          <li key={label} className="flex items-start gap-2 text-left">
            <Icon
              size={14}
              aria-hidden
              className="mt-0.5 shrink-0 text-muted-foreground"
            />
            <Text size="1" color="gray">
              <span className="font-medium text-foreground">{label}</span>
              {` — ${hint}`}
            </Text>
          </li>
        ))}
      </ul>
      {printing && (
        <WhereIsSinglePrintLabel
          title={title}
          qrDataUrl={qrDataUrl}
          onAfterPrint={() => setPrinting(false)}
        />
      )}
    </div>
  );
};
