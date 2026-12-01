import React, { createContext, useContext, useEffect, useReducer, useState } from 'react';
import type { BlockData } from 'onyx-ui-components';
import {
  DEFAULT_SITE_THEME,
  deepClone,
  fromInitialBlocks,
  generateBuilderId,
  type BlockWrapperStyle,
  type BuilderBlock,
  type FocusedFieldRequest,
  type InspectorTab,
  type LeftPanelTab,
  type PageSnapshot,
  type ReusableSymbol,
  type SiteThemeTokens,
  type StudioTheme,
  type ViewportMode,
  type ZoomMode,
} from './types';
import {
  canRedo,
  canUndo,
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  type HistoryState,
} from './history';
import { getDefaultPropsForBlock } from '../registry/blockRegistry';

const STUDIO_THEME_STORAGE_KEY = 'onyx-builder:studio-theme';
const SYMBOLS_STORAGE_KEY = 'onyx-builder:symbols';

function readStoredStudioTheme(fallback: StudioTheme): StudioTheme {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STUDIO_THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    // Ignore storage read errors
  }
  return fallback;
}

function readStoredSymbols(): ReusableSymbol[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SYMBOLS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as ReusableSymbol[];
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

function writeStoredSymbols(symbols: ReusableSymbol[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SYMBOLS_STORAGE_KEY, JSON.stringify(symbols));
  } catch {
    // Ignore storage write errors
  }
}

export interface BuilderBlockMetaPatch {
  hidden?: boolean;
  customLabel?: string;
  wrapperStyle?: BlockWrapperStyle;
}

type HistoryAction =
  | { type: 'ADD_BLOCK'; blockType: BlockData['type']; index?: number; newId: string }
  | {
      type: 'UPDATE_BLOCK_PROPS';
      id: string;
      props: Record<string, unknown>;
      coalesceKey?: string;
    }
  | {
      type: 'UPDATE_BLOCK_META';
      id: string;
      patch: BuilderBlockMetaPatch;
      coalesceKey?: string;
    }
  | { type: 'DELETE_BLOCK'; id: string }
  | { type: 'DUPLICATE_BLOCK'; id: string; newId: string }
  | { type: 'MOVE_BLOCK'; id: string; direction: 'up' | 'down' }
  | { type: 'REORDER_BLOCKS'; orderedIds: string[] }
  | { type: 'SAVE_AS_SYMBOL'; blockId: string; symbolId: string; name: string }
  | { type: 'INSERT_SYMBOL'; symbolId: string; index?: number; newId: string }
  | { type: 'DETACH_SYMBOL'; blockId: string }
  | { type: 'RENAME_SYMBOL'; symbolId: string; name: string }
  | { type: 'DELETE_SYMBOL'; symbolId: string }
  | { type: 'UPDATE_SITE_THEME'; patch: Partial<SiteThemeTokens> }
  | { type: 'RESET_SITE_THEME' }
  | { type: 'UNDO' }
  | { type: 'REDO' };

