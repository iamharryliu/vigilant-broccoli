import {
  DIAGRAM_EDGE_ERROR,
  DIAGRAM_NODE_COLOR,
  DiagramEdgeError,
  DiagramNodeColor,
} from './diagram-model';

export const DIAGRAM_VIEW = {
  DIAGRAM: 'diagram',
  LEVELS: 'levels',
} as const;

export type DiagramView = (typeof DIAGRAM_VIEW)[keyof typeof DIAGRAM_VIEW];

export const DIAGRAM_WIDE_VIEWPORT_QUERY = '(min-width: 768px)';

export const DIAGRAM_COPY = {
  ADD_NOTE: 'Add note',
  ADD_CONNECTION: 'Add connection',
  CONNECT_FROM_HERE: 'Connect',
  EDIT: 'Edit',
  DELETE: 'Delete',
  VIEW_DIAGRAM: 'Diagram',
  VIEW_LEVELS: 'Levels',
  ORIENTATION: 'Orientation',
  HORIZONTAL: 'Horizontal',
  VERTICAL: 'Vertical',
  EMPTY: 'No notes yet. Add one to start the diagram.',
  CANVAS: 'Diagram canvas. Press + or − to zoom and 0 to reset.',
  ZOOM: { zoomIn: 'Zoom in', zoomOut: 'Zoom out', reset: 'Reset zoom' },
  NOTE_DIALOG_CREATE: 'New note',
  NOTE_DIALOG_EDIT: 'Edit note',
  NOTE_TITLE: 'Title',
  NOTE_TITLE_PLACEHOLDER: 'e.g. Review',
  NOTE_BODY: 'Details (optional)',
  NOTE_COLOR: 'Color',
  NOTE_CONNECT_FROM: 'Connect from',
  SAVE: 'Save',
  CREATE: 'Create',
  CONNECTION_DIALOG: 'New connection',
  CONNECTION_FROM: 'From',
  CONNECTION_TO: 'To',
  CONNECTION_LABEL: 'Label (optional)',
  CONNECTION_LABEL_PLACEHOLDER: 'e.g. approved',
  SELECT_NOTE: 'Select a note',
  DELETE_NOTE_TITLE: 'Delete note',
  DELETE_NOTE_DESCRIPTION:
    'Delete this note and every connection to or from it?',
  DELETE_CONNECTION_TITLE: 'Delete connection',
  DELETE_CONNECTION_DESCRIPTION: 'Delete this connection?',
  INCOMING: 'Incoming',
  OUTGOING: 'Outgoing',
  NONE: 'None',
  LEVEL: 'Level',
  CYCLE_EDGE: 'cycle',
  CYCLE_NOTICE: (count: number) =>
    `${count} connection${count === 1 ? '' : 's'} form${count === 1 ? 's' : ''} a cycle and ${count === 1 ? 'is' : 'are'} ignored for levels.`,
  NOTE_COUNT: (notes: number, connections: number) =>
    `${notes} note${notes === 1 ? '' : 's'} · ${connections} connection${connections === 1 ? '' : 's'}`,
} as const;

export const DIAGRAM_EDGE_ERROR_COPY: Record<DiagramEdgeError, string> = {
  [DIAGRAM_EDGE_ERROR.MISSING_NODE]: 'Pick both notes.',
  [DIAGRAM_EDGE_ERROR.SELF]: 'A note cannot connect to itself.',
  [DIAGRAM_EDGE_ERROR.DUPLICATE]: 'These notes are already connected.',
};

export const DIAGRAM_NODE_COLOR_LABEL: Record<DiagramNodeColor, string> = {
  [DIAGRAM_NODE_COLOR.DEFAULT]: 'Default',
  [DIAGRAM_NODE_COLOR.BLUE]: 'Blue',
  [DIAGRAM_NODE_COLOR.GREEN]: 'Green',
  [DIAGRAM_NODE_COLOR.AMBER]: 'Amber',
  [DIAGRAM_NODE_COLOR.ROSE]: 'Rose',
  [DIAGRAM_NODE_COLOR.VIOLET]: 'Violet',
};

// Accent swatches read in both themes, so they need no dark: twin.
export const DIAGRAM_NODE_ACCENT_CLASS: Record<DiagramNodeColor, string> = {
  [DIAGRAM_NODE_COLOR.DEFAULT]: 'bg-[var(--gray-8)]',
  [DIAGRAM_NODE_COLOR.BLUE]: 'bg-blue-500',
  [DIAGRAM_NODE_COLOR.GREEN]: 'bg-emerald-500',
  [DIAGRAM_NODE_COLOR.AMBER]: 'bg-amber-500',
  [DIAGRAM_NODE_COLOR.ROSE]: 'bg-rose-500',
  [DIAGRAM_NODE_COLOR.VIOLET]: 'bg-violet-500',
};
