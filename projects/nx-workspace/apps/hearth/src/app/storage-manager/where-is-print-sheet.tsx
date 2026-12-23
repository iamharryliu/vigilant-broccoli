'use client';

import type { CSSProperties } from 'react';
import { PrintPortal } from '../components/PrintPortal';

export type PrintableStorageArea = {
  id: string;
  title: string;
  qrDataUrl: string;
};

const COLUMNS = 3;
const QR_SIZE_MM = 42;
const CUT_LINE = '1px dashed #000';
// About one column of the sheet on A4 or Letter with 8mm page margins.
const LABEL_WIDTH_MM = 64;

// Dashed borders sit between neighbouring cells, so one cut separates two
// labels. A cell never splits across pages.
const cellStyle = (index: number, total: number) => ({
  borderTop: CUT_LINE,
  borderLeft: CUT_LINE,
  borderRight: index % COLUMNS === COLUMNS - 1 ? CUT_LINE : undefined,
  borderBottom:
    Math.floor(index / COLUMNS) === Math.floor((total - 1) / COLUMNS)
      ? CUT_LINE
      : undefined,
  breakInside: 'avoid' as const,
});

// One QR code with its name under it: the cell the sheet repeats and the
// single-label print shows alone, so both share sizes and type.
export const WhereIsPrintLabel = ({
  title,
  qrDataUrl,
  style,
}: {
  title: string;
  qrDataUrl: string;
  style?: CSSProperties;
}) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '2mm',
      padding: '4mm',
      ...style,
    }}
  >
    <img
      src={qrDataUrl}
      alt=""
      style={{ width: `${QR_SIZE_MM}mm`, height: `${QR_SIZE_MM}mm` }}
    />
    <div
      style={{
        fontSize: '11pt',
        fontWeight: 600,
        textAlign: 'center',
        overflowWrap: 'anywhere',
      }}
    >
      {title}
    </div>
  </div>
);

// A lone label gets a full dashed outline to cut along.
export const WhereIsSinglePrintLabel = ({
  title,
  qrDataUrl,
  onAfterPrint,
}: {
  title: string;
  qrDataUrl: string;
  onAfterPrint: () => void;
}) => (
  <PrintPortal onAfterPrint={onAfterPrint}>
    <style>{'@page { margin: 8mm; }'}</style>
    <WhereIsPrintLabel
      title={title}
      qrDataUrl={qrDataUrl}
      style={{ width: `${LABEL_WIDTH_MM}mm`, border: CUT_LINE }}
    />
  </PrintPortal>
);

export const WhereIsPrintSheet = ({
  areas,
  onAfterPrint,
}: {
  areas: PrintableStorageArea[];
  onAfterPrint: () => void;
}) => (
  <PrintPortal onAfterPrint={onAfterPrint}>
    <style>{'@page { margin: 8mm; }'}</style>
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${COLUMNS}, 1fr)`,
      }}
    >
      {areas.map(({ id, title, qrDataUrl }, index) => (
        <WhereIsPrintLabel
          key={id}
          title={title}
          qrDataUrl={qrDataUrl}
          style={cellStyle(index, areas.length)}
        />
      ))}
    </div>
  </PrintPortal>
);