function historyReducer(
  state: HistoryState<PageSnapshot>,
  action: HistoryAction
): HistoryState<PageSnapshot> {
  const { present } = state;

  switch (action.type) {
    case 'ADD_BLOCK': {
      const newBlock: BuilderBlock = {
        id: action.newId,
        type: action.blockType,
        props: getDefaultPropsForBlock(action.blockType),
      };
      const nextBlocks = [...present.blocks];
      if (typeof action.index === 'number') {
        nextBlocks.splice(action.index, 0, newBlock);
      } else {
        nextBlocks.push(newBlock);
      }
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'UPDATE_BLOCK_PROPS': {
      const target = present.blocks.find((b) => b.id === action.id);
      if (!target) return state;

      const updatedProps = deepClone(action.props);
      const linkedSymbolId = target.symbolId;

      const nextBlocks = present.blocks.map((block) => {
        if (block.id === action.id) {
          return { ...block, props: updatedProps };
        }
        if (linkedSymbolId && block.symbolId === linkedSymbolId) {
          return { ...block, props: deepClone(updatedProps) };
        }
        return block;
      });

      const nextSymbols = linkedSymbolId
        ? present.symbols.map((sym) =>
            sym.id === linkedSymbolId
              ? { ...sym, props: deepClone(updatedProps) }
              : sym
          )
        : present.symbols;

      return pushHistory(
        state,
        { ...present, blocks: nextBlocks, symbols: nextSymbols },
        action.coalesceKey
      );
    }

    case 'UPDATE_BLOCK_META': {
      const target = present.blocks.find((b) => b.id === action.id);
      if (!target) return state;

      const linkedSymbolId = target.symbolId;
      const hasWrapperStylePatch = action.patch.wrapperStyle !== undefined;

      const nextBlocks = present.blocks.map((block) => {
        if (block.id === action.id) {
          return {
            ...block,
            ...(action.patch.hidden !== undefined ? { hidden: action.patch.hidden } : {}),
            ...(action.patch.customLabel !== undefined
              ? { customLabel: action.patch.customLabel || undefined }
              : {}),
            ...(hasWrapperStylePatch
              ? { wrapperStyle: deepClone(action.patch.wrapperStyle) }
              : {}),
          };
        }
        if (linkedSymbolId && block.symbolId === linkedSymbolId && hasWrapperStylePatch) {
          return {
            ...block,
            wrapperStyle: deepClone(action.patch.wrapperStyle),
          };
        }
        return block;
      });

      const nextSymbols =
        linkedSymbolId && hasWrapperStylePatch
          ? present.symbols.map((sym) =>
              sym.id === linkedSymbolId
                ? { ...sym, wrapperStyle: deepClone(action.patch.wrapperStyle) }
                : sym
            )
          : present.symbols;

      return pushHistory(
        state,
        { ...present, blocks: nextBlocks, symbols: nextSymbols },
        action.coalesceKey
      );
    }

    case 'DELETE_BLOCK': {
      const nextBlocks = present.blocks.filter((b) => b.id !== action.id);
      if (nextBlocks.length === present.blocks.length) return state;
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'DUPLICATE_BLOCK': {
      const index = present.blocks.findIndex((b) => b.id === action.id);
      if (index === -1) return state;
      const source = present.blocks[index];
      const duplicate: BuilderBlock = {
        ...deepClone(source),
        id: action.newId,
      };
      const nextBlocks = [...present.blocks];
      nextBlocks.splice(index + 1, 0, duplicate);
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'MOVE_BLOCK': {
      const index = present.blocks.findIndex((b) => b.id === action.id);
      if (index === -1) return state;
      const targetIndex = action.direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= present.blocks.length) return state;
      const nextBlocks = [...present.blocks];
      const moved = nextBlocks[index];
      nextBlocks[index] = nextBlocks[targetIndex];
      nextBlocks[targetIndex] = moved;
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'REORDER_BLOCKS': {
      const blockById = new Map(present.blocks.map((b) => [b.id, b]));
      const nextBlocks: BuilderBlock[] = [];
      for (const id of action.orderedIds) {
        const found = blockById.get(id);
        if (found) nextBlocks.push(found);
      }
      if (nextBlocks.length !== present.blocks.length) return state;
      const unchanged = nextBlocks.every((b, i) => b.id === present.blocks[i]?.id);
      if (unchanged) return state;
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'SAVE_AS_SYMBOL': {
      const source = present.blocks.find((b) => b.id === action.blockId);
      if (!source) return state;
      const cleanName = action.name.trim() || `Símbolo ${present.symbols.length + 1}`;
      const newSymbol: ReusableSymbol = {
        id: action.symbolId,
        name: cleanName,
        createdAt: new Date().toISOString(),
        type: source.type,
        props: deepClone(source.props),
        ...(source.wrapperStyle
          ? { wrapperStyle: deepClone(source.wrapperStyle) }
          : {}),
      };
      const nextBlocks = present.blocks.map((b) =>
        b.id === action.blockId
          ? { ...b, symbolId: action.symbolId, customLabel: cleanName }
          : b
      );
      return pushHistory(state, {
        ...present,
        blocks: nextBlocks,
        symbols: [newSymbol, ...present.symbols],
      });
    }

    case 'INSERT_SYMBOL': {
      const symbol = present.symbols.find((s) => s.id === action.symbolId);
      if (!symbol) return state;
      const instance: BuilderBlock = {
        id: action.newId,
        type: symbol.type,
        props: deepClone(symbol.props),
        customLabel: symbol.name,
        symbolId: symbol.id,
        ...(symbol.wrapperStyle
          ? { wrapperStyle: deepClone(symbol.wrapperStyle) }
          : {}),
      };
      const nextBlocks = [...present.blocks];
      if (typeof action.index === 'number') {
        nextBlocks.splice(action.index, 0, instance);
      } else {
        nextBlocks.push(instance);
      }
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'DETACH_SYMBOL': {
      const target = present.blocks.find((b) => b.id === action.blockId);
      if (!target || !target.symbolId) return state;
      const nextBlocks = present.blocks.map((b) => {
        if (b.id !== action.blockId) return b;
        return {
          ...deepClone(b),
          symbolId: undefined,
        };
      });
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'RENAME_SYMBOL': {
      const cleanName = action.name.trim();
      if (!cleanName) return state;
      const nextSymbols = present.symbols.map((sym) =>
        sym.id === action.symbolId ? { ...sym, name: cleanName } : sym
      );
      const nextBlocks = present.blocks.map((b) =>
        b.symbolId === action.symbolId ? { ...b, customLabel: cleanName } : b
      );
      return pushHistory(state, {
        ...present,
        symbols: nextSymbols,
        blocks: nextBlocks,
      });
    }

    case 'DELETE_SYMBOL': {
      const nextSymbols = present.symbols.filter((s) => s.id !== action.symbolId);
      if (nextSymbols.length === present.symbols.length) return state;
      const nextBlocks = present.blocks.map((b) =>
        b.symbolId === action.symbolId ? { ...b, symbolId: undefined } : b
      );
      return pushHistory(state, {
        ...present,
        symbols: nextSymbols,
        blocks: nextBlocks,
      });
    }

    case 'UPDATE_SITE_THEME': {
      return pushHistory(
        state,
        {
          ...present,
          siteTheme: { ...present.siteTheme, ...action.patch },
        },
        'site-theme'
      );
    }

    case 'RESET_SITE_THEME': {
      return pushHistory(state, {
        ...present,
        siteTheme: { ...DEFAULT_SITE_THEME },
      });
    }

    case 'UNDO':
      return undoHistory(state);

    case 'REDO':
      return redoHistory(state);
  }
}

export interface BuilderContextValue {
  blocks: BuilderBlock[];
  siteTheme: SiteThemeTokens;
  symbols: ReusableSymbol[];
  activeBlockId: string | null;
  selectedBlock: BuilderBlock | null;
  studioTheme: StudioTheme;
  viewMode: ViewportMode;
  customViewportWidth: number;
  zoom: ZoomMode;
  isPreviewMode: boolean;
  isLeftPanelOpen: boolean;
  leftPanelTab: LeftPanelTab;
  inspectorTab: InspectorTab;
  focusedFieldRequest: FocusedFieldRequest | null;
  isSelectorOpen: boolean;
  isJsonModalOpen: boolean;
  canUndo: boolean;
  canRedo: boolean;
  setActiveBlockId: (id: string | null) => void;
  setStudioTheme: (theme: StudioTheme) => void;
  toggleStudioTheme: () => void;
  setViewMode: (mode: ViewportMode) => void;
  setCustomViewportWidth: (width: number) => void;
  setZoom: (zoom: ZoomMode) => void;
  setIsPreviewMode: (preview: boolean) => void;
  setIsLeftPanelOpen: (open: boolean) => void;
  setLeftPanelTab: (tab: LeftPanelTab) => void;
  setInspectorTab: (tab: InspectorTab) => void;
  requestFocusField: (blockId: string, fieldKey: string) => void;
  setIsSelectorOpen: (open: boolean) => void;
  setIsJsonModalOpen: (open: boolean) => void;
  addBlock: (type: BlockData['type'], index?: number) => void;
  updateBlockProps: (
    id: string,
    props: Record<string, unknown>,
    coalesceKey?: string
  ) => void;
  updateBlockMeta: (
    id: string,
    patch: BuilderBlockMetaPatch,
    coalesceKey?: string
  ) => void;
  deleteBlock: (id: string) => void;
  duplicateBlock: (id: string) => void;
  moveBlockUp: (id: string) => void;
  moveBlockDown: (id: string) => void;
  reorderBlocks: (orderedIds: string[]) => void;
  saveAsSymbol: (blockId: string, name: string) => void;
  insertSymbol: (symbolId: string, index?: number) => void;
  detachSymbol: (blockId: string) => void;
  renameSymbol: (symbolId: string, name: string) => void;
  deleteSymbol: (symbolId: string) => void;
  updateSiteTheme: (patch: Partial<SiteThemeTokens>) => void;
  resetSiteTheme: () => void;
  undo: () => void;
  redo: () => void;
}

const BuilderContext = createContext<BuilderContextValue | null>(null);

interface BuilderProviderProps {
  initialBlocks?: BlockData[];
  initialTheme?: Partial<SiteThemeTokens>;
  defaultStudioTheme?: StudioTheme;
  onThemeChange?: (theme: SiteThemeTokens) => void;
  children: React.ReactNode;
}

export const BuilderProvider = ({
  initialBlocks = [],
  initialTheme,
  defaultStudioTheme = 'light',
  onThemeChange,
  children,
}: BuilderProviderProps) => {
  const [history, dispatch] = useReducer(
    historyReducer,
    undefined,
    () =>
      createHistory<PageSnapshot>({
        blocks: fromInitialBlocks(initialBlocks),
        siteTheme: { ...DEFAULT_SITE_THEME, ...initialTheme },
        symbols: readStoredSymbols(),
      })
  );

  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [studioTheme, setStudioThemeState] = useState<StudioTheme>(() =>
    readStoredStudioTheme(defaultStudioTheme)
  );
  const [viewMode, setViewMode] = useState<ViewportMode>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 768 ? 'mobile' : 'desktop'
  );
  const [customViewportWidth, setCustomViewportWidthState] = useState<number>(1024);
  const [zoom, setZoom] = useState<ZoomMode>(100);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 768 : true
  );
  const [leftPanelTab, setLeftPanelTab] = useState<LeftPanelTab>('blocks');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('content');
  const [focusedFieldRequest, setFocusedFieldRequest] =
    useState<FocusedFieldRequest | null>(null);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);

  const { blocks, siteTheme, symbols } = history.present;
  const selectedBlock = blocks.find((b) => b.id === activeBlockId) || null;

  useEffect(() => {
    writeStoredSymbols(symbols);
  }, [symbols]);

  useEffect(() => {
    onThemeChange?.(siteTheme);
  }, [siteTheme, onThemeChange]);

  const setStudioTheme = (theme: StudioTheme) => {
    setStudioThemeState(theme);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STUDIO_THEME_STORAGE_KEY, theme);
      } catch {
        // Ignore storage write errors
      }
    }
  };

  const toggleStudioTheme = () => {
    setStudioTheme(studioTheme === 'light' ? 'dark' : 'light');
  };

  const setCustomViewportWidth = (width: number) => {
    const clamped = Math.max(320, Math.min(1920, Math.round(width || 320)));
    setCustomViewportWidthState(clamped);
  };

  const requestFocusField = (blockId: string, fieldKey: string) => {
    setActiveBlockId(blockId);
    setInspectorTab('content');
    setFocusedFieldRequest({
      blockId,
      fieldKey,
      nonce: Date.now() + Math.random(),
    });
  };

  // Global keyboard shortcuts (Undo / Redo / Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isJsonModalOpen) {
          setIsJsonModalOpen(false);
          return;
        }
        if (isSelectorOpen) {
          setIsSelectorOpen(false);
          return;
        }
        if (isPreviewMode) {
          setIsPreviewMode(false);
          return;
        }
      }

      const target = e.target as HTMLElement | null;
      const isEditableTarget =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if (isEditableTarget) return;

      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;

      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        dispatch({ type: 'UNDO' });
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        dispatch({ type: 'REDO' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isJsonModalOpen, isSelectorOpen, isPreviewMode]);

  const value: BuilderContextValue = {
    blocks,
    siteTheme,
    symbols,
    activeBlockId,
    selectedBlock,
    studioTheme,
    viewMode,
    customViewportWidth,
    zoom,
    isPreviewMode,
    isLeftPanelOpen,
    leftPanelTab,
    inspectorTab,
    focusedFieldRequest,
    isSelectorOpen,
    isJsonModalOpen,
    canUndo: canUndo(history),
    canRedo: canRedo(history),
    setActiveBlockId,
    setStudioTheme,
    toggleStudioTheme,
    setViewMode,
    setCustomViewportWidth,
    setZoom,
    setIsPreviewMode,
    setIsLeftPanelOpen,
    setLeftPanelTab,
    setInspectorTab,
    requestFocusField,
    setIsSelectorOpen,
    setIsJsonModalOpen,
    addBlock: (blockType, index) => {
      const newId = generateBuilderId('blk');
      dispatch({ type: 'ADD_BLOCK', blockType, index, newId });
      setActiveBlockId(newId);
    },
    updateBlockProps: (id, props, coalesceKey) => {
      dispatch({ type: 'UPDATE_BLOCK_PROPS', id, props, coalesceKey });
    },
    updateBlockMeta: (id, patch, coalesceKey) => {
      dispatch({ type: 'UPDATE_BLOCK_META', id, patch, coalesceKey });
    },
    deleteBlock: (id) => {
      dispatch({ type: 'DELETE_BLOCK', id });
      if (activeBlockId === id) setActiveBlockId(null);
    },
    duplicateBlock: (id) => {
      const newId = generateBuilderId('blk');
      dispatch({ type: 'DUPLICATE_BLOCK', id, newId });
      setActiveBlockId(newId);
    },
    moveBlockUp: (id) => {
      dispatch({ type: 'MOVE_BLOCK', id, direction: 'up' });
    },
    moveBlockDown: (id) => {
      dispatch({ type: 'MOVE_BLOCK', id, direction: 'down' });
    },
    reorderBlocks: (orderedIds) => {
      dispatch({ type: 'REORDER_BLOCKS', orderedIds });
    },
    saveAsSymbol: (blockId, name) => {
      const symbolId = generateBuilderId('sym');
      dispatch({ type: 'SAVE_AS_SYMBOL', blockId, symbolId, name });
    },
    insertSymbol: (symbolId, index) => {
      const newId = generateBuilderId('blk');
      dispatch({ type: 'INSERT_SYMBOL', symbolId, index, newId });
      setActiveBlockId(newId);
    },
    detachSymbol: (blockId) => {
      dispatch({ type: 'DETACH_SYMBOL', blockId });
    },
    renameSymbol: (symbolId, name) => {
      dispatch({ type: 'RENAME_SYMBOL', symbolId, name });
    },
    deleteSymbol: (symbolId) => {
      dispatch({ type: 'DELETE_SYMBOL', symbolId });
    },
    updateSiteTheme: (patch) => {
      dispatch({ type: 'UPDATE_SITE_THEME', patch });
    },
    resetSiteTheme: () => {
      dispatch({ type: 'RESET_SITE_THEME' });
    },
    undo: () => dispatch({ type: 'UNDO' }),
    redo: () => dispatch({ type: 'REDO' }),
  };

  return (
    <BuilderContext.Provider value={value}>{children}</BuilderContext.Provider>
  );
};

export function useBuilder(): BuilderContextValue {
  const ctx = useContext(BuilderContext);
  if (!ctx) {
    throw new Error('useBuilder must be used within a BuilderProvider');
  }
  return ctx;
}

export function useOptionalBuilder(): BuilderContextValue | null {
  return useContext(BuilderContext);
}
