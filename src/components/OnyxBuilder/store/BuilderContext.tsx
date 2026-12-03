import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { BlockData } from 'onyx-ui-components';
import {
  DEFAULT_SITE_THEME,
  deepClone,
  fromInitialBlocks,
  generateBuilderId,
  normalizeSiteTheme,
  type BlockVariant,
  type BlockWrapperStyle,
  type BuilderBlock,
  type BuilderBlockType,
  type FocusedFieldRequest,
  type InspectorTab,
  type LeftPanelTab,
  type PageSnapshot,
  type PreviewVariantMode,
  type ReusableSymbol,
  type SiteThemeTokens,
  type StudioMode,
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
  replacePresentHistory,
  undoHistory,
  type HistoryState,
} from './history';
import {
  getBlockSchema,
  getDefaultPropsForBlock,
} from '../registry/blockRegistry';
import {
  normalizePageSlug,
  slugify,
  type ApiConnection,
  type CmsCollection,
  type CmsCollectionItem,
  type CmsLead,
  type CmsPage,
  type CmsProjectData,
  type CustomPluginDefinition,
  type GlobalLayoutSlot,
  type GlobalSlotKey,
  type MediaAsset,
  type PageKind,
  type PageRelease,
  type PageSeoMetadata,
  type PreviewSource,
} from '../cms/types';
import { syncCustomPluginsRegistry } from '../plugins/customPluginEngine';
import type { CmsRepository } from '../cms/repository';
import {
  CMS_LEADS_SYNC_STORAGE_KEY,
  CMS_PREVIEW_SYNC_CHANNEL,
  LocalCmsRepository,
  MemoryCmsRepository,
} from '../cms/localRepository';
import { createSeedCmsProject } from '../cms/seedData';
import { processUploadedImageFile } from '../cms/mediaUtils';
import { downloadProjectBackup } from '../cms/projectBackup';
import type {
  PropLoaderBinding,
  RestApiLoaderConfig,
  RestLoaderCacheEntry,
} from '../loaders/types';
import {
  buildRestLoaderCacheKey,
  fetchRestApiLoader,
} from '../loaders/loaderEngine';
import {
  buildCanvasRootFromColumns,
  findCanvasNode,
  type CanvasFrameNode,
  type CanvasNode,
  type CanvasSimulateState,
} from '../layout/canvas/canvasTypes';
import {
  buildFreeAtomicSection,
  buildFreeCanvasPreset,
  buildFreeNodeForAtomic,
  buildFreeNodeForPreset,
  resolveNextBlockInsertIndex,
  wrapBlockInLayoutWithNode,
  type BuiltFreeCanvasNode,
  type DraggingPaletteItem,
  type FreeAtomicPresetType,
  type FreeCanvasPresetId,
} from '../layout/canvas/freeElementPresets';
import {
  duplicateCanvasNodeInTree,
  findCanvasParentFrame,
  insertNodeRelativeToTarget,
  isRootCanvasNode,
  moveCanvasNodeInTree,
  removeCanvasNodeFromTree,
  resolveDefaultContainerFrameId,
  resolveDeleteShortcutAction,
  resolveNextSelectionAfterNodeDelete,
  wrapCanvasNodeInFrame,
} from '../layout/canvas/nodeTreeUtils';
import {
  commitLayoutCanvasRoot,
  normalizeLayoutContainerProps,
} from '../layout/layoutTypes';

const STUDIO_THEME_STORAGE_KEY = 'onyx-builder:studio-theme-v2';

function findFirstNestedFrameId(root: CanvasFrameNode): string | null {
  if (findCanvasNode(root, 'seed_bento_card_1')) {
    return 'seed_bento_card_1';
  }
  for (const child of root.children) {
    if (child.kind === 'frame') {
      for (const grand of child.children) {
        if (grand.kind === 'frame') return grand.id;
      }
      return child.id;
    }
  }
  return root.id;
}

function pickInitialShowcaseTarget(
  blocks: BuilderBlock[]
): { blockId: string; nodeId: string | null } | null {
  const framesBlock =
    blocks.find((b) => b.id === 'seed_bento_frames_1' && b.type === 'LayoutContainer') ??
    blocks.find(
      (b) =>
        b.type === 'LayoutContainer' &&
        Boolean(normalizeLayoutContainerProps(b.props).canvasRoot)
    );
  if (framesBlock) {
    const layoutCfg = normalizeLayoutContainerProps(framesBlock.props);
    const root = layoutCfg.canvasRoot ?? buildCanvasRootFromColumns(layoutCfg);
    return {
      blockId: framesBlock.id,
      nodeId: findFirstNestedFrameId(root),
    };
  }
  if (blocks.length > 0) {
    return { blockId: blocks[0].id, nodeId: null };
  }
  return null;
}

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

export interface BuilderBlockMetaPatch {
  hidden?: boolean;
  customLabel?: string;
  wrapperStyle?: BlockWrapperStyle;
}

export interface CreatePageInput {
  title: string;
  slug?: string;
  kind?: PageKind;
  boundCollectionId?: string;
  initialBlocks?: BuilderBlock[];
}

export interface UpdatePageMetaPatch {
  title?: string;
  slug?: string;
  isHome?: boolean;
  kind?: PageKind;
  boundCollectionId?: string;
  showGlobalHeader?: boolean;
  showGlobalFooter?: boolean;
}

interface CmsEditorState {
  project: CmsProjectData;
  activePageId: string;
  history: HistoryState<PageSnapshot>;
  hydrated: boolean;
}

type HistoryAction =
  | {
      type: 'ADD_BLOCK';
      blockType: BuilderBlockType;
      index?: number;
      newId: string;
      overrideProps?: Record<string, unknown>;
      wrapperStyle?: BlockWrapperStyle;
      customLabel?: string;
    }
  | {
      type: 'UPDATE_BLOCK_PROPS';
      id: string;
      props: Record<string, unknown>;
      coalesceKey?: string;
      replacePresent?: boolean;
    }
  | {
      type: 'UPDATE_BLOCK_META';
      id: string;
      patch: BuilderBlockMetaPatch;
      coalesceKey?: string;
      replacePresent?: boolean;
    }
  | { type: 'DELETE_BLOCK'; id: string }
  | { type: 'DUPLICATE_BLOCK'; id: string; newId: string }
  | { type: 'MOVE_BLOCK'; id: string; direction: 'up' | 'down' }
  | { type: 'REORDER_BLOCKS'; orderedIds: string[] }
  | {
      type: 'WRAP_BLOCK_IN_LAYOUT_WITH_NODE';
      blockId: string;
      newNode: CanvasNode;
      position: 'above' | 'below';
      labelFallback?: string;
    }
  | { type: 'SAVE_AS_SYMBOL'; blockId: string; symbolId: string; name: string }
  | { type: 'INSERT_SYMBOL'; symbolId: string; index?: number; newId: string }
  | { type: 'DETACH_SYMBOL'; blockId: string }
  | { type: 'RENAME_SYMBOL'; symbolId: string; name: string }
  | { type: 'DELETE_SYMBOL'; symbolId: string }
  | { type: 'UPDATE_SITE_THEME'; patch: Partial<SiteThemeTokens> }
  | { type: 'RESET_SITE_THEME' }
  | {
      type: 'UPDATE_BLOCK_LOADER';
      blockId: string;
      propKey: string;
      binding: PropLoaderBinding | null;
    }
  | { type: 'ENABLE_BLOCK_VARIANTS'; blockId: string }
  | { type: 'ADD_BLOCK_VARIANT'; blockId: string; name?: string }
  | { type: 'SELECT_BLOCK_VARIANT'; blockId: string; variantId: string }
  | {
      type: 'UPDATE_BLOCK_VARIANT_META';
      blockId: string;
      variantId: string;
      patch: { name?: string; trafficPercent?: number };
    }
  | { type: 'DELETE_BLOCK_VARIANT'; blockId: string; variantId: string }
  | { type: 'BALANCE_BLOCK_VARIANTS'; blockId: string }
  | {
      type: 'APPLY_GENERATED_BLOCKS';
      blocks: BuilderBlock[];
      mode: 'append' | 'replace';
    }
  | { type: 'REPLACE_PAGE_BLOCKS'; blocks: BuilderBlock[] }
  | { type: 'UNDO' }
  | { type: 'REDO' };

type CmsStoreAction =
  | HistoryAction
  | { type: 'HYDRATE_PROJECT'; project: CmsProjectData }
  | { type: 'SELECT_PAGE'; pageId: string }
  | { type: 'CREATE_PAGE'; page: CmsPage }
  | { type: 'DUPLICATE_PAGE'; sourcePageId: string; newPageId: string }
  | { type: 'UPDATE_PAGE_META'; pageId: string; patch: UpdatePageMetaPatch }
  | { type: 'UPDATE_PAGE_SEO'; pageId: string; patch: Partial<PageSeoMetadata> }
  | { type: 'DELETE_PAGE'; pageId: string }
  | { type: 'PUBLISH_PAGE'; pageId: string; note?: string }
  | { type: 'UNPUBLISH_PAGE'; pageId: string }
  | { type: 'DISCARD_DRAFT'; pageId: string }
  | { type: 'ROLLBACK_RELEASE'; releaseId: string }
  | { type: 'TOGGLE_PLUGIN'; pluginId: string }
  | {
      type: 'UPDATE_PLUGIN_SETTINGS';
      pluginId: string;
      settings: Record<string, unknown>;
    }
  | {
      type: 'UPDATE_GLOBAL_SLOT';
      slot: GlobalSlotKey;
      patch: { enabled?: boolean; props?: Record<string, unknown> };
    }
  | { type: 'SAVE_COLLECTION'; collection: CmsCollection }
  | { type: 'DELETE_COLLECTION'; collectionId: string }
  | { type: 'SAVE_COLLECTION_ITEM'; item: CmsCollectionItem }
  | { type: 'DELETE_COLLECTION_ITEM'; itemId: string }
  | { type: 'ADD_MEDIA'; asset: MediaAsset }
  | { type: 'UPDATE_MEDIA'; id: string; patch: { name?: string; alt?: string } }
  | { type: 'DELETE_MEDIA'; id: string }
  | { type: 'HYDRATE_LEADS'; leads: CmsLead[] }
  | { type: 'ADD_LEAD'; lead: CmsLead }
  | { type: 'DELETE_LEAD'; id: string }
  | { type: 'SAVE_API_CONNECTION'; connection: ApiConnection }
  | { type: 'DELETE_API_CONNECTION'; connectionId: string }
  | { type: 'SAVE_CUSTOM_PLUGIN'; plugin: CustomPluginDefinition }
  | { type: 'DELETE_CUSTOM_PLUGIN'; pluginId: string };

function blocksDiffer(a: BuilderBlock[], b: BuilderBlock[] | null): boolean {
  if (!b) return true;
  return JSON.stringify(a) !== JSON.stringify(b);
}

function syncActiveVariant(block: BuilderBlock): BuilderBlock {
  if (!block.variants || block.variants.length === 0) return block;
  const activeId = block.activeVariantId ?? block.variants[0].id;
  return {
    ...block,
    activeVariantId: activeId,
    variants: block.variants.map((v) =>
      v.id === activeId
        ? {
            ...v,
            props: deepClone(block.props),
            ...(block.wrapperStyle
              ? { wrapperStyle: deepClone(block.wrapperStyle) }
              : { wrapperStyle: undefined }),
            ...(block.loaders
              ? { loaders: deepClone(block.loaders) }
              : { loaders: undefined }),
          }
        : v
    ),
  };
}

function balanceVariantPercents(variants: BlockVariant[]): BlockVariant[] {
  if (variants.length === 0) return variants;
  const base = Math.floor(100 / variants.length);
  const remainder = 100 - base * variants.length;
  return variants.map((v, idx) => ({
    ...v,
    trafficPercent: base + (idx === 0 ? remainder : 0),
  }));
}

