'use client';

import { useCallback, useState } from 'react';
import { Button } from '@vigilant-broccoli/react-lib';
import {
  EXPORT_FORMAT,
  EXPORT_MODE,
  ExportFormat,
  ExportMode,
  getBookmarklet,
  getExportScript,
} from './google-maps-list-export';

const MODE_LABEL: Record<ExportMode, string> = {
  [EXPORT_MODE.ALL]: 'All lists',
  [EXPORT_MODE.CURRENT]: 'Open list',
};

export function GoogleMapsListExportDemo() {
  const [format, setFormat] = useState<ExportFormat>(EXPORT_FORMAT.CSV);
  const [mode, setMode] = useState<ExportMode>(EXPORT_MODE.ALL);
  const [copied, setCopied] = useState(false);

  // React blocks javascript: URLs in the href prop, so set it on the element directly.
  const bookmarkletRef = useCallback(
    (node: HTMLAnchorElement | null) =>
      node?.setAttribute('href', getBookmarklet(format, mode)),
    [format, mode],
  );

  const copyScript = async () => {
    await navigator.clipboard.writeText(getExportScript(format, mode));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-4 text-sm">
      <ol className="list-decimal pl-5 flex flex-col gap-1">
        <li>
          Pick a mode and format, then drag the button to your bookmarks bar.
        </li>
        <li>
          All lists: on google.com/maps reload (F5), click the bookmark, then
          click Saved &gt; Lists and open any one list. It waits for both, then
          fetches every list itself.
        </li>
        <li>
          Open list: open one list, reload once (F5), then click the bookmark.
        </li>
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={mode}
          onChange={e => setMode(e.target.value as ExportMode)}
          className="px-3 py-2 border border-border rounded-md bg-transparent"
        >
          {Object.values(EXPORT_MODE).map(value => (
            <option key={value} value={value}>
              {MODE_LABEL[value]}
            </option>
          ))}
        </select>
        <select
          value={format}
          onChange={e => setFormat(e.target.value as ExportFormat)}
          className="px-3 py-2 border border-border rounded-md bg-transparent"
        >
          {Object.values(EXPORT_FORMAT).map(value => (
            <option key={value} value={value}>
              {value.toUpperCase()}
            </option>
          ))}
        </select>
        <a
          ref={bookmarkletRef}
          onClick={e => e.preventDefault()}
          draggable
          className="px-3 py-2 rounded-md bg-primary text-primary-foreground font-medium cursor-grab"
        >
          Export Maps ({MODE_LABEL[mode]}, {format.toUpperCase()})
        </a>
        <Button variant="outline" onClick={copyScript}>
          {copied ? 'Copied' : 'Copy script for console'}
        </Button>
      </div>
      <p className="text-muted-foreground">
        Runs in your browser on google.com/maps and only calls Google&apos;s own
        endpoints with your session. All lists mode replays the page&apos;s list
        requests, so it needs at least one list opened first. If it fails, use
        Copy debug info in its panel.
      </p>
    </div>
  );
}
