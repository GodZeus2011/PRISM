# PRISM

PRISM is a grid based optical puzzle game and level editor built with React, TypeScript, and HTML5 Canvas. Players place and rotate mirrors, splitters, prisms, filters, portals, fiber conduits, and logic gates to guide colored light beams into every receiver on the board. All graphics and sound effects are generated procedurally in the browser with no external image or audio files required.

Play the live site at https://godzeus2011.github.io/PRISM/

## Overview

The game runs completely in the browser as a static web application. In Play mode, you solve built in tutorial and campaign levels by clicking tiles to rotate them until every receiver is lit with the matching beam color. In Create mode, you can build your own stages on boards ranging from 12 by 12 up to 100 by 100 tiles, test them in place, and share them with other players through a link or a short text code.

## Features

* **Campaign and Tutorial:** Includes 15 tutorial stages and a chapter based campaign roadmap. Completion progress and user settings are saved automatically in browser local storage.
* **Level Creator:** Supports custom board sizes, drag to move placement, continuous paint mode, piece locking, and quick erasing.
* **Test to Share Workflow:** Sharing unlocks only after you solve your custom stage in Test mode. Levels encode directly into the URL hash or a copyable text string with no backend server required.
* **Camera and Navigation:** Features zoom controls, smooth panning, a fit to board button, and an interactive minimap. Camera movement is clamped to the grid boundaries so you cannot scroll off the board.
* **Optics and Logic Pieces:**
  * Emitters that fire colored light beams in a chosen direction.
  * Mirrors that reflect incoming beams at right angles.
  * Splitters that pass a beam straight through while also reflecting a copy.
  * One way glass that lets light pass from one side and reflects from the other.
  * Prisms that separate white or combined beams into red, green, and blue channels.
  * Color filters that allow only matching color channels to continue.
  * Paired portals that teleport beams between matching channel tiles.
  * Fiber conduits in straight and corner variants that guide light around tight paths.
  * Logic gates including AND, OR, NOT, and XOR that evaluate incoming beam signals.
  * Receivers that light up when hit by their required color.

## Controls

| Action | Input |
| :--- | :--- |
| Rotate or interact with a tile | Left click or tap |
| Pan the board | Drag empty space in Play mode, hold Space and drag, right drag, middle drag, or scroll with two fingers |
| Zoom in and out | Pinch, hold Ctrl and scroll, or use the plus and minus buttons |
| Move a piece in Create mode | Drag an occupied tile |
| Paint continuously in Create mode | Turn on paint mode and drag across cells |
| Erase a tile in Create mode | Right click, press and hold for 420 milliseconds, or select the Erase tool |

## Local Development

Make sure Node.js and npm are installed on your machine. Clone the repository, install the dependencies, and start the development server.

```bash
npm install
npm run dev
