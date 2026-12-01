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
  type BlockWrapperStyle,
  type BuilderBlock,
  type BuilderBlockType,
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
import {
  normalizePageSlug,
  slugify,
  type CmsCollection,
  type CmsCollectionItem,
  type CmsPage,
  type CmsProjectData,
  type GlobalLayoutSlot,
  type GlobalSlotKey,
  type MediaAsset,
  type PageKind,
  type PageSeoMetadata,
  type PreviewSource,
} from '../cms/types';
import type { CmsRepository } from '../cms/repository';
import {
  LocalCmsRepository,
  MemoryCmsRepository,
} from '../cms/localRepository';
import { createSeedCmsProject } from '../cms/seedData';
import { processUploadedImageFile } from '../cms/mediaUtils';

const STUDIO_THEME_STORAGE_KEY = 'onyx-builder:studio-theme';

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
    }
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

type CmsStoreAction =
  | HistoryAction
  | { type: 'HYDRATE_PROJECT'; project: CmsProjectData }
  | { type: 'SELECT_PAGE'; pageId: string }
  | { type: 'CREATE_PAGE'; page: CmsPage }
  | { type: 'DUPLICATE_PAGE'; sourcePageId: string; newPageId: string }
  | { type: 'UPDATE_PAGE_META'; pageId: string; patch: UpdatePageMetaPatch }
  | { type: 'UPDATE_PAGE_SEO'; pageId: string; patch: Partial<PageSeoMetadata> }
  | { type: 'DELETE_PAGE'; pageId: string }
  | { type: 'PUBLISH_PAGE'; pageId: string }
  | { type: 'UNPUBLISH_PAGE'; pageId: string }
  | { type: 'DISCARD_DRAFT'; pageId: string }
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
  | { type: 'DELETE_MEDIA'; id: string };

function blocksDiffer(a: BuilderBlock[], b: BuilderBlock[] | null): boolean {
  if (!b) return true;
  return JSON.stringify(a) !== JSON.stringify(b);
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
            ...(action.patch.hidden !== undefined
              ? { hidden: action.patch.hidden }
              : {}),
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
          siteTheme: { ...present.siteTheme, ...action.patch },
        },
        'site-theme'
      );

    case 'RESET_SITE_THEME':
      return pushHistory(state, {
        ...present,
        siteTheme: { ...DEFAULT_SITE_THEME },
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
        },
      };
    }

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
  publishActivePage: () => CmsPage | null;
  publishPage: (pageId: string) => CmsPage | null;
  unpublishPage: (pageId: string) => void;
  discardDraftChanges: (pageId: string) => void;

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
  viewMode: ViewportMode;
  customViewportWidth: number;
  zoom: ZoomMode;
  isPreviewMode: boolean;
  previewSource: PreviewSource;
  setPreviewSource: (source: PreviewSource) => void;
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
  addBlock: (type: BuilderBlockType, index?: number) => void;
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
  repository?: CmsRepository;
  onThemeChange?: (theme: SiteThemeTokens) => void;
  onPublishPage?: (page: CmsPage) => void;
  children: React.ReactNode;
}

export const BuilderProvider = ({
  initialBlocks,
  initialTheme,
  defaultStudioTheme = 'light',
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

  const [activeBlockId, setActiveBlockIdState] = useState<string | null>(null);
  const [activeGlobalSlot, setActiveGlobalSlotState] =
    useState<GlobalSlotKey | null>(null);
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [previewSource, setPreviewSource] = useState<PreviewSource>('draft');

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
  const [isPagesModalOpen, setIsPagesModalOpen] = useState(false);
  const [isCollectionsModalOpen, setIsCollectionsModalOpen] = useState(false);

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

  // Debounced automatic persistence to CmsRepository
  const skipFirstSaveRef = useRef(true);
  useEffect(() => {
    if (!state.hydrated) return;
    if (skipFirstSaveRef.current) {
      skipFirstSaveRef.current = false;
      return;
    }
    setIsSaving(true);
    const timer = window.setTimeout(() => {
      repository
        .saveProject(state.project)
        .finally(() => setIsSaving(false));
    }, 280);
    return () => window.clearTimeout(timer);
  }, [state.project, state.hydrated, repository]);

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
    onThemeChange?.(siteTheme);
  }, [siteTheme, onThemeChange]);

  const setActiveBlockId = (id: string | null) => {
    setActiveBlockIdState(id);
    if (id) setActiveGlobalSlotState(null);
  };

  const setActiveGlobalSlot = (slot: GlobalSlotKey | null) => {
    setActiveGlobalSlotState(slot);
    if (slot) setActiveBlockIdState(null);
  };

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
        if (isMediaModalOpen) {
          mediaPickerCallbackRef.current = null;
          setHasMediaPickerCallback(false);
          setIsMediaModalOpen(false);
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
  }, [
    isMediaModalOpen,
    isPagesModalOpen,
    isCollectionsModalOpen,
    isJsonModalOpen,
    isSelectorOpen,
    isPreviewMode,
  ]);

  const selectPage = (pageId: string) => {
    setActiveBlockIdState(null);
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

  const publishPage = (pageId: string): CmsPage | null => {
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
    dispatch({ type: 'PUBLISH_PAGE', pageId });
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
    publishActivePage: () => publishPage(activePage.id),
    publishPage,
    unpublishPage: (pageId) => {
      dispatch({ type: 'UNPUBLISH_PAGE', pageId });
    },
    discardDraftChanges: (pageId) => {
      dispatch({ type: 'DISCARD_DRAFT', pageId });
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
    canUndo: canUndo(state.history),
    canRedo: canRedo(state.history),
    setActiveBlockId,
    setStudioTheme,
    toggleStudioTheme,
    setViewMode,
    setCustomViewportWidth,
    setZoom,
    setIsPreviewMode: (preview) => {
      setIsPreviewMode(preview);
      if (!preview) setPreviewSource('draft');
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
    updateBlockProps: (id, props, coalesceKey) => {
      dispatch({ type: 'UPDATE_BLOCK_PROPS', id, props, coalesceKey });
    },
    updateBlockMeta: (id, patch, coalesceKey) => {
      dispatch({ type: 'UPDATE_BLOCK_META', id, patch, coalesceKey });
    },
    deleteBlock: (id) => {
      dispatch({ type: 'DELETE_BLOCK', id });
      if (activeBlockId === id) setActiveBlockIdState(null);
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
