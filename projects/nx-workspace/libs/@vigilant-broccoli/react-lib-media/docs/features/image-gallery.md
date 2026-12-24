# Image Gallery

`ImageGallery` renders one list of images in a chosen layout. It holds no data and no layout choice: callers pass `items` and `layout` and own each image's call to action.

## Props

- `items`: `ImageGalleryItem[]`, each `{ id, imageUrl, label, href?, onSelect?, caption? }`. `label` is the tile's accessible name. With `href` the tile is a link, and when `onSelect` is also set a plain left click calls it instead of following the link (`interceptPlainClick`), so an SPA can navigate in-app while modified clicks still open a new tab. Without `href` the tile is a button calling `onSelect`
- `layout`: `IMAGE_GALLERY_LAYOUT.MASONRY | JUSTIFIED | STACK`; `isImageGalleryLayout` validates stored values
- `stackLabels`: `{ previous, next, open }` for the Stack buttons' accessible names (English defaults), since the lib has no i18n

## Layouts

- **Masonry**: CSS columns at natural height, no crop; order runs down each column. The only layout that renders an item's optional `caption` (any node) under its tile
- **Justified**: centered flex rows about 240px tall. Each image's `flex-grow`/`flex-basis` follow its aspect ratio, measured on load (4:3 until then), and an image never grows past 300px tall, so a short last row is centered instead of stretched
- **Stack**: a pile of unframed images, the current one straight on top and the next five fanned beneath at tilts and offsets hashed from the id. ← / → (ignored by `shouldIgnoreShortcutKeystroke`, so text fields and open dialogs keep their arrows) the previous / next buttons (rounded squares with a soft point facing left or right, `StepButton`), a click on the left or right half of the stack and a horizontal swipe (30px, `touch-action: pan-y` so vertical scrolling still works) cycle with wrap-around; swiping left shows the next image. Each step animates the moving card with the Web Animations API, swinging it out beside the pile and swapping its layer at the midpoint; this is skipped under `prefers-reduced-motion`. Cards under the top one are `inert`. Half-clicks are intercepted before the tile, so the top image's call to action runs from the open button beside the arrows (a square button shown when its `onSelect` is set) or from the keyboard (Enter or Space on the focused card); a single image has no half-clicks and keeps click-to-open

The component-library demo is at `/image-gallery` (`react-sandbox`'s `ImageGalleryDemo`, local SVG placeholders in mixed sizes), switching layouts with `react-lib-higher-level`'s `TabbedView`, the same icon-only tabs as the manager apps' home panels.
