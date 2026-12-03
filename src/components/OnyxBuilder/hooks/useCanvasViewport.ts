import { useCallback, useEffect, useRef, useState } from 'react';
import type { ZoomMode } from '../store/types';

export const MIN_CANVAS_ZOOM = 25;
export const MAX_CANVAS_ZOOM = 200;
export const ZOOM_PRESETS = [25, 50, 75, 100, 125, 150, 200] as const;

export interface CanvasPanOffset {
  x: number;
  y: number;
}

export function clampZoomPercent(value: number): number {
  if (!Number.isFinite(value)) return 100;
  return Math.max(MIN_CANVAS_ZOOM, Math.min(MAX_CANVAS_ZOOM, Math.round(value)));
}

export function stepZoomPercent(
  currentPercent: number,
  direction: 'in' | 'out'
): number {
  const current = clampZoomPercent(currentPercent);
  if (direction === 'in') {
    const nextPreset = ZOOM_PRESETS.find((preset) => preset > current);
    if (nextPreset !== undefined) return nextPreset;
    return clampZoomPercent(current + 25);
  }
  for (let i = ZOOM_PRESETS.length - 1; i >= 0; i -= 1) {
    if (ZOOM_PRESETS[i] < current) return ZOOM_PRESETS[i];
  }
  return clampZoomPercent(current - 25);
}

interface EditableTargetLike {
  tagName?: string;
  isContentEditable?: boolean;
  getAttribute?: (name: string) => string | null;
  closest?: (selector: string) => unknown;
}

/**
 * Returns true when canvas Space-pan or zoom shortcuts must be ignored because
 * the user is typing in an input, textarea, select, or contenteditable node.
 */
export function shouldIgnoreCanvasPanKey(
  target: EventTarget | null,
  isInlineCanvasEditing: boolean
): boolean {
  if (isInlineCanvasEditing) return true;
  if (!target || typeof target !== 'object') return false;
  const el = target as EditableTargetLike;
  const tag = typeof el.tagName === 'string' ? el.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  if (el.isContentEditable) return true;
  if (el.getAttribute?.('contenteditable') === 'true') return true;
  if (
    typeof el.closest === 'function' &&
    Boolean(el.closest('[contenteditable="true"], input, textarea, select'))
  ) {
    return true;
  }
  return false;
}

export interface UseCanvasViewportOptions {
  containerRef: React.RefObject<HTMLDivElement | null>;
  zoom: ZoomMode;
  setZoom: (zoom: ZoomMode) => void;
  fitScalePercent: number;
  isPreviewMode: boolean;
  isInlineCanvasEditing: boolean;
  resetKey?: string | null;
}

export function useCanvasViewport({
  containerRef,
  zoom,
  setZoom,
  fitScalePercent,
  isPreviewMode,
  isInlineCanvasEditing,
  resetKey,
}: UseCanvasViewportOptions) {
  const [pan, setPan] = useState<CanvasPanOffset>({ x: 0, y: 0 });
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [isPanning, setIsPanning] = useState(false);

  const panRef = useRef(pan);
  panRef.current = pan;
  const spaceRef = useRef(isSpacePressed);
  spaceRef.current = isSpacePressed;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const fitRef = useRef(fitScalePercent);
  fitRef.current = fitScalePercent;

  const resetPan = useCallback(() => {
    setPan({ x: 0, y: 0 });
  }, []);

  // Reset pan smoothly when switching pages or entering preview mode
  useEffect(() => {
    setPan({ x: 0, y: 0 });
    setIsSpacePressed(false);
    setIsPanning(false);
  }, [resetKey, isPreviewMode]);

  // Keyboard shortcuts: Space for pan, Ctrl/Cmd + (+/-/0/1) for zoom
  useEffect(() => {
    if (isPreviewMode) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      if (e.code === 'Space') {
        if (shouldIgnoreCanvasPanKey(target, isInlineCanvasEditing)) return;
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        e.preventDefault();
        if (!spaceRef.current) {
          setIsSpacePressed(true);
        }
        return;
      }

      if (!(e.metaKey || e.ctrlKey)) return;
      if (shouldIgnoreCanvasPanKey(target, isInlineCanvasEditing)) return;

      const currentNumeric =
        zoomRef.current === 'fit'
          ? clampZoomPercent(fitRef.current || 100)
          : clampZoomPercent(zoomRef.current);

      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        setZoom(stepZoomPercent(currentNumeric, 'in'));
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setZoom(stepZoomPercent(currentNumeric, 'out'));
      } else if (e.key === '0') {
        e.preventDefault();
        setZoom(100);
        setPan({ x: 0, y: 0 });
      } else if (e.key === '1') {
        e.preventDefault();
        setZoom('fit');
        setPan({ x: 0, y: 0 });
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };

    const handleWindowBlur = () => {
      setIsSpacePressed(false);
      setIsPanning(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [isPreviewMode, isInlineCanvasEditing, setZoom]);

  // Wheel listener (passive: false) for Ctrl/Cmd + Scroll smooth zoom
  useEffect(() => {
    const container = containerRef.current;
    if (!container || isPreviewMode) return;

    const handleWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();

      const currentNumeric =
        zoomRef.current === 'fit'
          ? clampZoomPercent(fitRef.current || 100)
          : clampZoomPercent(zoomRef.current);

      const rawStep = Math.round(-e.deltaY * 0.25);
      const delta = rawStep === 0 ? (e.deltaY < 0 ? 5 : -5) : rawStep;
      const next = clampZoomPercent(currentNumeric + delta);
      if (next !== currentNumeric || zoomRef.current === 'fit') {
        setZoom(next);
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, [containerRef, isPreviewMode, setZoom]);

  const startPanDrag = useCallback(
    (startClientX: number, startClientY: number) => {
      const originPan = panRef.current;
      setIsPanning(true);

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const dx = moveEvent.clientX - startClientX;
        const dy = moveEvent.clientY - startClientY;
        setPan({
          x: Math.round(originPan.x + dx),
          y: Math.round(originPan.y + dy),
        });
      };

      const handleMouseUp = () => {
        setIsPanning(false);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    },
    []
  );

  const handleContainerMouseDownCapture = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (isPreviewMode) return;
      const isMiddleClick = e.button === 1;
      const isSpaceDrag = spaceRef.current && e.button === 0;
      if (!isMiddleClick && !isSpaceDrag) return;
      e.preventDefault();
      e.stopPropagation();
      startPanDrag(e.clientX, e.clientY);
    },
    [isPreviewMode, startPanDrag]
  );

  return {
    pan,
    isSpacePressed,
    isPanning,
    resetPan,
    handleContainerMouseDownCapture,
  };
}
