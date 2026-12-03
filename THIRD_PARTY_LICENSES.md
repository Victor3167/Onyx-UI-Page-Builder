# Third-party licenses

## Ycode (reference implementation)

Parts of the Onyx layout canvas (recursive frame tree, flex/grid/sizing controls, 3-zone tree drag-and-drop thresholds, detached selection overlay outline pattern, responsive/state cascade heuristics, and layer tree navigation patterns) were informed by study of the open-source **Ycode** project (`https://github.com/ycode/ycode.git`). Ycode is distributed under the **MIT License**.

```text
MIT License

Copyright (c) 2026 Ycode

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Onyx reimplements all visual editing, styling, and layout features natively in React 19 + TypeScript and does **not** embed Ycode runtime code, iframes, or `@tailwindcss/browser` CDN bundles.

### Studio UI / UX Components Inspired / Adapted from Ycode (MIT)
- `MarginPadding.tsx` → concentric 5×5 Margin/Padding box model geometry, drag-edge scrubbing with `Alt`/`Shift` modifiers, and cursor-locked portal overlay in `src/components/OnyxBuilder/panels/BoxModelControl.tsx`
- `LeftSidebar.tsx` → unified `Layers | Pages` navigation, drag-resizable width, and `+` element popover toggle in `src/components/OnyxBuilder/BlockPaletteSidebar.tsx` & `src/components/OnyxBuilder/panels/QuickInsertPopover.tsx`
- `LayersTree.tsx` → `Body` root hierarchy, indent guide lines, type icons, inline double-click rename, and 3-zone DnD in `src/components/OnyxBuilder/panels/LayerNavigator.tsx`
- `CenterCanvas.tsx` → centered floating artboard workbench, zoom presets/shortcuts (`25%`–`200%`, `Fit`), `Space + Drag` pan, and dropdown focus protection in `src/components/OnyxBuilder/BuilderCanvas.tsx`, `src/components/OnyxBuilder/hooks/useCanvasViewport.ts` & `src/components/OnyxBuilder/BuilderTopbar.tsx`
- `RightSidebar.tsx` → 3-tab inspector structure (`Design | Settings | Interactions`), compact accordions, and sticky state bar in `src/components/OnyxBuilder/BuilderSidebar.tsx`

### Studio UI / UX Components Inspired / Adapted from Ycode (MIT)
- `MarginPadding.tsx` → concentric 5×5 Margin/Padding box model geometry, drag-edge scrubbing with `Alt`/`Shift` modifiers, and cursor-locked portal overlay in `src/components/OnyxBuilder/panels/BoxModelControl.tsx`
- `LeftSidebar.tsx` → unified `Layers | Pages` navigation, drag-resizable width, and `+` element popover toggle in `src/components/OnyxBuilder/BlockPaletteSidebar.tsx` & `src/components/OnyxBuilder/panels/QuickInsertPopover.tsx`
- `LayersTree.tsx` → `Body` root hierarchy, indent guide lines, type icons, inline double-click rename, and 3-zone DnD in `src/components/OnyxBuilder/panels/LayerNavigator.tsx`
- `CenterCanvas.tsx` → centered floating artboard workbench, zoom presets/shortcuts (`25%`–`200%`, `Fit`), `Space + Drag` pan, and dropdown focus protection in `src/components/OnyxBuilder/BuilderCanvas.tsx`, `src/components/OnyxBuilder/hooks/useCanvasViewport.ts` & `src/components/OnyxBuilder/BuilderTopbar.tsx`
- `RightSidebar.tsx` → 3-tab inspector structure (`Design | Settings | Interactions`), compact accordions, and sticky state bar in `src/components/OnyxBuilder/BuilderSidebar.tsx`
