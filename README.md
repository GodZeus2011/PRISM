# PRISM

A grid-based optical puzzle game and level editor built with React, TypeScript, and HTML5 Canvas. You rotate and place mirrors, splitters, prisms, filters, portals, fiber conduits, and logic gates (AND, OR, NOT, XOR) to route colored light beams into every receiver on the board.

Everything is rendered procedurally onto a canvas with Web Audio sound effects—no external image or audio assets.

**Live site:** https://godzeus2011.github.io/PRISM/

## Features

- **Campaign & Tutorial:** 15 tutorial stages and a chapter-based campaign roadmap with progress saved to `localStorage`.
- **Level Creator:** Build boards on 12×12 up to 100×100 grids with drag-to-move, paint mode, long-press erase, and piece locking.
- **Test-to-Share:** Custom stages unlock sharing once you solve them in Test mode. Levels serialize into the URL hash (`#...`) or a short copyable text code—no backend needed.
- **Camera Controls:** Zoom (scroll/pinch or buttons), pan (Space+drag, middle/right-drag, two-finger scroll, or hand toggle), fit-to-board, and a clickable minimap.
- **Optics & Logic:** Additive RGB color mixing, color filters, one-way glass, splitters, prisms, paired portals, fiber conduits, and AND/OR/NOT/XOR gates.

## Controls

| Action | Input |
| --- | --- |
| Rotate / interact with a tile | Left-click / tap |
| Pan board | Drag empty space (Play mode), Space+drag, right/middle-drag, or two-finger scroll |
| Zoom | Pinch / Ctrl+scroll, or `+` / `-` buttons |
| Move piece (Create mode) | Drag an occupied tile |
| Paint continuously (Create mode) | Toggle paintbrush mode and drag |
| Erase tile (Create mode) | Right-click, long-press (420ms), or Erase tool |

## Local Development

```bash
npm install
npm run dev
