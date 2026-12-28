# Diagram

Node-and-edge editor in `libs/@vigilant-broccoli/react-lib-diagram`: notes (title, optional body and color) joined by directed connections (optional short label), drawn as a leveled workflow chart.

## Model

- `src/lib/diagram-model.ts` is React-free and also exported alone as `@vigilant-broccoli/react-lib-diagram/model` (with `diagram-layout.ts`), so integrations and server code can level a graph without importing React.
- `DiagramGraph` is `{ nodes: DiagramNode[]; edges: DiagramEdge[] }`. All edits are pure helpers returning a new graph: `addDiagramNode`, `updateDiagramNode`, `removeDiagramNode` (also drops its connections), `addDiagramEdge`, `removeDiagramEdge`. `isDiagramGraph` guards untrusted JSON such as localStorage.
- `validateDiagramEdge` rejects a missing endpoint, a self-connection and a duplicate `from → to`; `addDiagramEdge` returns the graph unchanged for any of them.

## Leveling

- `computeDiagramLevels` gives each note its longest-path distance from the roots (notes with no incoming connection), so a merge sits one level after its deepest parent.
- Cycles are not modeled yet. An iterative DFS, started from the roots and then from any unvisited note in graph order, flags each edge closing a cycle as a back edge (`backEdgeIds`). Back edges are skipped for leveling only, so the result is deterministic and never hangs; the canvas still draws them dashed in amber and the editor shows a notice counting them.

## Layout

- `computeDiagramLayout` places levels along the flow axis (`horizontal`: left to right, `vertical`: top to bottom) with fixed card sizes from `DIAGRAM_LAYOUT_SIZE`, orders each level by the mean slot of its predecessors (one barycenter pass) and centers it on the widest level.
- `computeDiagramEdgeGeometry` returns a cubic Bézier path and its midpoint for the label. Forward edges run trailing side to leading side; back edges loop above (horizontal) or left of (vertical) the cards inside the canvas padding.

## Components

- `DiagramEditor` is controlled: pass `graph` and `onGraphChange`; `toolbarActions` adds consumer buttons and `createId` overrides id generation. It owns the Diagram and Levels tabs, the orientation toggle (horizontal from `md` up, vertical below, until the user picks), selection, the note and connection dialogs and `DeleteItemConfirmationDialog` deletes.
- `DiagramCanvas` renders cards over an SVG of edges with arrowhead markers. Hovering (mouse) or selecting a note highlights its connections and dims unrelated notes. The canvas scrolls natively, so touch pans it; a mouse can also drag the background to pan.
- Zoom (0.4× to 2×, ×1.15 per step) comes from react-lib's `ZoomControls` pinned to the canvas corner outside the scrolled content, or `+`/`=`, `-` and `0` while the canvas is focused; modified keys and Ctrl/⌘ + wheel are left to the browser's page zoom. The cards and SVG share one layer scaled with a CSS transform inside a wrapper sized to the scaled extent, so scrolling, panning, hit areas, arrowheads and labels follow the zoom. Each step keeps the viewport's center point fixed, and the buttons disable at the limits. Labels are `DIAGRAM_COPY.ZOOM`.
- `DiagramNoteDetails` shows a note's level, body, Connect / Edit / Delete actions and its incoming and outgoing connections, each with a delete button; the editor shows it under the canvas for the selected note and `DiagramLevelList` once per note under "Level 0", "Level 1", …
- Adding a note while one is selected preselects it in the dialog's Connect from field, so chaining a workflow is one dialog per step.

## Consumers

- The Component Library's Diagram entry (`DiagramDemo` in `react-sandbox`), which seeds a six-note Plan → Ship workflow, keeps edits in localStorage (`component-library-diagram`) and has a Reset sample action; it needs no backend or auth, so deploy previews render it.
- local-manager-next will mount the editor on task data (TODO `6ad186`).