function reduceHistory(
  state: HistoryState<PageSnapshot>,
  action: HistoryAction
): HistoryState<PageSnapshot> {
  const { present } = state;

  switch (action.type) {
    case 'ADD_BLOCK': {
      const newBlock: BuilderBlock = {
        id: action.newId,
        type: action.blockType,
        props: action.overrideProps
          ? deepClone(action.overrideProps)
          : getDefaultPropsForBlock(action.blockType),
        ...(action.wrapperStyle
          ? { wrapperStyle: deepClone(action.wrapperStyle) }
          : {}),
        ...(action.customLabel ? { customLabel: action.customLabel } : {}),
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
          return syncActiveVariant({ ...block, props: updatedProps });
        }
        if (linkedSymbolId && block.symbolId === linkedSymbolId) {
          return syncActiveVariant({ ...block, props: deepClone(updatedProps) });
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

      const nextSnapshot = {
        ...present,
        blocks: nextBlocks,
        symbols: nextSymbols,
      };
      return action.replacePresent
        ? replacePresentHistory(state, nextSnapshot)
        : pushHistory(state, nextSnapshot, action.coalesceKey);
    }

    case 'UPDATE_BLOCK_META': {
      const target = present.blocks.find((b) => b.id === action.id);
      if (!target) return state;

      const linkedSymbolId = target.symbolId;
      const hasWrapperStylePatch = action.patch.wrapperStyle !== undefined;

      const nextBlocks = present.blocks.map((block) => {
        if (block.id === action.id) {
          return syncActiveVariant({
            ...block,
            ...(action.patch.hidden !== undefined
              ? { hidden: action.patch.hidden }
              : {}),
            ...(action.patch.customLabel !== undefined
              ? { customLabel: action.patch.customLabel || undefined }
              : {}),
            ...(hasWrapperStylePatch
              ? { wrapperStyle: deepClone(action.patch.wrapperStyle) }
              : {}),
          });
        }
        if (linkedSymbolId && block.symbolId === linkedSymbolId && hasWrapperStylePatch) {
          return syncActiveVariant({
            ...block,
            wrapperStyle: deepClone(action.patch.wrapperStyle),
          });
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

      const nextSnapshot = { ...present, blocks: nextBlocks, symbols: nextSymbols };
      if (action.replacePresent) {
        return replacePresentHistory(state, nextSnapshot);
      }

      return pushHistory(
        state,
        nextSnapshot,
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

    case 'WRAP_BLOCK_IN_LAYOUT_WITH_NODE': {
      const targetIdx = present.blocks.findIndex((b) => b.id === action.blockId);
      if (targetIdx === -1) return state;
      const target = present.blocks[targetIdx];
      if (target.type === 'LayoutContainer') return state;
      const wrapped = wrapBlockInLayoutWithNode(
        target,
        action.newNode,
        action.position,
        action.labelFallback
      );
      const nextBlocks = [...present.blocks];
      nextBlocks[targetIdx] = wrapped;
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'SAVE_AS_SYMBOL': {
      const source = present.blocks.find((b) => b.id === action.blockId);
      if (!source) return state;
      const cleanName =
        action.name.trim() || `Símbolo ${present.symbols.length + 1}`;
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
      const nextBlocks = present.blocks.map((b) =>
        b.id === action.blockId ? { ...deepClone(b), symbolId: undefined } : b
      );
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

    case 'UPDATE_SITE_THEME':
      return pushHistory(
        state,
        {
          ...present,
          siteTheme: normalizeSiteTheme({
            ...present.siteTheme,
            ...action.patch,
          }),
        },
        'site-theme'
      );

    case 'RESET_SITE_THEME':
      return pushHistory(state, {
        ...present,
        siteTheme: { ...DEFAULT_SITE_THEME },
      });

    case 'UPDATE_BLOCK_LOADER': {
      const nextBlocks = present.blocks.map((block) => {
        if (block.id !== action.blockId) return block;
        const currentLoaders = { ...block.loaders };
        if (action.binding === null) {
          delete currentLoaders[action.propKey];
        } else {
          currentLoaders[action.propKey] = deepClone(action.binding);
        }
        const hasAny = Object.keys(currentLoaders).length > 0;
        return syncActiveVariant({
          ...block,
          loaders: hasAny ? currentLoaders : undefined,
        });
      });
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'ENABLE_BLOCK_VARIANTS': {
      const nextBlocks = present.blocks.map((block) => {
        if (block.id !== action.blockId) return block;
        if (block.variants && block.variants.length >= 2) return block;
        const varA: BlockVariant = {
          id: generateBuilderId('var'),
          name: 'Variante A',
          trafficPercent: 50,
          props: deepClone(block.props),
          ...(block.wrapperStyle
            ? { wrapperStyle: deepClone(block.wrapperStyle) }
            : {}),
          ...(block.loaders ? { loaders: deepClone(block.loaders) } : {}),
        };
        const varB: BlockVariant = {
          id: generateBuilderId('var'),
          name: 'Variante B',
          trafficPercent: 50,
          props: deepClone(block.props),
          ...(block.wrapperStyle
            ? { wrapperStyle: deepClone(block.wrapperStyle) }
            : {}),
          ...(block.loaders ? { loaders: deepClone(block.loaders) } : {}),
        };
        return {
          ...block,
          variants: [varA, varB],
          activeVariantId: varB.id,
        };
      });
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'ADD_BLOCK_VARIANT': {
      const nextBlocks = present.blocks.map((block) => {
        if (block.id !== action.blockId) return block;
        const existing = block.variants ?? [];
        const letter = String.fromCharCode(65 + existing.length);
        const newVar: BlockVariant = {
          id: generateBuilderId('var'),
          name: action.name?.trim() || `Variante ${letter}`,
          trafficPercent: 0,
          props: deepClone(block.props),
          ...(block.wrapperStyle
            ? { wrapperStyle: deepClone(block.wrapperStyle) }
            : {}),
          ...(block.loaders ? { loaders: deepClone(block.loaders) } : {}),
        };
        const balanced = balanceVariantPercents([...existing, newVar]);
        return {
          ...block,
          variants: balanced,
          activeVariantId: newVar.id,
        };
      });
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'SELECT_BLOCK_VARIANT': {
      const nextBlocks = present.blocks.map((block) => {
        if (block.id !== action.blockId || !block.variants) return block;
        const synced = syncActiveVariant(block);
        const target = synced.variants?.find((v) => v.id === action.variantId);
        if (!target) return synced;
        return {
          ...synced,
          activeVariantId: target.id,
          props: deepClone(target.props),
          wrapperStyle: target.wrapperStyle
            ? deepClone(target.wrapperStyle)
            : undefined,
          loaders: target.loaders ? deepClone(target.loaders) : undefined,
        };
      });
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'UPDATE_BLOCK_VARIANT_META': {
      const nextBlocks = present.blocks.map((block) => {
        if (block.id !== action.blockId || !block.variants) return block;
        return {
          ...block,
          variants: block.variants.map((v) =>
            v.id === action.variantId
              ? {
                  ...v,
                  ...(action.patch.name !== undefined
                    ? { name: action.patch.name }
                    : {}),
                  ...(action.patch.trafficPercent !== undefined
                    ? {
                        trafficPercent: Math.max(
                          0,
                          Math.min(100, action.patch.trafficPercent)
                        ),
                      }
                    : {}),
                }
              : v
          ),
        };
      });
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'DELETE_BLOCK_VARIANT': {
      const nextBlocks = present.blocks.map((block) => {
        if (block.id !== action.blockId || !block.variants) return block;
        const remaining = block.variants.filter((v) => v.id !== action.variantId);
        if (remaining.length <= 1) {
          const keeper = remaining[0];
          return {
            ...block,
            variants: undefined,
            activeVariantId: undefined,
            ...(keeper
              ? {
                  props: deepClone(keeper.props),
                  wrapperStyle: keeper.wrapperStyle
                    ? deepClone(keeper.wrapperStyle)
                    : undefined,
                  loaders: keeper.loaders ? deepClone(keeper.loaders) : undefined,
                }
              : {}),
          };
        }
        const balanced = balanceVariantPercents(remaining);
        const nextActive =
          block.activeVariantId === action.variantId
            ? balanced[0]
            : balanced.find((v) => v.id === block.activeVariantId) ?? balanced[0];
        return {
          ...block,
          variants: balanced,
          activeVariantId: nextActive.id,
          props: deepClone(nextActive.props),
          wrapperStyle: nextActive.wrapperStyle
            ? deepClone(nextActive.wrapperStyle)
            : undefined,
          loaders: nextActive.loaders ? deepClone(nextActive.loaders) : undefined,
        };
      });
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'BALANCE_BLOCK_VARIANTS': {
      const nextBlocks = present.blocks.map((block) => {
        if (block.id !== action.blockId || !block.variants) return block;
        return {
          ...block,
          variants: balanceVariantPercents(block.variants),
        };
      });
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'APPLY_GENERATED_BLOCKS': {
      const cloned = deepClone(action.blocks);
      const nextBlocks =
        action.mode === 'replace' ? cloned : [...present.blocks, ...cloned];
      return pushHistory(state, { ...present, blocks: nextBlocks });
    }

    case 'REPLACE_PAGE_BLOCKS':
      return pushHistory(state, {
        ...present,
        blocks: deepClone(action.blocks),
      });

    case 'UNDO':
      return undoHistory(state);

    case 'REDO':
      return redoHistory(state);
  }
}

function syncSymbolsAcrossAllPages(
  pages: CmsPage[],
  activePageId: string,
  activeDraft: BuilderBlock[],
  nextSymbols: ReusableSymbol[],
  removedSymbolId?: string
): CmsPage[] {
  const symbolMap = new Map(nextSymbols.map((s) => [s.id, s]));
  const now = new Date().toISOString();

  return pages.map((page) => {
    if (page.id === activePageId) {
      return {
        ...page,
        draftContent: activeDraft,
        hasUnpublishedChanges: blocksDiffer(activeDraft, page.publishedContent),
        updatedAt: now,
      };
    }

    let changed = false;
    const syncedDraft = page.draftContent.map((block) => {
      if (!block.symbolId) return block;
      if (removedSymbolId && block.symbolId === removedSymbolId) {
        changed = true;
        return { ...block, symbolId: undefined };
      }
      const sym = symbolMap.get(block.symbolId);
      if (!sym) return block;
      const nextProps = deepClone(sym.props);
      const nextWrapper = sym.wrapperStyle ? deepClone(sym.wrapperStyle) : undefined;
      if (
        JSON.stringify(block.props) !== JSON.stringify(nextProps) ||
        JSON.stringify(block.wrapperStyle) !== JSON.stringify(nextWrapper) ||
        block.customLabel !== sym.name
      ) {
        changed = true;
        return {
          ...block,
          props: nextProps,
          customLabel: sym.name,
          ...(nextWrapper ? { wrapperStyle: nextWrapper } : {}),
        };
      }
      return block;
    });

    if (!changed) return page;
    return {
      ...page,
      draftContent: syncedDraft,
      hasUnpublishedChanges: blocksDiffer(syncedDraft, page.publishedContent),
      updatedAt: now,
    };
  });
}

function cmsReducer(state: CmsEditorState, action: CmsStoreAction): CmsEditorState {
  switch (action.type) {
    case 'HYDRATE_PROJECT': {
      const homePage =
        action.project.pages.find((p) => p.isHome) ?? action.project.pages[0];
      const activeId = homePage?.id ?? state.activePageId;
      return {
        project: action.project,
        activePageId: activeId,
        history: createHistory<PageSnapshot>({
          blocks: deepClone(homePage?.draftContent ?? []),
          siteTheme: deepClone(action.project.siteTheme),
          symbols: deepClone(action.project.symbols),
        }),
        hydrated: true,
      };
    }

    case 'SELECT_PAGE': {
      const target = state.project.pages.find((p) => p.id === action.pageId);
      if (!target) return state;
      return {
        ...state,
        activePageId: target.id,
        history: createHistory<PageSnapshot>({
          blocks: deepClone(target.draftContent),
          siteTheme: deepClone(state.project.siteTheme),
          symbols: deepClone(state.project.symbols),
        }),
      };
    }

    case 'CREATE_PAGE': {
      const nextPages = [...state.project.pages, action.page];
      return {
        ...state,
        activePageId: action.page.id,
        project: {
          ...state.project,
          pages: nextPages,
        },
        history: createHistory<PageSnapshot>({
          blocks: deepClone(action.page.draftContent),
          siteTheme: deepClone(state.project.siteTheme),
          symbols: deepClone(state.project.symbols),
        }),
      };
    }

    case 'DUPLICATE_PAGE': {
      const src = state.project.pages.find((p) => p.id === action.sourcePageId);
      if (!src) return state;
      const now = new Date().toISOString();
      const copySlug = normalizePageSlug(`${src.slug}-copia`, false);
      const duplicated: CmsPage = {
        ...deepClone(src),
        id: action.newPageId,
        title: `${src.title} (Cópia)`,
        slug: copySlug,
        isHome: false,
        status: 'draft',
        publishedContent: null,
        publishedAt: null,
        hasUnpublishedChanges: true,
        createdAt: now,
        updatedAt: now,
      };
      return {
        ...state,
        activePageId: duplicated.id,
        project: {
          ...state.project,
          pages: [...state.project.pages, duplicated],
        },
        history: createHistory<PageSnapshot>({
          blocks: deepClone(duplicated.draftContent),
          siteTheme: deepClone(state.project.siteTheme),
          symbols: deepClone(state.project.symbols),
        }),
      };
    }

    case 'UPDATE_PAGE_META': {
      const now = new Date().toISOString();
      const settingHome = action.patch.isHome === true;
      const nextPages = state.project.pages.map((p) => {
        if (p.id !== action.pageId) {
          return settingHome && p.isHome ? { ...p, isHome: false } : p;
        }
        const nextIsHome = action.patch.isHome ?? p.isHome;
        const nextSlug =
          action.patch.slug !== undefined
            ? normalizePageSlug(action.patch.slug, nextIsHome)
            : nextIsHome
            ? '/'
            : p.slug;
        return {
          ...p,
          ...(action.patch.title !== undefined ? { title: action.patch.title } : {}),
          slug: nextSlug,
          isHome: nextIsHome,
          ...(action.patch.kind !== undefined ? { kind: action.patch.kind } : {}),
          ...(action.patch.boundCollectionId !== undefined
            ? { boundCollectionId: action.patch.boundCollectionId }
            : {}),
          layout: {
            showGlobalHeader:
              action.patch.showGlobalHeader ?? p.layout.showGlobalHeader,
            showGlobalFooter:
              action.patch.showGlobalFooter ?? p.layout.showGlobalFooter,
          },
          updatedAt: now,
        };
      });
      return {
        ...state,
        project: {
          ...state.project,
          pages: nextPages,
        },
      };
    }

    case 'UPDATE_PAGE_SEO': {
      const now = new Date().toISOString();
      return {
        ...state,
        project: {
          ...state.project,
          pages: state.project.pages.map((p) =>
            p.id === action.pageId
              ? { ...p, seo: { ...p.seo, ...action.patch }, updatedAt: now }
              : p
          ),
        },
      };
    }

    case 'DELETE_PAGE': {
      if (state.project.pages.length <= 1) return state;
      const remaining = state.project.pages.filter((p) => p.id !== action.pageId);
      if (!remaining.some((p) => p.isHome) && remaining[0]) {
        remaining[0] = { ...remaining[0], isHome: true, slug: '/' };
      }
      const nextActiveId =
        state.activePageId === action.pageId ? remaining[0].id : state.activePageId;
      const nextActivePage =
        remaining.find((p) => p.id === nextActiveId) ?? remaining[0];
      return {
        ...state,
        activePageId: nextActivePage.id,
        project: {
          ...state.project,
          pages: remaining,
        },
        history:
          state.activePageId === action.pageId
            ? createHistory<PageSnapshot>({
                blocks: deepClone(nextActivePage.draftContent),
                siteTheme: deepClone(state.project.siteTheme),
                symbols: deepClone(state.project.symbols),
              })
            : state.history,
      };
    }

    case 'PUBLISH_PAGE': {
      const now = new Date().toISOString();
      const targetPage = state.project.pages.find((p) => p.id === action.pageId);
      if (!targetPage) return state;

      const existingReleases = state.project.releases.filter(
        (r) => r.pageId === action.pageId
      );
      const nextVersionNumber =
        existingReleases.reduce(
          (max, rel) => Math.max(max, rel.versionNumber),
          0
        ) + 1;

      const newRelease: PageRelease = {
        id: generateBuilderId('rel'),
        pageId: action.pageId,
        versionNumber: nextVersionNumber,
        note:
          action.note?.trim() ||
          `Publicação v${nextVersionNumber} (${targetPage.title})`,
        publishedAt: now,
        snapshot: deepClone(targetPage.draftContent),
        seoSnapshot: deepClone(targetPage.seo),
      };

      const nextPages = state.project.pages.map((p) =>
        p.id === action.pageId
          ? {
              ...p,
              publishedContent: deepClone(p.draftContent),
              status: 'published' as const,
              publishedAt: now,
              hasUnpublishedChanges: false,
              updatedAt: now,
            }
          : p
      );
      return {
        ...state,
        project: {
          ...state.project,
          pages: nextPages,
          releases: [newRelease, ...state.project.releases],
        },
      };
    }

    case 'ROLLBACK_RELEASE': {
      const release = state.project.releases.find(
        (r) => r.id === action.releaseId
      );
      if (!release) return state;
      const targetPage = state.project.pages.find(
        (p) => p.id === release.pageId
      );
      if (!targetPage) return state;

      const restoredBlocks = deepClone(release.snapshot);
      const restoredSeo = deepClone(release.seoSnapshot);
      const now = new Date().toISOString();

      const nextPages = state.project.pages.map((p) =>
        p.id === targetPage.id
          ? {
              ...p,
              draftContent: restoredBlocks,
              seo: restoredSeo,
              hasUnpublishedChanges: blocksDiffer(
                restoredBlocks,
                p.publishedContent
              ),
              updatedAt: now,
            }
          : p
      );

      const nextHistory =
        state.activePageId === targetPage.id
          ? pushHistory(state.history, {
              ...state.history.present,
              blocks: deepClone(restoredBlocks),
            })
          : state.history;

      return {
        ...state,
        history: nextHistory,
        project: {
          ...state.project,
          pages: nextPages,
        },
      };
    }

    case 'TOGGLE_PLUGIN': {
      const exists = state.project.enabledPluginIds.includes(action.pluginId);
      const nextIds = exists
        ? state.project.enabledPluginIds.filter((id) => id !== action.pluginId)
        : [...state.project.enabledPluginIds, action.pluginId];
      return {
        ...state,
        project: {
          ...state.project,
          enabledPluginIds: nextIds,
        },
      };
    }

    case 'UPDATE_PLUGIN_SETTINGS':
      return {
        ...state,
        project: {
          ...state.project,
          pluginSettings: {
            ...state.project.pluginSettings,
            [action.pluginId]: deepClone(action.settings),
          },
        },
      };

    case 'UNPUBLISH_PAGE': {
      const now = new Date().toISOString();
      return {
        ...state,
        project: {
          ...state.project,
          pages: state.project.pages.map((p) =>
            p.id === action.pageId
              ? { ...p, status: 'draft' as const, updatedAt: now }
              : p
          ),
        },
      };
    }

    case 'DISCARD_DRAFT': {
      const target = state.project.pages.find((p) => p.id === action.pageId);
      if (!target || !target.publishedContent) return state;
      const restored = deepClone(target.publishedContent);
      const now = new Date().toISOString();
      const nextPages = state.project.pages.map((p) =>
        p.id === action.pageId
          ? {
              ...p,
              draftContent: restored,
              hasUnpublishedChanges: false,
              updatedAt: now,
            }
          : p
      );
      return {
        ...state,
        project: {
          ...state.project,
          pages: nextPages,
        },
        history:
          state.activePageId === action.pageId
            ? createHistory<PageSnapshot>({
                blocks: deepClone(restored),
                siteTheme: deepClone(state.project.siteTheme),
                symbols: deepClone(state.project.symbols),
              })
            : state.history,
      };
    }

    case 'UPDATE_GLOBAL_SLOT': {
      const now = new Date().toISOString();
      const current =
        action.slot === 'header'
          ? state.project.globalHeader
          : state.project.globalFooter;
      const updated: GlobalLayoutSlot = {
        ...current,
        enabled: action.patch.enabled ?? current.enabled,
        props: action.patch.props
          ? deepClone(action.patch.props)
          : current.props,
        updatedAt: now,
      };
      return {
        ...state,
        project: {
          ...state.project,
          ...(action.slot === 'header'
            ? { globalHeader: updated }
            : { globalFooter: updated }),
        },
      };
    }

    case 'SAVE_COLLECTION': {
      const exists = state.project.collections.some(
        (c) => c.id === action.collection.id
      );
      const nextCollections = exists
        ? state.project.collections.map((c) =>
            c.id === action.collection.id ? action.collection : c
          )
        : [...state.project.collections, action.collection];
      return {
        ...state,
        project: {
          ...state.project,
          collections: nextCollections,
        },
      };
    }

    case 'DELETE_COLLECTION': {
      return {
        ...state,
        project: {
          ...state.project,
          collections: state.project.collections.filter(
            (c) => c.id !== action.collectionId
          ),
          collectionItems: state.project.collectionItems.filter(
            (i) => i.collectionId !== action.collectionId
          ),
        },
      };
    }

    case 'SAVE_COLLECTION_ITEM': {
      const exists = state.project.collectionItems.some(
        (i) => i.id === action.item.id
      );
      const nextItems = exists
        ? state.project.collectionItems.map((i) =>
            i.id === action.item.id ? action.item : i
          )
        : [action.item, ...state.project.collectionItems];
      return {
        ...state,
        project: {
          ...state.project,
          collectionItems: nextItems,
        },
      };
    }

    case 'DELETE_COLLECTION_ITEM':
      return {
        ...state,
        project: {
          ...state.project,
          collectionItems: state.project.collectionItems.filter(
            (i) => i.id !== action.itemId
          ),
        },
      };

    case 'ADD_MEDIA':
      return {
        ...state,
        project: {
          ...state.project,
          media: [action.asset, ...state.project.media],
        },
      };

    case 'UPDATE_MEDIA':
      return {
        ...state,
        project: {
          ...state.project,
          media: state.project.media.map((m) =>
            m.id === action.id ? { ...m, ...action.patch } : m
          ),
        },
      };

    case 'DELETE_MEDIA':
      return {
        ...state,
        project: {
          ...state.project,
          media: state.project.media.filter((m) => m.id !== action.id),
        },
      };

    case 'HYDRATE_LEADS':
      return {
        ...state,
        project: {
          ...state.project,
          leads: deepClone(action.leads),
        },
      };

    case 'ADD_LEAD': {
      const existing = state.project.leads ?? [];
      if (existing.some((l) => l.id === action.lead.id)) {
        return state;
      }
      return {
        ...state,
        project: {
          ...state.project,
          leads: [deepClone(action.lead), ...existing],
        },
      };
    }

    case 'DELETE_LEAD':
      return {
        ...state,
        project: {
          ...state.project,
          leads: (state.project.leads ?? []).filter((l) => l.id !== action.id),
        },
      };

    case 'SAVE_API_CONNECTION': {
      const existing = state.project.apiConnections ?? [];
      const idx = existing.findIndex((c) => c.id === action.connection.id);
      const next =
        idx === -1
          ? [deepClone(action.connection), ...existing]
          : existing.map((c) =>
              c.id === action.connection.id ? deepClone(action.connection) : c
            );
      return {
        ...state,
        project: {
          ...state.project,
          apiConnections: next,
        },
      };
    }

    case 'DELETE_API_CONNECTION':
      return {
        ...state,
        project: {
          ...state.project,
          apiConnections: (state.project.apiConnections ?? []).filter(
            (c) => c.id !== action.connectionId
          ),
        },
      };

    case 'SAVE_CUSTOM_PLUGIN': {
      const existing = state.project.customPlugins ?? [];
      const idx = existing.findIndex((p) => p.id === action.plugin.id);
      const next =
        idx === -1
          ? [deepClone(action.plugin), ...existing]
          : existing.map((p) =>
              p.id === action.plugin.id ? deepClone(action.plugin) : p
            );
      const enabledIds = state.project.enabledPluginIds.includes(action.plugin.id)
        ? state.project.enabledPluginIds
        : [...state.project.enabledPluginIds, action.plugin.id];
      return {
        ...state,
        project: {
          ...state.project,
          customPlugins: next,
          enabledPluginIds: enabledIds,
        },
      };
    }

    case 'DELETE_CUSTOM_PLUGIN':
      return {
        ...state,
        project: {
          ...state.project,
          customPlugins: (state.project.customPlugins ?? []).filter(
            (p) => p.id !== action.pluginId
          ),
          enabledPluginIds: state.project.enabledPluginIds.filter(
            (id) => id !== action.pluginId
          ),
        },
      };

    default: {
      const nextHistory = reduceHistory(state.history, action);
      if (nextHistory === state.history) return state;

      const removedSymbolId =
        action.type === 'DELETE_SYMBOL' ? action.symbolId : undefined;
      const nextPages = syncSymbolsAcrossAllPages(
        state.project.pages,
        state.activePageId,
        nextHistory.present.blocks,
        nextHistory.present.symbols,
        removedSymbolId
      );

      return {
        ...state,
        history: nextHistory,
        project: {
          ...state.project,
          pages: nextPages,
          symbols: nextHistory.present.symbols,
          siteTheme: nextHistory.present.siteTheme,
        },
      };
    }
  }
}

export interface BuilderContextValue {
  // Project & Multi-page CMS
  pages: CmsPage[];
  activePageId: string;
  activePage: CmsPage;
  isLoadingProject: boolean;
  isSaving: boolean;
  selectPage: (pageId: string) => void;
  createPage: (input: CreatePageInput) => CmsPage;
  duplicatePage: (pageId: string) => void;
  updatePageMeta: (pageId: string, patch: UpdatePageMetaPatch) => void;
  updatePageSeo: (pageId: string, patch: Partial<PageSeoMetadata>) => void;
  deletePage: (pageId: string) => void;
  publishActivePage: (note?: string) => CmsPage | null;
  publishPage: (pageId: string, note?: string) => CmsPage | null;
  unpublishPage: (pageId: string) => void;
  discardDraftChanges: (pageId: string) => void;

  // Releases & Rollback
  releases: PageRelease[];
  activePageReleases: PageRelease[];
  rollbackToRelease: (releaseId: string) => void;
  isReleasesModalOpen: boolean;
  setIsReleasesModalOpen: (open: boolean) => void;

  // Data Loaders
  restLoaderCache: Record<string, RestLoaderCacheEntry>;
  updateBlockLoader: (
    blockId: string,
    propKey: string,
    binding: PropLoaderBinding | null
  ) => void;
  refreshRestLoader: (config: RestApiLoaderConfig) => Promise<void>;

  // A/B Variants
  enableBlockVariants: (blockId: string) => void;
  addBlockVariant: (blockId: string, name?: string) => void;
  selectBlockVariant: (blockId: string, variantId: string) => void;
  updateBlockVariantMeta: (
    blockId: string,
    variantId: string,
    patch: { name?: string; trafficPercent?: number }
  ) => void;
  deleteBlockVariant: (blockId: string, variantId: string) => void;
  balanceBlockVariants: (blockId: string) => void;
  previewVariantMode: PreviewVariantMode;
  setPreviewVariantMode: (mode: PreviewVariantMode) => void;
  previewWeightedSeed: number;
  rerollPreviewVariants: () => void;

  // Plugins
  enabledPluginIds: string[];
  pluginSettings: Record<string, Record<string, unknown>>;
  togglePlugin: (pluginId: string) => void;
  updatePluginSettings: (
    pluginId: string,
    settings: Record<string, unknown>
  ) => void;
  isPluginsModalOpen: boolean;
  setIsPluginsModalOpen: (open: boolean) => void;
  customPlugins: CustomPluginDefinition[];
  saveCustomPlugin: (plugin: CustomPluginDefinition) => void;
  deleteCustomPlugin: (pluginId: string) => void;
  pluginTestNonceMap: Record<string, number>;
  triggerPluginTest: (pluginId: string) => void;

  // External API Connections
  apiConnections: ApiConnection[];
  saveApiConnection: (connection: ApiConnection) => void;
  deleteApiConnection: (connectionId: string) => void;
  isApiConnectionsModalOpen: boolean;
  setIsApiConnectionsModalOpen: (open: boolean) => void;

  // AI Copilot
  isAiCopilotOpen: boolean;
  setIsAiCopilotOpen: (open: boolean) => void;
  applyGeneratedBlocks: (
    newBlocks: BuilderBlock[],
    mode: 'append' | 'replace'
  ) => void;

  // Global Header & Footer
  globalHeader: GlobalLayoutSlot;
  globalFooter: GlobalLayoutSlot;
  activeGlobalSlot: GlobalSlotKey | null;
  setActiveGlobalSlot: (slot: GlobalSlotKey | null) => void;
  updateGlobalSlot: (
    slot: GlobalSlotKey,
    patch: { enabled?: boolean; props?: Record<string, unknown> }
  ) => void;

  // Collections & Items
  collections: CmsCollection[];
  collectionItems: CmsCollectionItem[];
  previewItemId: string | null;
  setPreviewItemId: (itemId: string | null) => void;
  saveCollection: (collection: CmsCollection) => void;
  deleteCollection: (collectionId: string) => void;
  saveCollectionItem: (item: CmsCollectionItem) => void;
  deleteCollectionItem: (itemId: string) => void;
  createTemplatePageForCollection: (collectionId: string) => CmsPage | null;
  insertCollectionListOnActivePage: (collectionId: string) => void;

  // Media Library
  media: MediaAsset[];
  isMediaModalOpen: boolean;
  hasMediaPickerCallback: boolean;
  openMediaPicker: (onSelect: (asset: MediaAsset) => void) => void;
  openMediaManager: () => void;
  closeMediaModal: () => void;
  selectMediaAsset: (asset: MediaAsset) => void;
  uploadMediaFile: (file: File) => Promise<MediaAsset>;
  addMediaByUrl: (input: { name: string; url: string; alt?: string }) => MediaAsset;
  updateMediaAsset: (id: string, patch: { name?: string; alt?: string }) => void;
  deleteMediaAsset: (id: string) => void;

  // Active Page Blocks, Theme, Symbols & History
  blocks: BuilderBlock[];
  siteTheme: SiteThemeTokens;
  symbols: ReusableSymbol[];
  activeBlockId: string | null;
  selectedBlock: BuilderBlock | null;
  studioTheme: StudioTheme;
  studioMode: StudioMode;
  setStudioMode: (mode: StudioMode) => void;
  isQuickInsertOpen: boolean;
  setIsQuickInsertOpen: React.Dispatch<React.SetStateAction<boolean>>;
  viewMode: ViewportMode;
  customViewportWidth: number;
  zoom: ZoomMode;
  isPreviewMode: boolean;
  previewSource: PreviewSource;
  setPreviewSource: (source: PreviewSource) => void;
  flushSaveNow: () => void;
  navigatePreviewToSlug: (href: string, itemId?: string) => void;
  isLeftPanelOpen: boolean;
  leftPanelTab: LeftPanelTab;
  inspectorTab: InspectorTab;
  focusedFieldRequest: FocusedFieldRequest | null;
  isSelectorOpen: boolean;
  isJsonModalOpen: boolean;
  isPagesModalOpen: boolean;
  setIsPagesModalOpen: (open: boolean) => void;
  isCollectionsModalOpen: boolean;
  setIsCollectionsModalOpen: (open: boolean) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isAuditModalOpen: boolean;
  setIsAuditModalOpen: (open: boolean) => void;
  isBackupModalOpen: boolean;
  setIsBackupModalOpen: (open: boolean) => void;
  isGoogleFontsModalOpen: boolean;
  setIsGoogleFontsModalOpen: (open: boolean) => void;
  copiedWrapperStyle: BlockWrapperStyle | null;
  copyBlockStyle: (blockId: string) => void;
  pasteBlockStyle: (blockId: string) => void;
  animationReplayMap: Record<string, number>;
  triggerSectionAnimationPreview: (blockId: string) => void;
  studioToast: string | null;
  showStudioToast: (msg: string) => void;
  exportProjectBackup: () => void;
  importProjectBackup: (project: CmsProjectData) => Promise<void>;
  leads: CmsLead[];
  isLeadsModalOpen: boolean;
  setIsLeadsModalOpen: (open: boolean) => void;
  addLead: (input: {
    formName: string;
    sourcePageSlug: string;
    sourcePageTitle: string;
    fields: Record<string, string>;
    webhookStatus?: 'sent' | 'failed' | 'skipped';
  }) => Promise<CmsLead>;
  deleteLead: (leadId: string) => Promise<void>;
  refreshLeadsFromRepository: () => Promise<void>;
  canUndo: boolean;
  canRedo: boolean;
  setActiveBlockId: (id: string | null) => void;
  activeLayoutNodeId: string | null;
  setActiveLayoutNode: (blockId: string, nodeId: string | null) => void;
  canvasSimulateState: CanvasSimulateState;
  setCanvasSimulateState: (state: CanvasSimulateState) => void;
  isInlineCanvasEditing: boolean;
  setIsInlineCanvasEditing: (editing: boolean) => void;
  deleteLayoutNode: (blockId: string, nodeId: string) => void;
  duplicateLayoutNode: (blockId: string, nodeId: string) => void;
  moveLayoutNode: (blockId: string, nodeId: string, direction: 'up' | 'down') => void;
  wrapLayoutNodeInFrame: (blockId: string, nodeId: string) => void;
  inlineEditNodeRequest: { blockId: string; nodeId: string; nonce: number } | null;
  requestInlineEditNode: (blockId: string, nodeId: string) => void;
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
  addBlock: (type: BuilderBlockType, index?: number) => void;
  insertFreePreset: (presetId: FreeCanvasPresetId, index?: number) => void;
  insertFreeAtomicElement: (elementType: FreeAtomicPresetType, index?: number) => void;
  wrapBlockWithFreePayload: (
    blockId: string,
    position: 'above' | 'below',
    payload:
      | { kind: 'atomic'; atomicType: FreeAtomicPresetType }
      | { kind: 'preset'; presetId: FreeCanvasPresetId }
  ) => void;
  draggingPaletteItem: DraggingPaletteItem | null;
  setDraggingPaletteItem: (item: DraggingPaletteItem | null) => void;
  resetDemoProject: () => Promise<void>;
  updateBlockProps: (
    id: string,
    props: Record<string, unknown>,
    coalesceKey?: string,
    options?: { replacePresent?: boolean }
  ) => void;
  updateBlockMeta: (
    id: string,
    patch: BuilderBlockMetaPatch,
    coalesceKey?: string,
    options?: { replacePresent?: boolean }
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
  repository?: CmsRepository;
  onThemeChange?: (theme: SiteThemeTokens) => void;
  onPublishPage?: (page: CmsPage) => void;
  children: React.ReactNode;
}

export const BuilderProvider = ({
  initialBlocks,
  initialTheme,
  defaultStudioTheme = 'dark',
  repository: customRepository,
  onThemeChange,
  onPublishPage,
  children,
}: BuilderProviderProps) => {
  const hasExplicitInitialBlocks = initialBlocks !== undefined;

  const repository = useMemo<CmsRepository>(() => {
    if (customRepository) return customRepository;
    if (hasExplicitInitialBlocks) {
      return new MemoryCmsRepository({
        initialHomeBlocks: fromInitialBlocks(initialBlocks),
        initialTheme,
      });
    }
    return new LocalCmsRepository('default', { initialTheme });
  }, [customRepository, hasExplicitInitialBlocks, initialBlocks, initialTheme]);

  const initialSeed = useMemo(
    () =>
      createSeedCmsProject({
        initialHomeBlocks: hasExplicitInitialBlocks
          ? fromInitialBlocks(initialBlocks)
          : undefined,
        initialTheme,
      }),
    [hasExplicitInitialBlocks, initialBlocks, initialTheme]
  );

  const [state, dispatch] = useReducer(cmsReducer, initialSeed, (seed) => {
    const home = seed.pages.find((p) => p.isHome) ?? seed.pages[0];
    return {
      project: seed,
      activePageId: home.id,
      history: createHistory<PageSnapshot>({
        blocks: deepClone(home.draftContent),
        siteTheme: deepClone(seed.siteTheme),
        symbols: deepClone(seed.symbols),
      }),
      hydrated: Boolean(hasExplicitInitialBlocks && !customRepository),
    };
  });

  const [isLoadingProject, setIsLoadingProject] = useState(
    !hasExplicitInitialBlocks || Boolean(customRepository)
  );
  const [isSaving, setIsSaving] = useState(false);

  const initialTarget = useMemo(() => {
    const home =
      initialSeed.pages.find((p) => p.isHome) ?? initialSeed.pages[0];
    return pickInitialShowcaseTarget(home.draftContent);
  }, [initialSeed]);

  const [activeBlockId, setActiveBlockIdState] = useState<string | null>(
    () => initialTarget?.blockId ?? null
  );
  const [activeLayoutNodeId, setActiveLayoutNodeIdState] = useState<string | null>(
    () => initialTarget?.nodeId ?? null
  );
  const hasAutoSelectedInitialRef = useRef(false);
  const userTouchedSelectionRef = useRef(false);
  const [canvasSimulateState, setCanvasSimulateStateState] =
    useState<CanvasSimulateState>('none');
  const [isInlineCanvasEditing, setIsInlineCanvasEditing] = useState(false);
  const [inlineEditNodeRequest, setInlineEditNodeRequest] = useState<{
    blockId: string;
    nodeId: string;
    nonce: number;
  } | null>(null);
  const [draggingPaletteItem, setDraggingPaletteItem] =
    useState<DraggingPaletteItem | null>(null);
  const [activeGlobalSlot, setActiveGlobalSlotState] =
    useState<GlobalSlotKey | null>(null);
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [previewSource, setPreviewSource] = useState<PreviewSource>('draft');

  const [studioTheme, setStudioThemeState] = useState<StudioTheme>(() =>
    readStoredStudioTheme(defaultStudioTheme)
  );
  const [studioMode, setStudioMode] = useState<StudioMode>('design');
  const [isQuickInsertOpen, setIsQuickInsertOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewportMode>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 768 ? 'mobile' : 'desktop'
  );
  const [customViewportWidth, setCustomViewportWidthState] = useState<number>(1024);
  const [zoom, setZoom] = useState<ZoomMode>('fit');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 768 : true
  );
  const [leftPanelTab, setLeftPanelTab] = useState<LeftPanelTab>('layers');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('style');
  const [focusedFieldRequest, setFocusedFieldRequest] =
    useState<FocusedFieldRequest | null>(null);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isPagesModalOpen, setIsPagesModalOpen] = useState(false);
  const [isCollectionsModalOpen, setIsCollectionsModalOpen] = useState(false);
  const [isReleasesModalOpen, setIsReleasesModalOpen] = useState(false);
  const [isPluginsModalOpen, setIsPluginsModalOpen] = useState(false);
  const [isAiCopilotOpen, setIsAiCopilotOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isLeadsModalOpen, setIsLeadsModalOpen] = useState(false);
  const [isGoogleFontsModalOpen, setIsGoogleFontsModalOpen] = useState(false);
  const [isApiConnectionsModalOpen, setIsApiConnectionsModalOpen] =
    useState(false);
  const [pluginTestNonceMap, setPluginTestNonceMap] = useState<
    Record<string, number>
  >({});
  const registeredCustomPluginIdsRef = useRef<string[]>([]);
  const [copiedWrapperStyle, setCopiedWrapperStyle] =
    useState<BlockWrapperStyle | null>(null);
  const [animationReplayMap, setAnimationReplayMap] = useState<
    Record<string, number>
  >({});
  const [studioToast, setStudioToast] = useState<string | null>(null);
  const studioToastTimerRef = useRef<number | null>(null);

  const showStudioToast = (msg: string) => {
    setStudioToast(msg);
    if (studioToastTimerRef.current !== null) {
      window.clearTimeout(studioToastTimerRef.current);
    }
    studioToastTimerRef.current = window.setTimeout(() => {
      studioToastTimerRef.current = null;
      setStudioToast(null);
    }, 2400);
  };
  const [previewVariantMode, setPreviewVariantMode] =
    useState<PreviewVariantMode>('active');
  const [previewWeightedSeed, setPreviewWeightedSeed] = useState<number>(() =>
    Math.random()
  );
  const [restLoaderCache, setRestLoaderCache] = useState<
    Record<string, RestLoaderCacheEntry>
  >({});

  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const mediaPickerCallbackRef = useRef<((asset: MediaAsset) => void) | null>(
    null
  );
  const [hasMediaPickerCallback, setHasMediaPickerCallback] = useState(false);

  // Load initial project from CmsRepository
  useEffect(() => {
    let cancelled = false;
    setIsLoadingProject(true);
    repository
      .loadProject()
      .then((loaded) => {
        if (cancelled) return;
        dispatch({ type: 'HYDRATE_PROJECT', project: loaded });
      })
      .finally(() => {
        if (!cancelled) setIsLoadingProject(false);
      });
    return () => {
      cancelled = true;
    };
  }, [repository]);

  const refreshLeadsFromRepository = async () => {
    try {
      const freshLeads = await repository.listLeads();
      dispatch({ type: 'HYDRATE_LEADS', leads: freshLeads });
    } catch {
      // Ignore transient storage errors
    }
  };

  // Bidirectional sync for Leads submitted in Standalone Preview tabs
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      channel = new window.BroadcastChannel(CMS_PREVIEW_SYNC_CHANNEL);
      channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
        if (event.data?.type === 'leads-updated') {
          void refreshLeadsFromRepository();
        }
      };
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === CMS_LEADS_SYNC_STORAGE_KEY) {
        void refreshLeadsFromRepository();
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      channel?.close();
      window.removeEventListener('storage', onStorage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repository]);

  // Debounced automatic persistence to CmsRepository
  const skipFirstSaveRef = useRef(true);
  const saveTimerRef = useRef<number | null>(null);
  const latestProjectRef = useRef(state.project);
  latestProjectRef.current = state.project;

  useEffect(() => {
    if (!state.hydrated) return;
    if (skipFirstSaveRef.current) {
      skipFirstSaveRef.current = false;
      return;
    }
    setIsSaving(true);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      repository
        .saveProject(state.project)
        .finally(() => setIsSaving(false));
    }, 280);
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [state.project, state.hydrated, repository]);

  const flushSaveNow = () => {
    if (!state.hydrated) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setIsSaving(true);
    void repository
      .saveProject(latestProjectRef.current)
      .finally(() => setIsSaving(false));
  };

  const activePage =
    state.project.pages.find((p) => p.id === state.activePageId) ??
    state.project.pages[0];

  const blocks = state.history.present.blocks;
  const siteTheme = state.history.present.siteTheme;
  const symbols = state.history.present.symbols;
  const selectedBlock = blocks.find((b) => b.id === activeBlockId) || null;

  // Keep previewItemId aligned when switching to a collection-template page
  useEffect(() => {
    if (activePage.kind !== 'collection-template' || !activePage.boundCollectionId) {
      return;
    }
    const items = state.project.collectionItems.filter(
      (i) => i.collectionId === activePage.boundCollectionId
    );
    if (items.length > 0 && !items.some((i) => i.id === previewItemId)) {
      setPreviewItemId(items[0].id);
    }
  }, [
    activePage.id,
    activePage.kind,
    activePage.boundCollectionId,
    state.project.collectionItems,
    previewItemId,
  ]);

  useEffect(() => {
    registeredCustomPluginIdsRef.current = syncCustomPluginsRegistry(
      state.project.customPlugins ?? [],
      registeredCustomPluginIdsRef.current
    );
  }, [state.project.customPlugins]);

  useEffect(() => {
    onThemeChange?.(siteTheme);
  }, [siteTheme, onThemeChange]);

  const refreshRestLoader = async (config: RestApiLoaderConfig) => {
    const apiConnections = state.project.apiConnections ?? [];
    const key = buildRestLoaderCacheKey(config, apiConnections);
    setRestLoaderCache((prev) => ({
      ...prev,
      [key]: { status: 'loading', fetchedAt: Date.now() },
    }));
    const res = await fetchRestApiLoader(config, apiConnections);
    setRestLoaderCache((prev) => ({
      ...prev,
      [key]: res.ok
        ? { status: 'success', data: res.data, fetchedAt: Date.now() }
        : { status: 'error', error: res.error, fetchedAt: Date.now() },
    }));
  };

  // Auto-fetch REST Loaders bound on the active page respecting cacheTtlSeconds
  useEffect(() => {
    const apiConnections = state.project.apiConnections ?? [];
    const restConfigs: RestApiLoaderConfig[] = [];
    for (const block of blocks) {
      if (!block.loaders) continue;
      for (const binding of Object.values(block.loaders)) {
        if (binding.sourceType === 'rest-api') {
          restConfigs.push(binding);
        }
      }
    }
    for (const cfg of restConfigs) {
      const key = buildRestLoaderCacheKey(cfg, apiConnections);
      const existing = restLoaderCache[key];
      const ttlMs = (cfg.cacheTtlSeconds ?? 60) * 1000;
      const isStale = !existing || Date.now() - existing.fetchedAt > ttlMs;
      if (isStale && existing?.status !== 'loading') {
        void refreshRestLoader(cfg);
      }
    }
  }, [blocks, restLoaderCache, state.project.apiConnections]);

  const setActiveBlockId = (id: string | null) => {
    userTouchedSelectionRef.current = true;
    setActiveBlockIdState(id);
    setActiveLayoutNodeIdState(null);
    setCanvasSimulateStateState('none');
    if (id) setActiveGlobalSlotState(null);
  };

  const setActiveLayoutNode = (blockId: string, nodeId: string | null) => {
    userTouchedSelectionRef.current = true;
    setActiveBlockIdState(blockId);
    setActiveLayoutNodeIdState(nodeId);
    setCanvasSimulateStateState('none');
    setActiveGlobalSlotState(null);
    if (nodeId !== null) {
      setInspectorTab('style');
    }
  };

  const setCanvasSimulateState = (state: CanvasSimulateState) => {
    if (isPreviewMode) return;
    setCanvasSimulateStateState(state);
  };

  const setActiveGlobalSlot = (slot: GlobalSlotKey | null) => {
    userTouchedSelectionRef.current = true;
    setActiveGlobalSlotState(slot);
    if (slot) {
      setActiveBlockIdState(null);
      setActiveLayoutNodeIdState(null);
      setCanvasSimulateStateState('none');
    }
  };

  useEffect(() => {
    if (!state.hydrated || hasAutoSelectedInitialRef.current) return;
    hasAutoSelectedInitialRef.current = true;
    if (userTouchedSelectionRef.current) return;
    const target = pickInitialShowcaseTarget(state.history.present.blocks);
    if (target) {
      setActiveBlockIdState(target.blockId);
      setActiveLayoutNodeIdState(target.nodeId);
      setActiveGlobalSlotState(null);
      setInspectorTab('style');
    } else {
      setActiveBlockIdState(null);
      setActiveLayoutNodeIdState(null);
    }
  }, [state.hydrated, state.history.present.blocks]);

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

  const requestInlineEditNode = (blockId: string, nodeId: string) => {
    setActiveLayoutNode(blockId, nodeId);
    setInlineEditNodeRequest({
      blockId,
      nodeId,
      nonce: Date.now() + Math.random(),
    });
  };

  const commitLayoutTreeUpdate = (
    blockId: string,
    transform: (
      root: CanvasFrameNode
    ) => { nextRoot: CanvasFrameNode; nextNodeId?: string | null; unchanged?: boolean }
  ) => {
    const targetBlock = blocks.find((b) => b.id === blockId);
    if (!targetBlock || targetBlock.type !== 'LayoutContainer') return;
    const layoutCfg = normalizeLayoutContainerProps(targetBlock.props);
    const canvasRoot =
      layoutCfg.canvasRoot ?? buildCanvasRootFromColumns(layoutCfg);
    const outcome = transform(canvasRoot);
    if (outcome.unchanged) return;
    const nextCfg = commitLayoutCanvasRoot(layoutCfg, outcome.nextRoot);
    dispatch({
      type: 'UPDATE_BLOCK_PROPS',
      id: blockId,
      props: { ...targetBlock.props, ...nextCfg },
    });
    if (outcome.nextNodeId !== undefined) {
      setActiveLayoutNode(blockId, outcome.nextNodeId);
    }
  };

  const deleteLayoutNode = (blockId: string, nodeId: string) => {
    commitLayoutTreeUpdate(blockId, (root) => {
      if (isRootCanvasNode(root, nodeId)) {
        return { nextRoot: root, unchanged: true };
      }
      const nextNodeId = resolveNextSelectionAfterNodeDelete(root, nodeId);
      const nextRoot = removeCanvasNodeFromTree(root, nodeId);
      return { nextRoot, nextNodeId };
    });
  };

  const duplicateLayoutNode = (blockId: string, nodeId: string) => {
    commitLayoutTreeUpdate(blockId, (root) => {
      if (isRootCanvasNode(root, nodeId)) {
        return { nextRoot: root, unchanged: true };
      }
      const { root: nextRoot, newNodeId } = duplicateCanvasNodeInTree(root, nodeId);
      return {
        nextRoot,
        ...(newNodeId ? { nextNodeId: newNodeId } : {}),
      };
    });
  };

  const moveLayoutNode = (
    blockId: string,
    nodeId: string,
    direction: 'up' | 'down'
  ) => {
    commitLayoutTreeUpdate(blockId, (root) => {
      if (isRootCanvasNode(root, nodeId)) {
        return { nextRoot: root, unchanged: true };
      }
      return { nextRoot: moveCanvasNodeInTree(root, nodeId, direction) };
    });
  };

  const wrapLayoutNodeInFrame = (blockId: string, nodeId: string) => {
    commitLayoutTreeUpdate(blockId, (root) => {
      if (isRootCanvasNode(root, nodeId)) {
        return { nextRoot: root, unchanged: true };
      }
      const { root: nextRoot, wrapperFrameId } = wrapCanvasNodeInFrame(root, nodeId);
      return {
        nextRoot,
        ...(wrapperFrameId ? { nextNodeId: wrapperFrameId } : {}),
      };
    });
  };

  // Global keyboard shortcuts (Ctrl+K Command Palette / Undo / Redo / Delete / Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (isMod && key === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditableTarget =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable) ||
        target?.getAttribute?.('contenteditable') === 'true';

      const hasOpenModal =
        isCommandPaletteOpen ||
        isAuditModalOpen ||
        isBackupModalOpen ||
        isLeadsModalOpen ||
        isMediaModalOpen ||
        isPagesModalOpen ||
        isCollectionsModalOpen ||
        isReleasesModalOpen ||
        isPluginsModalOpen ||
        isAiCopilotOpen ||
        isJsonModalOpen ||
        isSelectorOpen ||
        isGoogleFontsModalOpen ||
        isApiConnectionsModalOpen;

      if (e.key === 'Escape') {
        if (isCommandPaletteOpen) {
          setIsCommandPaletteOpen(false);
          return;
        }
        if (isMediaModalOpen) {
          mediaPickerCallbackRef.current = null;
          setHasMediaPickerCallback(false);
          setIsMediaModalOpen(false);
          return;
        }
        if (isAuditModalOpen) {
          setIsAuditModalOpen(false);
          return;
        }
        if (isBackupModalOpen) {
          setIsBackupModalOpen(false);
          return;
        }
        if (isLeadsModalOpen) {
          setIsLeadsModalOpen(false);
          return;
        }
        if (isPagesModalOpen) {
          setIsPagesModalOpen(false);
          return;
        }
        if (isCollectionsModalOpen) {
          setIsCollectionsModalOpen(false);
          return;
        }
        if (isReleasesModalOpen) {
          setIsReleasesModalOpen(false);
          return;
        }
        if (isPluginsModalOpen) {
          setIsPluginsModalOpen(false);
          return;
        }
        if (isAiCopilotOpen) {
          setIsAiCopilotOpen(false);
          return;
        }
        if (isJsonModalOpen) {
          setIsJsonModalOpen(false);
          return;
        }
        if (isSelectorOpen) {
          setIsSelectorOpen(false);
          return;
        }
        if (isGoogleFontsModalOpen) {
          setIsGoogleFontsModalOpen(false);
          return;
        }
        if (isApiConnectionsModalOpen) {
          setIsApiConnectionsModalOpen(false);
          return;
        }
        if (isQuickInsertOpen) {
          setIsQuickInsertOpen(false);
          return;
        }
        if (isPreviewMode) {
          setIsPreviewMode(false);
          return;
        }
        if (!isEditableTarget && !isInlineCanvasEditing) {
          if (
            activeBlockId &&
            activeLayoutNodeId &&
            selectedBlock?.type === 'LayoutContainer'
          ) {
            const cfg = normalizeLayoutContainerProps(selectedBlock.props);
            const root = cfg.canvasRoot ?? buildCanvasRootFromColumns(cfg);
            const parent = findCanvasParentFrame(root, activeLayoutNodeId);
            if (parent && !isRootCanvasNode(root, parent.id)) {
              setActiveLayoutNode(activeBlockId, parent.id);
            } else {
              setActiveLayoutNode(activeBlockId, null);
            }
            return;
          }
          if (activeBlockId || activeGlobalSlot) {
            setActiveBlockId(null);
            setActiveGlobalSlot(null);
            return;
          }
        }
      }

      if (isEditableTarget) return;

      if (!isMod && (e.key === 'Delete' || e.key === 'Backspace')) {
        const canvasRoot =
          selectedBlock?.type === 'LayoutContainer'
            ? normalizeLayoutContainerProps(selectedBlock.props).canvasRoot ??
              buildCanvasRootFromColumns(
                normalizeLayoutContainerProps(selectedBlock.props)
              )
            : null;
        const resolution = resolveDeleteShortcutAction({
          isPreviewMode,
          isInlineEditing: isInlineCanvasEditing,
          isEditableTarget,
          hasOpenModal,
          activeBlockId,
          activeBlockType: selectedBlock ? String(selectedBlock.type) : null,
          activeLayoutNodeId,
          canvasRoot,
        });
        if (resolution.action === 'delete-node') {
          e.preventDefault();
          deleteLayoutNode(resolution.blockId, resolution.nodeId);
          return;
        }
        if (resolution.action === 'delete-block') {
          e.preventDefault();
          dispatch({ type: 'DELETE_BLOCK', id: resolution.blockId });
          if (activeBlockId === resolution.blockId) {
            setActiveBlockIdState(null);
            setActiveLayoutNodeIdState(null);
            setCanvasSimulateStateState('none');
          }
          return;
        }
      }

      if (!isMod) return;

      if (key === 'd' && !isPreviewMode && !isInlineCanvasEditing && !hasOpenModal) {
        if (
          activeBlockId &&
          activeLayoutNodeId &&
          selectedBlock?.type === 'LayoutContainer'
        ) {
          const cfg = normalizeLayoutContainerProps(selectedBlock.props);
          const root = cfg.canvasRoot ?? buildCanvasRootFromColumns(cfg);
          if (!isRootCanvasNode(root, activeLayoutNodeId)) {
            e.preventDefault();
            duplicateLayoutNode(activeBlockId, activeLayoutNodeId);
            return;
          }
        }
        if (activeBlockId) {
          e.preventDefault();
          const newId = generateBuilderId('blk');
          dispatch({ type: 'DUPLICATE_BLOCK', id: activeBlockId, newId });
          setActiveBlockId(newId);
          return;
        }
      }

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
  }, [
    isCommandPaletteOpen,
    isAuditModalOpen,
    isBackupModalOpen,
    isLeadsModalOpen,
    isMediaModalOpen,
    isPagesModalOpen,
    isCollectionsModalOpen,
    isReleasesModalOpen,
    isPluginsModalOpen,
    isAiCopilotOpen,
    isJsonModalOpen,
    isSelectorOpen,
    isGoogleFontsModalOpen,
    isApiConnectionsModalOpen,
    isQuickInsertOpen,
    isPreviewMode,
    isInlineCanvasEditing,
    activeBlockId,
    activeLayoutNodeId,
    activeGlobalSlot,
    selectedBlock,
    blocks,
  ]);

  const selectPage = (pageId: string) => {
    setActiveBlockIdState(null);
    setActiveLayoutNodeIdState(null);
    setCanvasSimulateStateState('none');
    setActiveGlobalSlotState(null);
    dispatch({ type: 'SELECT_PAGE', pageId });
  };

  const createPage = (input: CreatePageInput): CmsPage => {
    const now = new Date().toISOString();
    const kind = input.kind ?? 'static';
    const rawSlug =
      input.slug?.trim() ||
      (kind === 'collection-template'
        ? `/${slugify(input.title) || 'item'}/[slug]`
        : `/${slugify(input.title) || 'nova-pagina'}`);
    let slug = normalizePageSlug(rawSlug, false);
    if (state.project.pages.some((p) => p.slug === slug)) {
      slug = `${slug}-${Math.random().toString(36).slice(2, 5)}`;
    }

    const initialPageBlocks: BuilderBlock[] = input.initialBlocks
      ? deepClone(input.initialBlocks)
      : kind === 'collection-template'
      ? [
          {
            id: generateBuilderId('blk'),
            type: 'CollectionItemDetail',
            props: getDefaultPropsForBlock('CollectionItemDetail'),
          },
        ]
      : [];

    const newPage: CmsPage = {
      id: generateBuilderId('page'),
      title: input.title.trim() || 'Nova Página',
      slug,
      isHome: false,
      status: 'draft',
      kind,
      boundCollectionId: input.boundCollectionId,
      draftContent: initialPageBlocks,
      publishedContent: null,
      publishedAt: null,
      hasUnpublishedChanges: true,
      layout: {
        showGlobalHeader: true,
        showGlobalFooter: true,
      },
      seo: {
        metaTitle: input.title.trim() || 'Nova Página',
        metaDescription: '',
        ogImage: '',
        canonicalUrl: '',
        noIndex: false,
      },
      createdAt: now,
      updatedAt: now,
    };

    setActiveBlockIdState(null);
    setActiveGlobalSlotState(null);
    dispatch({ type: 'CREATE_PAGE', page: newPage });
    return newPage;
  };

  const publishPage = (pageId: string, note?: string): CmsPage | null => {
    const target = state.project.pages.find((p) => p.id === pageId);
    if (!target) return null;
    const now = new Date().toISOString();
    const publishedPage: CmsPage = {
      ...deepClone(target),
      publishedContent: deepClone(target.draftContent),
      status: 'published',
      publishedAt: now,
      hasUnpublishedChanges: false,
      updatedAt: now,
    };
    dispatch({ type: 'PUBLISH_PAGE', pageId, note });
    onPublishPage?.(publishedPage);
    return publishedPage;
  };

  const createTemplatePageForCollection = (
    collectionId: string
  ): CmsPage | null => {
    const existing = state.project.pages.find(
      (p) =>
        p.kind === 'collection-template' &&
        p.boundCollectionId === collectionId
    );
    if (existing) {
      selectPage(existing.id);
      return existing;
    }

    const col = state.project.collections.find((c) => c.id === collectionId);
    if (!col) return null;

    const listPage = state.project.pages.find((p) =>
      p.draftContent.some(
        (b) =>
          b.type === 'CollectionList' && b.props.collectionId === collectionId
      )
    );

    const detailProps = {
      ...getDefaultPropsForBlock('CollectionItemDetail'),
      backButtonHref: listPage?.slug ?? '/',
      backButtonLabel: listPage ? `Voltar para ${listPage.title}` : 'Voltar',
    };

    return createPage({
      title: `${col.name} (Template)`,
      slug: `/${col.slug}/[slug]`,
      kind: 'collection-template',
      boundCollectionId: col.id,
      initialBlocks: [
        {
          id: generateBuilderId('blk'),
          type: 'CollectionItemDetail',
          props: detailProps,
        },
      ],
    });
  };

  const insertCollectionListOnActivePage = (collectionId: string) => {
    const col = state.project.collections.find((c) => c.id === collectionId);
    const newId = generateBuilderId('blk');
    dispatch({
      type: 'ADD_BLOCK',
      blockType: 'CollectionList',
      newId,
      overrideProps: {
        ...getDefaultPropsForBlock('CollectionList'),
        title: col ? col.name : 'Itens da Coleção',
        subtitle: col?.description ?? 'Conteúdo dinâmico conectado ao CMS',
        collectionId,
      },
    });
    setActiveBlockId(newId);
  };

  const navigatePreviewToSlug = (href: string, itemId?: string) => {
    if (!href) return;
    if (href.startsWith('http://') || href.startsWith('https://')) {
      window.open(href, '_blank', 'noopener,noreferrer');
      return;
    }

    const [pathPart, hashPart] = href.split('#');
    const normalizedPath = pathPart ? normalizePageSlug(pathPart, false) : '';

    if (normalizedPath) {
      const exactPage = state.project.pages.find(
        (p) => p.slug === normalizedPath
      );
      if (exactPage) {
        selectPage(exactPage.id);
        if (itemId) setPreviewItemId(itemId);
        if (
          previewSource === 'published' &&
          exactPage.publishedContent === null
        ) {
          setPreviewSource('draft');
        }
        return;
      }

      // Check dynamic template route match (e.g. /blog/meu-post -> /blog/[slug])
      const segments = normalizedPath.split('/').filter(Boolean);
      if (segments.length >= 2) {
        const itemSlug = segments[segments.length - 1];
        const prefix = `/${segments.slice(0, -1).join('/')}/[slug]`;
        const templatePage = state.project.pages.find(
          (p) => p.kind === 'collection-template' && p.slug === prefix
        );
        if (templatePage) {
          selectPage(templatePage.id);
          const matchingItem =
            (itemId &&
              state.project.collectionItems.find((i) => i.id === itemId)) ||
            state.project.collectionItems.find(
              (i) =>
                i.collectionId === templatePage.boundCollectionId &&
                i.slug === itemSlug
            );
          if (matchingItem) setPreviewItemId(matchingItem.id);
          return;
        }
      }
    }

    if (hashPart) {
      const targetEl = document.getElementById(hashPart);
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const clearDragItem = () => setDraggingPaletteItem(null);
    window.addEventListener('dragend', clearDragItem);
    window.addEventListener('drop', clearDragItem);
    return () => {
      window.removeEventListener('dragend', clearDragItem);
      window.removeEventListener('drop', clearDragItem);
    };
  }, []);

  const value: BuilderContextValue = {
    pages: state.project.pages,
    activePageId: activePage.id,
    activePage,
    isLoadingProject,
    isSaving,
    selectPage,
    createPage,
    duplicatePage: (pageId) => {
      const newPageId = generateBuilderId('page');
      dispatch({ type: 'DUPLICATE_PAGE', sourcePageId: pageId, newPageId });
    },
    updatePageMeta: (pageId, patch) => {
      dispatch({ type: 'UPDATE_PAGE_META', pageId, patch });
    },
    updatePageSeo: (pageId, patch) => {
      dispatch({ type: 'UPDATE_PAGE_SEO', pageId, patch });
    },
    deletePage: (pageId) => {
      dispatch({ type: 'DELETE_PAGE', pageId });
    },
    publishActivePage: (note?: string) => publishPage(activePage.id, note),
    publishPage,
    unpublishPage: (pageId) => {
      dispatch({ type: 'UNPUBLISH_PAGE', pageId });
    },
    discardDraftChanges: (pageId) => {
      dispatch({ type: 'DISCARD_DRAFT', pageId });
    },

    releases: state.project.releases,
    activePageReleases: state.project.releases.filter(
      (r) => r.pageId === activePage.id
    ),
    rollbackToRelease: (releaseId) => {
      dispatch({ type: 'ROLLBACK_RELEASE', releaseId });
    },
    isReleasesModalOpen,
    setIsReleasesModalOpen,

    restLoaderCache,
    updateBlockLoader: (blockId, propKey, binding) => {
      dispatch({ type: 'UPDATE_BLOCK_LOADER', blockId, propKey, binding });
    },
    refreshRestLoader,

    enableBlockVariants: (blockId) => {
      dispatch({ type: 'ENABLE_BLOCK_VARIANTS', blockId });
    },
    addBlockVariant: (blockId, name) => {
      dispatch({ type: 'ADD_BLOCK_VARIANT', blockId, name });
    },
    selectBlockVariant: (blockId, variantId) => {
      dispatch({ type: 'SELECT_BLOCK_VARIANT', blockId, variantId });
    },
    updateBlockVariantMeta: (blockId, variantId, patch) => {
      dispatch({ type: 'UPDATE_BLOCK_VARIANT_META', blockId, variantId, patch });
    },
    deleteBlockVariant: (blockId, variantId) => {
      dispatch({ type: 'DELETE_BLOCK_VARIANT', blockId, variantId });
    },
    balanceBlockVariants: (blockId) => {
      dispatch({ type: 'BALANCE_BLOCK_VARIANTS', blockId });
    },
    previewVariantMode,
    setPreviewVariantMode,
    previewWeightedSeed,
    rerollPreviewVariants: () => setPreviewWeightedSeed(Math.random()),

    enabledPluginIds: state.project.enabledPluginIds,
    pluginSettings: state.project.pluginSettings,
    togglePlugin: (pluginId) => {
      dispatch({ type: 'TOGGLE_PLUGIN', pluginId });
    },
    updatePluginSettings: (pluginId, settings) => {
      dispatch({ type: 'UPDATE_PLUGIN_SETTINGS', pluginId, settings });
    },
    isPluginsModalOpen,
    setIsPluginsModalOpen,
    customPlugins: state.project.customPlugins ?? [],
    saveCustomPlugin: (plugin) => {
      dispatch({ type: 'SAVE_CUSTOM_PLUGIN', plugin });
      showStudioToast(`Plugin "${plugin.name}" salvo!`);
    },
    deleteCustomPlugin: (pluginId) => {
      dispatch({ type: 'DELETE_CUSTOM_PLUGIN', pluginId });
      showStudioToast('Plugin customizado excluído.');
    },
    pluginTestNonceMap,
    triggerPluginTest: (pluginId) => {
      setPluginTestNonceMap((prev) => ({
        ...prev,
        [pluginId]: (prev[pluginId] ?? 0) + 1,
      }));
    },
    apiConnections: state.project.apiConnections ?? [],
    saveApiConnection: (connection) => {
      dispatch({ type: 'SAVE_API_CONNECTION', connection });
      showStudioToast(`Conexão "${connection.name}" salva!`);
    },
    deleteApiConnection: (connectionId) => {
      dispatch({ type: 'DELETE_API_CONNECTION', connectionId });
      showStudioToast('Conexão de API removida.');
    },
    isApiConnectionsModalOpen,
    setIsApiConnectionsModalOpen,

    isAiCopilotOpen,
    setIsAiCopilotOpen,
    applyGeneratedBlocks: (newBlocks, mode) => {
      dispatch({ type: 'APPLY_GENERATED_BLOCKS', blocks: newBlocks, mode });
      if (newBlocks[0]) {
        setActiveBlockId(newBlocks[0].id);
      }
    },

    globalHeader: state.project.globalHeader,
    globalFooter: state.project.globalFooter,
    activeGlobalSlot,
    setActiveGlobalSlot,
    updateGlobalSlot: (slot, patch) => {
      dispatch({ type: 'UPDATE_GLOBAL_SLOT', slot, patch });
    },

    collections: state.project.collections,
    collectionItems: state.project.collectionItems,
    previewItemId,
    setPreviewItemId,
    saveCollection: (collection) => {
      dispatch({ type: 'SAVE_COLLECTION', collection });
    },
    deleteCollection: (collectionId) => {
      dispatch({ type: 'DELETE_COLLECTION', collectionId });
    },
    saveCollectionItem: (item) => {
      dispatch({ type: 'SAVE_COLLECTION_ITEM', item });
    },
    deleteCollectionItem: (itemId) => {
      dispatch({ type: 'DELETE_COLLECTION_ITEM', itemId });
    },
    createTemplatePageForCollection,
    insertCollectionListOnActivePage,

    media: state.project.media,
    isMediaModalOpen,
    hasMediaPickerCallback,
    openMediaPicker: (onSelect) => {
      mediaPickerCallbackRef.current = onSelect;
      setHasMediaPickerCallback(true);
      setIsMediaModalOpen(true);
    },
    openMediaManager: () => {
      mediaPickerCallbackRef.current = null;
      setHasMediaPickerCallback(false);
      setIsMediaModalOpen(true);
    },
    closeMediaModal: () => {
      mediaPickerCallbackRef.current = null;
      setHasMediaPickerCallback(false);
      setIsMediaModalOpen(false);
    },
    selectMediaAsset: (asset) => {
      const cb = mediaPickerCallbackRef.current;
      if (cb) {
        cb(asset);
        mediaPickerCallbackRef.current = null;
        setHasMediaPickerCallback(false);
        setIsMediaModalOpen(false);
      }
    },
    uploadMediaFile: async (file) => {
      const processed = await processUploadedImageFile(file);
      const asset: MediaAsset = {
        ...processed,
        id: generateBuilderId('med'),
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_MEDIA', asset });
      return asset;
    },
    addMediaByUrl: ({ name, url, alt }) => {
      const cleanName = name.trim() || 'Imagem Externa';
      const asset: MediaAsset = {
        id: generateBuilderId('med'),
        name: cleanName,
        url: url.trim(),
        alt: alt?.trim() || cleanName,
        mimeType: 'image/url',
        createdAt: new Date().toISOString(),
      };
      dispatch({ type: 'ADD_MEDIA', asset });
      return asset;
    },
    updateMediaAsset: (id, patch) => {
      dispatch({ type: 'UPDATE_MEDIA', id, patch });
    },
    deleteMediaAsset: (id) => {
      dispatch({ type: 'DELETE_MEDIA', id });
    },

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
    previewSource,
    setPreviewSource,
    flushSaveNow,
    navigatePreviewToSlug,
    isLeftPanelOpen,
    leftPanelTab,
    inspectorTab,
    focusedFieldRequest,
    isSelectorOpen,
    isJsonModalOpen,
    isPagesModalOpen,
    setIsPagesModalOpen,
    isCollectionsModalOpen,
    setIsCollectionsModalOpen,
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    isAuditModalOpen,
    setIsAuditModalOpen,
    isBackupModalOpen,
    setIsBackupModalOpen,
    isGoogleFontsModalOpen,
    setIsGoogleFontsModalOpen,
    copiedWrapperStyle,
    copyBlockStyle: (blockId) => {
      const target = blocks.find((b) => b.id === blockId);
      if (!target) return;
      const cloned = target.wrapperStyle
        ? deepClone(target.wrapperStyle)
        : ({} as BlockWrapperStyle);
      delete cloned.anchorId;
      setCopiedWrapperStyle(cloned);
      showStudioToast('Estilo da seção copiado!');
    },
    pasteBlockStyle: (blockId) => {
      if (!copiedWrapperStyle) return;
      const target = blocks.find((b) => b.id === blockId);
      if (!target) return;
      const existingAnchor = target.wrapperStyle?.anchorId;
      const nextStyle: BlockWrapperStyle = deepClone(copiedWrapperStyle);
      if (existingAnchor) {
        nextStyle.anchorId = existingAnchor;
      } else {
        delete nextStyle.anchorId;
      }
      dispatch({
        type: 'UPDATE_BLOCK_META',
        id: blockId,
        patch: { wrapperStyle: nextStyle },
      });
      showStudioToast('Estilo colado na seção!');
    },
    animationReplayMap,
    triggerSectionAnimationPreview: (blockId) => {
      setAnimationReplayMap((prev) => ({
        ...prev,
        [blockId]: (prev[blockId] ?? 0) + 1,
      }));
    },
    studioToast,
    showStudioToast,
    exportProjectBackup: () => {
      downloadProjectBackup(latestProjectRef.current);
    },
    importProjectBackup: async (project) => {
      setIsSaving(true);
      try {
        setActiveBlockIdState(null);
        setActiveGlobalSlotState(null);
        await repository.saveProject(project);
        dispatch({ type: 'HYDRATE_PROJECT', project });
      } finally {
        setIsSaving(false);
      }
    },
    leads: state.project.leads ?? [],
    isLeadsModalOpen,
    setIsLeadsModalOpen,
    addLead: async (input) => {
      const lead: CmsLead = {
        id: generateBuilderId('lead'),
        formName: input.formName,
        sourcePageSlug: input.sourcePageSlug,
        sourcePageTitle: input.sourcePageTitle,
        createdAt: new Date().toISOString(),
        fields: input.fields,
        webhookStatus: input.webhookStatus ?? 'skipped',
      };
      dispatch({ type: 'ADD_LEAD', lead });
      await repository.addLead(lead);
      return lead;
    },
    deleteLead: async (leadId) => {
      dispatch({ type: 'DELETE_LEAD', id: leadId });
      await repository.deleteLead(leadId);
    },
    refreshLeadsFromRepository,
    canUndo: canUndo(state.history),
    canRedo: canRedo(state.history),
    setActiveBlockId,
    activeLayoutNodeId,
    setActiveLayoutNode,
    canvasSimulateState,
    setCanvasSimulateState,
    isInlineCanvasEditing,
    setIsInlineCanvasEditing,
    deleteLayoutNode,
    duplicateLayoutNode,
    moveLayoutNode,
    wrapLayoutNodeInFrame,
    inlineEditNodeRequest,
    requestInlineEditNode,
    setStudioTheme,
    toggleStudioTheme,
    studioMode,
    setStudioMode,
    isQuickInsertOpen,
    setIsQuickInsertOpen,
    setViewMode,
    setCustomViewportWidth,
    setZoom,
    setIsPreviewMode: (preview) => {
      setIsPreviewMode(preview);
      setCanvasSimulateStateState('none');
      setIsInlineCanvasEditing(false);
      if (preview) {
        setActiveLayoutNodeIdState(null);
      } else {
        setPreviewSource('draft');
      }
    },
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
    draggingPaletteItem,
    setDraggingPaletteItem,
    wrapBlockWithFreePayload: (blockId, position, payload) => {
      const target = blocks.find((b) => b.id === blockId);
      if (!target) return;
      const builtNode: BuiltFreeCanvasNode =
        payload.kind === 'atomic'
          ? buildFreeNodeForAtomic(payload.atomicType)
          : buildFreeNodeForPreset(payload.presetId);
      const schemaLabel = getBlockSchema(target.type)?.label;
      dispatch({
        type: 'WRAP_BLOCK_IN_LAYOUT_WITH_NODE',
        blockId,
        newNode: builtNode.node,
        position,
        labelFallback: schemaLabel,
      });
      setDraggingPaletteItem(null);
      setActiveLayoutNode(blockId, builtNode.focusNodeId);
      setInspectorTab('style');
    },
    insertFreePreset: (presetId, index) => {
      const isContextualClick = index === undefined;
      if (isContextualClick && selectedBlock?.type === 'LayoutContainer') {
        const builtNode = buildFreeNodeForPreset(presetId);
        const layoutCfg = normalizeLayoutContainerProps(selectedBlock.props);
        const canvasRoot =
          layoutCfg.canvasRoot ?? buildCanvasRootFromColumns(layoutCfg);
        const hit = activeLayoutNodeId
          ? findCanvasNode(canvasRoot, activeLayoutNodeId)
          : null;
        const targetId = hit
          ? hit.node.id
          : resolveDefaultContainerFrameId(canvasRoot);
        const edge =
          hit?.node.kind === 'leaf'
            ? 'below'
            : 'inside';
        const nextRoot = insertNodeRelativeToTarget(
          canvasRoot,
          targetId,
          edge,
          builtNode.node
        );
        const nextCfg = commitLayoutCanvasRoot(layoutCfg, nextRoot);
        dispatch({
          type: 'UPDATE_BLOCK_PROPS',
          id: selectedBlock.id,
          props: { ...selectedBlock.props, ...nextCfg },
        });
        setActiveLayoutNode(selectedBlock.id, builtNode.focusNodeId);
        setInspectorTab('style');
        return;
      }

      if (isContextualClick && selectedBlock) {
        const builtNode = buildFreeNodeForPreset(presetId);
        const schemaLabel = getBlockSchema(selectedBlock.type)?.label;
        dispatch({
          type: 'WRAP_BLOCK_IN_LAYOUT_WITH_NODE',
          blockId: selectedBlock.id,
          newNode: builtNode.node,
          position: 'below',
          labelFallback: schemaLabel,
        });
        setActiveLayoutNode(selectedBlock.id, builtNode.focusNodeId);
        setInspectorTab('style');
        return;
      }

      const built = buildFreeCanvasPreset(presetId);
      const targetIndex = resolveNextBlockInsertIndex(blocks, activeBlockId, index);
      const newId = generateBuilderId('blk');
      dispatch({
        type: 'ADD_BLOCK',
        blockType: 'LayoutContainer',
        index: targetIndex,
        newId,
        overrideProps: built.props,
        wrapperStyle: built.wrapperStyle,
        customLabel: built.customLabel,
      });
      setActiveLayoutNode(newId, built.focusNodeId);
      setInspectorTab('style');
    },
    insertFreeAtomicElement: (elementType, index) => {
      const isContextualClick = index === undefined;
      if (isContextualClick && selectedBlock?.type === 'LayoutContainer') {
        const builtNode = buildFreeNodeForAtomic(elementType);
        const layoutCfg = normalizeLayoutContainerProps(selectedBlock.props);
        const canvasRoot =
          layoutCfg.canvasRoot ?? buildCanvasRootFromColumns(layoutCfg);
        const hit = activeLayoutNodeId
          ? findCanvasNode(canvasRoot, activeLayoutNodeId)
          : null;
        const targetId = hit
          ? hit.node.id
          : resolveDefaultContainerFrameId(canvasRoot);
        const edge =
          hit?.node.kind === 'leaf'
            ? 'below'
            : 'inside';
        const nextRoot = insertNodeRelativeToTarget(
          canvasRoot,
          targetId,
          edge,
          builtNode.node
        );
        const nextCfg = commitLayoutCanvasRoot(layoutCfg, nextRoot);
        dispatch({
          type: 'UPDATE_BLOCK_PROPS',
          id: selectedBlock.id,
          props: { ...selectedBlock.props, ...nextCfg },
        });
        setActiveLayoutNode(selectedBlock.id, builtNode.focusNodeId);
        setInspectorTab('style');
        return;
      }

      if (isContextualClick && selectedBlock) {
        const builtNode = buildFreeNodeForAtomic(elementType);
        const schemaLabel = getBlockSchema(selectedBlock.type)?.label;
        dispatch({
          type: 'WRAP_BLOCK_IN_LAYOUT_WITH_NODE',
          blockId: selectedBlock.id,
          newNode: builtNode.node,
          position: 'below',
          labelFallback: schemaLabel,
        });
        setActiveLayoutNode(selectedBlock.id, builtNode.focusNodeId);
        setInspectorTab('style');
        return;
      }

      const built = buildFreeAtomicSection(elementType);
      const targetIndex = resolveNextBlockInsertIndex(blocks, activeBlockId, index);
      const newId = generateBuilderId('blk');
      dispatch({
        type: 'ADD_BLOCK',
        blockType: 'LayoutContainer',
        index: targetIndex,
        newId,
        overrideProps: built.props,
        customLabel: built.customLabel,
      });
      setActiveLayoutNode(newId, built.focusNodeId);
      setInspectorTab('style');
    },
    resetDemoProject: async () => {
      setIsSaving(true);
      try {
        const fresh = await repository.resetToSeed();
        userTouchedSelectionRef.current = false;
        dispatch({ type: 'HYDRATE_PROJECT', project: fresh });
        const home = fresh.pages.find((p) => p.isHome) ?? fresh.pages[0];
        const target = home ? pickInitialShowcaseTarget(home.draftContent) : null;
        if (target) {
          setActiveBlockIdState(target.blockId);
          setActiveLayoutNodeIdState(target.nodeId);
          setActiveGlobalSlotState(null);
          setInspectorTab('style');
        } else {
          setActiveBlockIdState(null);
          setActiveLayoutNodeIdState(null);
        }
        showStudioToast('Demo restaurada com a vitrine em Frames!');
      } finally {
        setIsSaving(false);
      }
    },
    updateBlockProps: (id, props, coalesceKey, options) => {
      dispatch({
        type: 'UPDATE_BLOCK_PROPS',
        id,
        props,
        coalesceKey,
        replacePresent: options?.replacePresent,
      });
    },
    updateBlockMeta: (id, patch, coalesceKey, options) => {
      dispatch({
        type: 'UPDATE_BLOCK_META',
        id,
        patch,
        coalesceKey,
        replacePresent: options?.replacePresent,
      });
    },
    deleteBlock: (id) => {
      dispatch({ type: 'DELETE_BLOCK', id });
      if (activeBlockId === id) {
        setActiveBlockIdState(null);
        setActiveLayoutNodeIdState(null);
        setCanvasSimulateStateState('none');
      }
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
