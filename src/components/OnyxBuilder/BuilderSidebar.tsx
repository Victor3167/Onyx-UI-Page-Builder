import React, { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Copy,
  FlaskConical,
  Globe,
  Laptop,
  LayoutTemplate,
  Link2,
  Moon,
  Paintbrush,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
  Trash2,
  Type,
  Unlink,
  X,
  User,
} from 'lucide-react';
import { resolveSectionBackgroundType } from './store/types';
import type { BlockData } from 'onyx-ui-components';
import { useOptionalBuilder } from './store/BuilderContext';
import type {
  BlockWrapperStyle,
  BuilderBlock,
  HeaderInspectorTab,
  InspectorTab,
  PositionMode,
  ResponsiveBreakpoint,
  ResponsiveStyleOverride,
  SectionBackgroundType,
  SectionBackgroundWidth,
  SectionEntranceAnimation,
  SectionTextAlign,
  SectionTextTone,
  VisualInteractionState,
} from './store/types';
import { normalizeGlobalHeaderProps } from './header/headerTypes';
import { normalizeGlobalFooterProps } from './footer/footerTypes';
import {
  getBlockSchema,
  GLOBAL_FOOTER_SCHEMA,
  GLOBAL_HEADER_SCHEMA,
} from './registry/blockRegistry';
import type { SchemaField } from './registry/schemaTypes';
import { SchemaFieldRenderer } from './inspector/SchemaFieldRenderer';
import { buildRestLoaderCacheKey } from './loaders/loaderEngine';
import { RadiusPickerControl } from './panels/RadiusPickerControl';
import { BoxModelControl } from './panels/BoxModelControl';
import { TypographySectionControl } from './panels/TypographySectionControl';
import { InteractiveStateControl } from './panels/InteractiveStateControl';
import { BorderControl } from './panels/BorderControl';
import { EffectsControl } from './panels/EffectsControl';
import { PositionControl } from './panels/PositionControl';
import { CascadePropertyLabel } from './panels/CascadePropertyLabel';
import { TailwindClassesPanel } from './panels/TailwindClassesPanel';
import {
  canvasNodeToTailwindClasses,
  parseTailwindClassToNodePatch,
  parseTailwindClassToWrapperPatch,
  wrapperStyleToTailwindClasses,
} from './utils/tailwindMapper';
import { LayoutContainerInspector } from './layout/LayoutContainerInspector';
import { FrameLayoutControls } from './layout/canvas/FrameLayoutControls';
import { NodeSizingControls } from './layout/canvas/NodeSizingControls';
import {
  commitLayoutCanvasRoot,
  normalizeLayoutContainerProps,
} from './layout/layoutTypes';
import {
  buildCanvasRootFromColumns,
  findCanvasNode,
  type CanvasFrameNode,
  type CanvasNode,
  type NodeVisualStyle,
} from './layout/canvas/canvasTypes';
import {
  findCanvasNodeAncestors,
  getCanvasNodeDisplayLabel,
  isRootCanvasNode,
  updateCanvasNodeInTree,
} from './layout/canvas/nodeTreeUtils';
import { FormBuilderInspector } from './forms/FormBuilderInspector';
import { buildAvailableFontOptions } from './utils/googleFontsLoader';
import {
  hasBreakpointOverride,
  isBlockHiddenOnBreakpoint,
  resolveViewportBreakpoint,
} from './utils/sectionStyling';

const SECTION_BG_SWATCHES = [
  '#FFFFFF',
  '#F6F8F7',
  '#DCFCE7',
  '#065F46',
  '#111827',
  '#09090B',
  '#EFF6FF',
  '#FEF2F2',
] as const;

const GRADIENT_PRESETS = [
  { label: 'Emerald', from: '#065F46', to: '#16A34A', angle: 135 },
  { label: 'Mint Light', from: '#F6F8F7', to: '#DCFCE7', angle: 135 },
  { label: 'Midnight', from: '#09090B', to: '#1E293B', angle: 135 },
  { label: 'Sunset', from: '#111827', to: '#065F46', angle: 120 },
] as const;

const SECTION_COLOR_FIELDS: readonly SchemaField[] = [
  {
    key: 'textColor',
    label: 'Cor do Título / Texto',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'subtextColor',
    label: 'Cor do Subtexto / Descrição',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'iconColor',
    label: 'Cor dos Ícones',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'iconBgColor',
    label: 'Fundo dos Ícones',
    type: 'color',
    tab: 'style',
  },
];

const WRAPPER_STYLE_SCHEMA: readonly SchemaField[] = [
  {
    key: 'maxWidth',
    label: 'Largura Máxima do Conteúdo',
    type: 'select',
    tab: 'style',
    options: [
      { label: 'Largura Total (Full)', value: 'full' },
      { label: 'Container 7XL (1280px)', value: '7xl' },
      { label: 'Container 6XL (1152px)', value: '6xl' },
      { label: 'Container 5XL (1024px)', value: '5xl' },
    ],
  },
];

const ENTRANCE_ANIMATION_OPTIONS: readonly {
  id: SectionEntranceAnimation;
  label: string;
}[] = [
  { id: 'none', label: 'Sem Animação' },
  { id: 'fade-in', label: 'Fade In (Suave)' },
  { id: 'slide-up', label: 'Deslizar p/ Cima' },
  { id: 'slide-left', label: 'Deslizar da Direita' },
  { id: 'zoom-in', label: 'Zoom In' },
];

const BLOCK_META_SCHEMA: readonly SchemaField[] = [
  {
    key: 'customLabel',
    label: 'Nome na Árvore de Camadas',
    type: 'text',
    tab: 'advanced',
    placeholder: 'Ex: Hero Principal da Home',
  },
  {
    key: 'anchorId',
    label: 'ID Âncora (#id)',
    type: 'text',
    tab: 'advanced',
    placeholder: 'Ex: ofertas-verao',
    description: 'Permite rolar diretamente para esta seção via links #id.',
  },
  {
    key: 'hidden',
    label: 'Ocultar Seção na Página',
    type: 'boolean',
    tab: 'advanced',
    description: 'Seções ocultas não são exibidas no Preview nem exportadas.',
  },
];

export interface BuilderSidebarProps {
  selectedBlock?: BlockData | null;
  onUpdateBlock?: (id: string, newProps: Record<string, unknown>) => void;
  onClose?: () => void;
}

const INSPECTOR_TABS: readonly {
  id: InspectorTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'style', label: 'Design', icon: Paintbrush },
  { id: 'content', label: 'Settings', icon: Sliders },
  { id: 'advanced', label: 'Interactions', icon: Sparkles },
];

interface DesignAccordionProps {
  title: string;
  defaultOpen?: boolean;
  badge?: string;
  children: React.ReactNode;
}

const DesignAccordion = ({
  title,
  defaultOpen = true,
  badge,
  children,
}: DesignAccordionProps) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div
      className="rounded-lg border overflow-hidden"
      style={{
        backgroundColor: 'var(--studio-surface-subtle)',
        borderColor: 'var(--studio-border)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {open ? (
            <ChevronDown
              className="w-3 h-3 shrink-0"
              style={{ color: 'var(--studio-text-muted)' }}
            />
          ) : (
            <ChevronRight
              className="w-3 h-3 shrink-0"
              style={{ color: 'var(--studio-text-muted)' }}
            />
          )}
          <span
            className="text-[11px] font-medium truncate"
            style={{ color: 'var(--studio-text-primary)' }}
          >
            {title}
          </span>
        </div>
        {badge && (
          <span
            className="text-[9px] font-mono px-1.5 py-0.5 rounded shrink-0"
            style={{
              backgroundColor: 'var(--studio-selection-soft)',
              color: 'var(--studio-selection-text)',
            }}
          >
            {badge}
          </span>
        )}
      </button>
      {open && (
        <div
          className="px-2.5 pb-2.5 pt-1.5 border-t flex flex-col gap-2.5"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          {children}
        </div>
      )}
    </div>
  );
};

const HEADER_INSPECTOR_TABS: readonly {
  id: HeaderInspectorTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'content', label: 'Conteúdo', icon: Type },
  { id: 'style', label: 'Busca', icon: Paintbrush },
  { id: 'account', label: 'Conta', icon: User },
  { id: 'advanced', label: 'Carrinho', icon: Sliders },
];

export const BuilderSidebar = ({
  selectedBlock: propSelectedBlock,
  onUpdateBlock: propUpdateBlock,
  onClose: propOnClose,
}: BuilderSidebarProps) => {
  const ctx = useOptionalBuilder();
  const [fallbackTab, setFallbackTab] = useState<InspectorTab>('style');
  const [headerTab, setHeaderTab] = useState<HeaderInspectorTab>('content');
  const [activeVisualState, setActiveVisualState] =
    useState<VisualInteractionState>('default');

  const selectedBlock: BuilderBlock | null = ctx
    ? ctx.selectedBlock
    : propSelectedBlock
    ? {
        id: propSelectedBlock.id,
        type: propSelectedBlock.type,
        props: (propSelectedBlock.props as Record<string, unknown>) ?? {},
      }
    : null;

  useEffect(() => {
    setActiveVisualState('default');
  }, [selectedBlock?.id, ctx?.activeLayoutNodeId]);

  const activeTab = ctx ? ctx.inspectorTab : fallbackTab;
  const setActiveTab = ctx ? ctx.setInspectorTab : setFallbackTab;
  const onClose =
    propOnClose ??
    (() => {
      ctx?.setActiveBlockId(null);
      ctx?.setActiveGlobalSlot(null);
    });

  // Global Header / Footer Slot Inspector Mode
  if (ctx?.activeGlobalSlot) {
    const isHeader = ctx.activeGlobalSlot === 'header';
    const slotObj = isHeader ? ctx.globalHeader : ctx.globalFooter;
    const normalizedHeaderProps: Record<string, unknown> | null = isHeader
      ? { ...normalizeGlobalHeaderProps(slotObj.props) }
      : null;
    const normalizedFooterProps: Record<string, unknown> = {
      ...normalizeGlobalFooterProps(slotObj.props),
    };
    const effectiveSlotProps = normalizedHeaderProps ?? normalizedFooterProps;

    const globalSchema = isHeader ? GLOBAL_HEADER_SCHEMA : GLOBAL_FOOTER_SCHEMA;
    const currentGlobalTab: HeaderInspectorTab = isHeader ? headerTab : activeTab;
    const slotFields = globalSchema.filter((f) => f.tab === currentGlobalTab);

    return (
      <aside
        className="w-[304px] h-full border-l flex flex-col"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-text-primary)',
        }}
      >
        <div
          className="flex flex-col border-b"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <div className="flex items-center justify-between px-4 pt-3.5 pb-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" style={{ color: 'var(--studio-accent)' }} />
                <h3 className="text-sm font-semibold truncate">
                  {isHeader ? 'Header Global' : 'Footer Global'}
                </h3>
              </div>
              <p
                className="text-[11px] font-medium"
                style={{ color: 'var(--studio-accent-text)' }}
              >
                {isHeader ? 'EditableGlobalHeader' : 'EditableGlobalFooter'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
              style={{ color: 'var(--studio-text-secondary)' }}
              title="Fechar inspetor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            className="mx-3 mb-2.5 px-3 py-2 rounded-xl border text-[11px]"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              borderColor: 'var(--studio-accent)',
              color: 'var(--studio-accent-text)',
            }}
          >
            Layout Global · Alterações sincronizam em todas as páginas do site.
          </div>

          <div
            className={`grid ${
              isHeader ? 'grid-cols-4' : 'grid-cols-3'
            } px-3 gap-0.5`}
          >
            {(isHeader ? HEADER_INSPECTOR_TABS : INSPECTOR_TABS).map((tab) => {
              const Icon = tab.icon;
              const active = currentGlobalTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (isHeader) setHeaderTab(tab.id as HeaderInspectorTab);
                    else setActiveTab(tab.id as InspectorTab);
                  }}
                  className="flex items-center justify-center gap-1 text-[11px] font-medium py-2 border-b-2 transition-colors cursor-pointer"
                  style={
                    active
                      ? {
                          borderColor: 'var(--studio-accent)',
                          color: 'var(--studio-accent-text)',
                        }
                      : {
                          borderColor: 'transparent',
                          color: 'var(--studio-text-secondary)',
                        }
                  }
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 studio-scrollbar flex flex-col gap-4">
          {currentGlobalTab === 'advanced' && (
            <SchemaFieldRenderer
              field={{
                key: 'enabled',
                label: `Ativar ${isHeader ? 'Header' : 'Footer'} Global no Projeto`,
                type: 'boolean',
                tab: 'advanced',
              }}
              value={slotObj.enabled}
              onChange={(val) =>
                ctx.updateGlobalSlot(ctx.activeGlobalSlot!, {
                  enabled: Boolean(val),
                })
              }
            />
          )}

          {slotFields.length === 0 && currentGlobalTab !== 'advanced' ? (
            <p
              className="text-xs text-center py-8"
              style={{ color: 'var(--studio-text-muted)' }}
            >
              Nenhum ajuste nesta aba para este layout global.
            </p>
          ) : (
            slotFields.map((field) => (
              <SchemaFieldRenderer
                key={field.key}
                field={field}
                value={effectiveSlotProps[field.key]}
                onChange={(val) =>
                  ctx.updateGlobalSlot(ctx.activeGlobalSlot!, {
                    props: { ...effectiveSlotProps, [field.key]: val },
                  })
                }
              />
            ))
          )}
        </div>
      </aside>
    );
  }

  if (!selectedBlock) {
    if (!ctx) {
      return (
        <aside
          className="w-[304px] h-full border-l p-6 flex flex-col items-center justify-center text-center"
          style={{
            backgroundColor: 'var(--studio-surface)',
            borderColor: 'var(--studio-border)',
            color: 'var(--studio-text-secondary)',
          }}
        >
          <LayoutTemplate className="w-10 h-10 mb-3 opacity-30" />
          <p className="text-xs font-medium">
            Selecione um bloco no canvas para editar suas propriedades.
          </p>
        </aside>
      );
    }

    const fontOptions = buildAvailableFontOptions(
      ctx.siteTheme.importedGoogleFonts
    );
    const pageBgValue =
      ctx.siteTheme.backgroundColor ||
      (ctx.siteTheme.mode === 'light' ? '#FFFFFF' : '#09090B');

    return (
      <aside
        className="w-[304px] h-full border-l flex flex-col"
        style={{
          backgroundColor: 'var(--studio-surface)',
          borderColor: 'var(--studio-border)',
          color: 'var(--studio-text-primary)',
        }}
      >
        <div
          className="px-3.5 py-2.5 border-b flex items-center justify-between gap-2"
          style={{ borderColor: 'var(--studio-border)' }}
        >
          <div className="min-w-0">
            <h3 className="text-xs font-semibold truncate">
              Body · {ctx.activePage.title}
            </h3>
            <p
              className="text-[10px] font-mono truncate"
              style={{ color: 'var(--studio-selection-text)' }}
            >
              {ctx.activePage.slug}
            </p>
          </div>
          <Palette
            className="w-4 h-4 shrink-0"
            style={{ color: 'var(--studio-selection)' }}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-3 studio-scrollbar flex flex-col gap-3">
          {/* Interactive Select Prompt */}
          <div
            className="p-2.5 rounded-lg border flex flex-col gap-2"
            style={{
              backgroundColor: 'var(--studio-selection-soft)',
              borderColor: 'var(--studio-selection)',
            }}
          >
            <p
              className="text-[11px] font-medium leading-relaxed"
              style={{ color: 'var(--studio-selection-text)' }}
            >
              Clique em qualquer elemento no canvas (ou em Layers) para editar Design, Settings e Interactions.
            </p>
            {ctx.blocks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const bento = ctx.blocks.find(
                    (b) => b.id === 'seed_bento_frames_1'
                  );
                  if (bento) {
                    ctx.setActiveLayoutNode(bento.id, 'seed_bento_card_1');
                  } else {
                    ctx.setActiveBlockId(ctx.blocks[0].id);
                  }
                  ctx.setInspectorTab('style');
                }}
                className="self-start inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold text-white cursor-pointer"
                style={{ backgroundColor: '#3B82F6' }}
              >
                <Paintbrush className="w-3 h-3" />
                <span>Inspecionar elemento</span>
              </button>
            )}
          </div>

          {/* Site Theme Quick Mode & Colors */}
          <div
            className="p-3 rounded-xl border flex flex-col gap-3"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <span
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--studio-accent-text)' }}
            >
              Tema do Site Publicado
            </span>

            <div
              className="grid grid-cols-2 gap-1 p-1 rounded-lg border"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
              }}
            >
              <button
                type="button"
                onClick={() => ctx.updateSiteTheme({ mode: 'light' })}
                className="flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors"
                style={
                  ctx.siteTheme.mode === 'light'
                    ? {
                        backgroundColor: 'var(--studio-accent-soft)',
                        color: 'var(--studio-accent-text)',
                      }
                    : { color: 'var(--studio-text-secondary)' }
                }
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Claro</span>
              </button>
              <button
                type="button"
                onClick={() => ctx.updateSiteTheme({ mode: 'dark' })}
                className="flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors"
                style={
                  ctx.siteTheme.mode === 'dark'
                    ? {
                        backgroundColor: 'var(--studio-accent-soft)',
                        color: 'var(--studio-accent-text)',
                      }
                    : { color: 'var(--studio-text-secondary)' }
                }
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Escuro</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1">
                <label
                  className="text-[11px] font-medium"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Fundo da Página
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={pageBgValue.startsWith('#') ? pageBgValue : '#09090B'}
                    onChange={(e) =>
                      ctx.updateSiteTheme({
                        backgroundType: 'solid',
                        backgroundColor: e.target.value,
                      })
                    }
                    className="w-7 h-7 rounded border cursor-pointer shrink-0"
                    style={{ borderColor: 'var(--studio-border)' }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      ctx.updateSiteTheme({
                        backgroundType: 'default',
                        backgroundColor: '',
                      })
                    }
                    className="px-2 py-1 rounded border text-[10px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                      color: 'var(--studio-text-secondary)',
                    }}
                    title="Restaurar fundo padrão do tema"
                  >
                    Padrão
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  className="text-[11px] font-medium"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Cor de Destaque
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="color"
                    value={ctx.siteTheme.primaryColor}
                    onChange={(e) =>
                      ctx.updateSiteTheme({ primaryColor: e.target.value })
                    }
                    className="w-7 h-7 rounded border cursor-pointer shrink-0"
                    style={{ borderColor: 'var(--studio-border)' }}
                  />
                  <span className="text-[10px] font-mono opacity-80">
                    {ctx.siteTheme.primaryColor}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Google Fonts Quick Picker */}
          <div
            className="p-3 rounded-xl border flex flex-col gap-2.5"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--studio-accent-text)' }}
              >
                Google Fonts
              </span>
              <button
                type="button"
                onClick={() => ctx.setIsGoogleFontsModalOpen(true)}
                className="text-[11px] font-semibold hover:underline cursor-pointer"
                style={{ color: 'var(--studio-accent-text)' }}
              >
                Importar Fontes
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label
                className="text-[11px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Fonte de Títulos
              </label>
              <select
                value={ctx.siteTheme.headingFont || ctx.siteTheme.fontFamily}
                onChange={(e) =>
                  ctx.updateSiteTheme({ headingFont: e.target.value })
                }
                className="w-full rounded-lg px-2.5 py-1.5 text-xs border focus:outline-none"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-primary)',
                }}
              >
                {fontOptions.map((opt) => (
                  <option key={`hf-${opt.value}`} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                className="text-[11px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Fonte do Corpo
              </label>
              <select
                value={ctx.siteTheme.bodyFont || ctx.siteTheme.fontFamily}
                onChange={(e) =>
                  ctx.updateSiteTheme({ bodyFont: e.target.value })
                }
                className="w-full rounded-lg px-2.5 py-1.5 text-xs border focus:outline-none"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-primary)',
                }}
              >
                {fontOptions.map((opt) => (
                  <option key={`bf-${opt.value}`} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Page SEO */}
          <div
            className="p-3 rounded-xl border flex flex-col gap-2.5"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--studio-accent-text)' }}
              >
                SEO Rápido da Página
              </span>
              <button
                type="button"
                onClick={() => {
                  ctx.setLeftPanelTab('seo');
                  ctx.setIsLeftPanelOpen(true);
                }}
                className="text-[11px] font-semibold hover:underline cursor-pointer"
                style={{ color: 'var(--studio-accent-text)' }}
              >
                Abrir SEO Completo
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <label
                className="text-[11px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Meta Title
              </label>
              <input
                type="text"
                value={ctx.activePage.seo.metaTitle}
                onChange={(e) =>
                  ctx.updatePageSeo(ctx.activePage.id, {
                    metaTitle: e.target.value,
                  })
                }
                placeholder="Título exibido nos buscadores"
                className="w-full rounded-lg px-2.5 py-1.5 text-xs border focus:outline-none"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-primary)',
                }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                className="text-[11px] font-medium"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                Meta Description
              </label>
              <textarea
                rows={2}
                value={ctx.activePage.seo.metaDescription}
                onChange={(e) =>
                  ctx.updatePageSeo(ctx.activePage.id, {
                    metaDescription: e.target.value,
                  })
                }
                placeholder="Resumo da página para Google e compartilhamentos"
                className="w-full rounded-lg px-2.5 py-1.5 text-xs border focus:outline-none resize-none"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                  color: 'var(--studio-text-primary)',
                }}
              />
            </div>
          </div>
        </div>
      </aside>
    );
  }

  const schema = getBlockSchema(selectedBlock.type);
  const props = selectedBlock.props || {};
  const wrapperStyle: BlockWrapperStyle = selectedBlock.wrapperStyle ?? {};

  const linkedSymbol =
    selectedBlock.symbolId && ctx
      ? ctx.symbols.find((s) => s.id === selectedBlock.symbolId) ?? null
      : null;
  const linkedInstanceCount =
    selectedBlock.symbolId && ctx
      ? ctx.blocks.filter((b) => b.symbolId === selectedBlock.symbolId).length
      : 0;

  const handlePropChange = (key: string, value: unknown) => {
    const nextProps = { ...props, [key]: value };
    if (ctx) {
      ctx.updateBlockProps(
        selectedBlock.id,
        nextProps,
        `inspector:${selectedBlock.id}:${key}`
      );
    } else {
      propUpdateBlock?.(selectedBlock.id, nextProps);
    }
  };

  const handleWrapperStylePatch = (
    patch: Partial<BlockWrapperStyle>,
    coalesceSuffix = 'batch'
  ) => {
    if (!ctx) return;
    const nextWrapper: BlockWrapperStyle = {
      ...wrapperStyle,
      ...patch,
    };
    ctx.updateBlockMeta(
      selectedBlock.id,
      { wrapperStyle: nextWrapper },
      `wrapper:${selectedBlock.id}:${coalesceSuffix}`
    );
  };

  const activeBgType = resolveSectionBackgroundType(wrapperStyle);
  const activeBgWidth: SectionBackgroundWidth =
    wrapperStyle.backgroundWidth === 'contained'
      ? 'contained'
      : wrapperStyle.backgroundWidth === 'full-bleed'
      ? 'full-bleed'
      : 'full-line';
  const activeTextTone: SectionTextTone =
    wrapperStyle.textTone === 'light' || wrapperStyle.textTone === 'dark'
      ? wrapperStyle.textTone
      : 'auto';

  const handleMetaChange = (key: string, value: unknown) => {
    if (!ctx) return;
    if (key === 'customLabel') {
      ctx.updateBlockMeta(
        selectedBlock.id,
        { customLabel: typeof value === 'string' ? value : '' },
        `meta:${selectedBlock.id}:label`
      );
    } else if (key === 'hidden') {
      ctx.updateBlockMeta(selectedBlock.id, { hidden: Boolean(value) });
    } else if (key === 'anchorId') {
      ctx.updateBlockMeta(
        selectedBlock.id,
        {
          wrapperStyle: {
            ...wrapperStyle,
            anchorId: typeof value === 'string' ? value : undefined,
          },
        },
        `meta:${selectedBlock.id}:anchor`
      );
    }
  };

  const contentFields = schema.fields.filter((f) => f.tab === 'content');
  const styleFields = schema.fields.filter((f) => f.tab === 'style');
  const advancedFields = schema.fields.filter((f) => f.tab === 'advanced');

  const knownKeys = new Set(schema.fields.map((f) => f.key));
  const extraProps = Object.entries(props).filter(
    ([key, val]) => !knownKeys.has(key) && typeof val === 'string'
  );

  const focusedFieldKey =
    ctx?.focusedFieldRequest?.blockId === selectedBlock.id
      ? ctx.focusedFieldRequest.fieldKey
      : null;
  const focusNonce = ctx?.focusedFieldRequest?.nonce;

  const activeBreakpoint: ResponsiveBreakpoint = ctx
    ? resolveViewportBreakpoint(ctx.viewMode, ctx.customViewportWidth)
    : 'desktop';

  const handleBreakpointSelect = (bp: ResponsiveBreakpoint) => {
    ctx?.setViewMode(bp);
  };

  const activeRespOverride: ResponsiveStyleOverride =
    wrapperStyle.responsive?.[activeBreakpoint] ?? {};

  const updateBreakpointOverride = (
    bp: ResponsiveBreakpoint,
    patch: Partial<ResponsiveStyleOverride>,
    coalesceSuffix: string
  ) => {
    const currentResp = wrapperStyle.responsive ?? {};
    const nextEntry: ResponsiveStyleOverride = {
      ...currentResp[bp],
      ...patch,
    };
    const nextWrapperPatch: Partial<BlockWrapperStyle> = {
      responsive: {
        ...currentResp,
        [bp]: nextEntry,
      },
    };
    if (patch.hidden !== undefined) {
      if (bp === 'desktop') nextWrapperPatch.hideOnDesktop = patch.hidden;
      if (bp === 'tablet') nextWrapperPatch.hideOnTablet = patch.hidden;
      if (bp === 'mobile') nextWrapperPatch.hideOnMobile = patch.hidden;
    }
    handleWrapperStylePatch(nextWrapperPatch, `resp-${bp}-${coalesceSuffix}`);
  };

  const clearBreakpointOverride = (bp: ResponsiveBreakpoint) => {
    const currentResp = { ...wrapperStyle.responsive };
    delete currentResp[bp];
    const nextPatch: Partial<BlockWrapperStyle> = {
      responsive: currentResp,
    };
    if (bp === 'desktop') nextPatch.hideOnDesktop = false;
    if (bp === 'tablet') nextPatch.hideOnTablet = false;
    if (bp === 'mobile') nextPatch.hideOnMobile = false;
    handleWrapperStylePatch(nextPatch, `resp-${bp}-clear`);
  };

  const GRID_COLUMN_CAPABLE_TYPES = new Set([
    'CategoryGrid',
    'ProductShowcase',
    'FeatureGrid',
    'CollectionList',
    'LayoutContainer',
    'PricingTable',
  ]);
  const supportsGridColumns = GRID_COLUMN_CAPABLE_TYPES.has(
    String(selectedBlock.type)
  );
  const isHiddenOnActiveBp = isBlockHiddenOnBreakpoint(
    wrapperStyle,
    activeBreakpoint
  );

  const { layoutBreadcrumbAncestors, isActiveNodeRoot } =
    selectedBlock.type === 'LayoutContainer' && ctx?.activeLayoutNodeId
      ? (() => {
          const layoutCfg = normalizeLayoutContainerProps(props);
          const root = layoutCfg.canvasRoot ?? buildCanvasRootFromColumns(layoutCfg);
          return {
            layoutBreadcrumbAncestors: findCanvasNodeAncestors(
              root,
              ctx.activeLayoutNodeId
            ),
            isActiveNodeRoot: isRootCanvasNode(root, ctx.activeLayoutNodeId),
          };
        })()
      : { layoutBreadcrumbAncestors: [], isActiveNodeRoot: true };
  const activeBreadcrumbNode =
    layoutBreadcrumbAncestors.length > 0
      ? layoutBreadcrumbAncestors[layoutBreadcrumbAncestors.length - 1]
      : null;

  return (
    <aside
      className="w-[304px] h-full border-l flex flex-col"
      style={{
        backgroundColor: 'var(--studio-surface)',
        borderColor: 'var(--studio-border)',
        color: 'var(--studio-text-primary)',
      }}
    >
      {/* Inspector Header + Breadcrumb */}
      <div
        className="flex flex-col border-b"
        style={{ borderColor: 'var(--studio-border)' }}
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold truncate">
              {activeBreadcrumbNode
                ? getCanvasNodeDisplayLabel(activeBreadcrumbNode)
                : selectedBlock.customLabel || schema.label}
            </h3>
            <p
              className="text-[11px] font-medium truncate"
              style={{ color: 'var(--studio-accent-text)' }}
            >
              {activeBreadcrumbNode
                ? `${
                    activeBreadcrumbNode.kind === 'frame' ? 'Frame' : 'Elemento'
                  } · ${selectedBlock.customLabel || schema.label}`
                : selectedBlock.type}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {activeBreadcrumbNode && !isActiveNodeRoot && ctx && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    ctx.duplicateLayoutNode(
                      selectedBlock.id,
                      activeBreadcrumbNode.id
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
                  style={{ color: 'var(--studio-text-secondary)' }}
                  title="Duplicar elemento selecionado"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    ctx.deleteLayoutNode(
                      selectedBlock.id,
                      activeBreadcrumbNode.id
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
                  style={{ color: 'var(--studio-danger)' }}
                  title="Excluir elemento selecionado (Delete)"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
              style={{ color: 'var(--studio-text-secondary)' }}
              title="Limpar seleção (ver Configurações da Página)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {layoutBreadcrumbAncestors.length > 0 && ctx && (
          <div
            className="mx-3 mb-2 px-2 py-1 rounded-lg border flex items-center gap-1 overflow-x-auto text-[10px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{
              backgroundColor: 'var(--studio-surface-subtle)',
              borderColor: 'var(--studio-border)',
            }}
          >
            <button
              type="button"
              onClick={() => ctx.setActiveLayoutNode(selectedBlock.id, null)}
              className="font-medium hover:underline cursor-pointer shrink-0"
              style={{ color: 'var(--studio-text-secondary)' }}
            >
              Seção
            </button>
            {layoutBreadcrumbAncestors.map((ancestor, idx) => {
              const isLast = idx === layoutBreadcrumbAncestors.length - 1;
              return (
                <React.Fragment key={ancestor.id}>
                  <ChevronRight
                    className="w-2.5 h-2.5 shrink-0"
                    style={{ color: 'var(--studio-text-muted)' }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      ctx.setActiveLayoutNode(selectedBlock.id, ancestor.id)
                    }
                    className={`truncate max-w-[100px] shrink-0 cursor-pointer ${
                      isLast ? 'font-semibold' : 'hover:underline font-medium'
                    }`}
                    style={{
                      color: isLast
                        ? 'var(--studio-accent-text)'
                        : 'var(--studio-text-secondary)',
                    }}
                    title={getCanvasNodeDisplayLabel(ancestor)}
                  >
                    {getCanvasNodeDisplayLabel(ancestor)}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Linked Symbol Banner */}
        {selectedBlock.symbolId && ctx && (
          <div
            className="mx-3 mb-2.5 px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--studio-accent-soft)',
              borderColor: 'var(--studio-accent)',
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Link2
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: 'var(--studio-accent-text)' }}
              />
              <div className="min-w-0">
                <p
                  className="text-[11px] font-semibold truncate"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  {linkedSymbol ? linkedSymbol.name : 'Símbolo Vinculado'}
                </p>
                <p
                  className="text-[10px]"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Sincronizado em {linkedInstanceCount} instância(s)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => ctx.detachSymbol(selectedBlock.id)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-semibold shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--studio-surface)',
                borderColor: 'var(--studio-border)',
                color: 'var(--studio-text-primary)',
              }}
              title="Desvincular instância"
            >
              <Unlink className="w-3 h-3" />
              <span>Desvincular</span>
            </button>
          </div>
        )}

        {/* 3 Schema Tabs: Design | Settings | Interactions */}
        <div className="grid grid-cols-3 px-2 pb-2 gap-1">
          {INSPECTOR_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center justify-center gap-1 text-[11px] font-medium py-1.5 rounded-md border transition-colors cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--studio-selection-soft)',
                        borderColor: 'var(--studio-selection)',
                        color: 'var(--studio-selection-text)',
                      }
                    : {
                        backgroundColor: 'transparent',
                        borderColor: 'transparent',
                        color: 'var(--studio-text-secondary)',
                      }
                }
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Schema Fields Body */}
      <div className="flex-1 overflow-y-auto p-3 studio-scrollbar flex flex-col gap-3">
        {activeTab === 'content' && (
          <>
            {selectedBlock.type === 'LayoutContainer' ? (
              <LayoutContainerInspector
                props={props}
                onChange={(nextProps) => {
                  if (ctx) {
                    ctx.updateBlockProps(
                      selectedBlock.id,
                      nextProps,
                      `layout:${selectedBlock.id}`
                    );
                  } else {
                    propUpdateBlock?.(selectedBlock.id, nextProps);
                  }
                }}
              />
            ) : selectedBlock.type === 'FormBuilder' ? (
              <FormBuilderInspector
                props={props}
                onChange={(nextProps) => {
                  if (ctx) {
                    ctx.updateBlockProps(
                      selectedBlock.id,
                      nextProps,
                      `form:${selectedBlock.id}`
                    );
                  } else {
                    propUpdateBlock?.(selectedBlock.id, nextProps);
                  }
                }}
              />
            ) : contentFields.length === 0 ? (
              <p
                className="text-xs text-center py-8"
                style={{ color: 'var(--studio-text-muted)' }}
              >
                Este bloco não possui campos de conteúdo.
              </p>
            ) : (
              contentFields.map((field) => {
                const loaderBinding = selectedBlock.loaders?.[field.key];
                const loaderStatus =
                  loaderBinding?.sourceType === 'rest-api' && ctx
                    ? ctx.restLoaderCache[
                        buildRestLoaderCacheKey(loaderBinding, ctx.apiConnections)
                      ]
                    : undefined;
                return (
                  <SchemaFieldRenderer
                    key={field.key}
                    field={field}
                    value={props[field.key]}
                    onChange={(val) => handlePropChange(field.key, val)}
                    focusedFieldKey={focusedFieldKey}
                    focusNonce={focusNonce}
                    loaderBinding={loaderBinding}
                    onChangeLoader={
                      ctx
                        ? (binding) =>
                            ctx.updateBlockLoader(
                              selectedBlock.id,
                              field.key,
                              binding
                            )
                        : undefined
                    }
                    onRefreshLoader={
                      loaderBinding?.sourceType === 'rest-api' && ctx
                        ? () => void ctx.refreshRestLoader(loaderBinding)
                        : undefined
                    }
                    loaderStatus={loaderStatus}
                  />
                );
              })
            )}

            {/* Section Settings / Metadata inside Settings tab */}
            {ctx && (
              <div
                className="flex flex-col gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-selection-text)' }}
                >
                  Configurações da Seção
                </span>
                {BLOCK_META_SCHEMA.map((field) => {
                  const val =
                    field.key === 'customLabel'
                      ? selectedBlock.customLabel ?? ''
                      : field.key === 'hidden'
                      ? Boolean(selectedBlock.hidden)
                      : wrapperStyle.anchorId ?? '';
                  return (
                    <SchemaFieldRenderer
                      key={field.key}
                      field={field}
                      value={val}
                      onChange={(nextVal) => handleMetaChange(field.key, nextVal)}
                    />
                  );
                })}
              </div>
            )}

            {extraProps.length > 0 && (
              <div
                className="flex flex-col gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Propriedades Legadas / Extras
                </span>
                {extraProps.map(([key, val]) => (
                  <SchemaFieldRenderer
                    key={key}
                    field={{
                      key,
                      label: key,
                      type: 'text',
                      tab: 'advanced',
                    }}
                    value={val}
                    onChange={(nextVal) => handlePropChange(key, nextVal)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'style' && (
          <>
            {selectedBlock.type === 'LayoutContainer' &&
            ctx &&
            ctx.activeLayoutNodeId ? (
              (() => {
                const layoutCfg = normalizeLayoutContainerProps(props);
                const canvasRoot: CanvasFrameNode =
                  layoutCfg.canvasRoot ?? buildCanvasRootFromColumns(layoutCfg);
                const nodeHit = findCanvasNode(
                  canvasRoot,
                  ctx.activeLayoutNodeId
                );

                if (!nodeHit) return null;

                const targetNode = nodeHit.node;
                const parentFrame = nodeHit.parent;
                const nodeStyle: NodeVisualStyle = targetNode.style ?? {};
                const isRootNode =
                  targetNode.kind === 'frame' &&
                  targetNode.id === canvasRoot.id;
                const parentNeedsRelative =
                  !isRootNode &&
                  (targetNode.position ?? 'relative') === 'absolute' &&
                  parentFrame !== null &&
                  (parentFrame.position ?? 'static') === 'static';

                const commitNodeUpdate = (
                  updater: (node: CanvasNode) => CanvasNode,
                  coalesceKey?: string,
                  options?: { replacePresent?: boolean }
                ) => {
                  const nextRoot = updateCanvasNodeInTree(
                    canvasRoot,
                    targetNode.id,
                    updater
                  );
                  const nextCfg = commitLayoutCanvasRoot(layoutCfg, nextRoot);
                  ctx.updateBlockProps(
                    selectedBlock.id,
                    { ...props, ...nextCfg },
                    coalesceKey,
                    options
                  );
                };

                const patchNodeVisualStyle = (
                  patch: Partial<NodeVisualStyle>,
                  suffix = 'style',
                  options?: { replacePresent?: boolean }
                ) => {
                  commitNodeUpdate(
                    (curr) => ({
                      ...curr,
                      style: { ...curr.style, ...patch },
                    }),
                    `node:${selectedBlock.id}:${targetNode.id}:${suffix}`,
                    options
                  );
                };

                return (
                  <div className="flex flex-col gap-2.5">
                    {/* Node Context Banner */}
                    <div
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px]"
                      style={{
                        backgroundColor: 'var(--studio-selection-soft)',
                        borderColor: 'var(--studio-selection)',
                        color: 'var(--studio-selection-text)',
                      }}
                    >
                      <span className="font-semibold truncate">
                        {getCanvasNodeDisplayLabel(targetNode)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          ctx.setActiveLayoutNode(selectedBlock.id, null)
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-semibold hover:underline cursor-pointer shrink-0"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        <span>Seção</span>
                      </button>
                    </div>

                    {/* Interactive States for Node (Sticky in Design tab) */}
                    <div
                      className="sticky -top-3 z-10 -mx-3 px-3 pt-1.5 pb-2 border-b"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    >
                      <InteractiveStateControl
                        activeState={activeVisualState}
                        onChangeActiveState={setActiveVisualState}
                        states={nodeStyle.interactiveStates}
                        onChangeStates={(nextStates) =>
                          patchNodeVisualStyle(
                            { interactiveStates: nextStates },
                            'states'
                          )
                        }
                        simulatedState={ctx.canvasSimulateState}
                        onToggleSimulate={(enabled) =>
                          ctx.setCanvasSimulateState(
                            enabled && activeVisualState !== 'default'
                              ? activeVisualState
                              : 'none'
                          )
                        }
                      />
                    </div>

                    {activeVisualState === 'default' && (
                      <>
                        {/* Node Background & Text Color */}
                        <div
                          className="p-3 rounded-xl border flex flex-col gap-2.5"
                          style={{
                            backgroundColor: 'var(--studio-surface-subtle)',
                            borderColor: 'var(--studio-border)',
                          }}
                        >
                          <span
                            className="text-[11px] font-semibold uppercase tracking-wider"
                            style={{ color: 'var(--studio-accent-text)' }}
                          >
                            Fundo & Cor do Nó
                          </span>
                          <div
                            className="grid grid-cols-3 gap-1 p-0.5 rounded-lg border"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                            }}
                          >
                            {(
                              [
                                { id: 'inherit', label: 'Herdar' },
                                { id: 'solid', label: 'Sólida' },
                                { id: 'gradient', label: 'Gradiente' },
                              ] as const
                            ).map((opt) => {
                              const active =
                                (nodeStyle.backgroundType ?? 'inherit') === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() =>
                                    patchNodeVisualStyle(
                                      {
                                        backgroundType: opt.id,
                                        ...(opt.id === 'solid' &&
                                        !nodeStyle.backgroundColor
                                          ? { backgroundColor: '#111827' }
                                          : {}),
                                        ...(opt.id === 'gradient' &&
                                        !nodeStyle.gradientFrom
                                          ? {
                                              gradientFrom: '#065F46',
                                              gradientTo: '#16A34A',
                                              gradientAngle: 135,
                                            }
                                          : {}),
                                      },
                                      'bgType'
                                    )
                                  }
                                  className="py-1 rounded text-[11px] font-semibold cursor-pointer"
                                  style={
                                    active
                                      ? {
                                          backgroundColor:
                                            'var(--studio-accent-soft)',
                                          color: 'var(--studio-accent-text)',
                                        }
                                      : { color: 'var(--studio-text-secondary)' }
                                  }
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>

                          {nodeStyle.backgroundType === 'solid' && (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={
                                  /^#[0-9a-fA-F]{6}$/.test(
                                    nodeStyle.backgroundColor || ''
                                  )
                                    ? nodeStyle.backgroundColor
                                    : '#111827'
                                }
                                onChange={(e) =>
                                  patchNodeVisualStyle(
                                    { backgroundColor: e.target.value },
                                    'bgColor'
                                  )
                                }
                                className="w-7 h-7 rounded border p-0.5 cursor-pointer shrink-0"
                                style={{ borderColor: 'var(--studio-border)' }}
                              />
                              <input
                                type="text"
                                value={nodeStyle.backgroundColor ?? ''}
                                placeholder="#111827"
                                onChange={(e) =>
                                  patchNodeVisualStyle(
                                    { backgroundColor: e.target.value },
                                    'bgColor'
                                  )
                                }
                                className="flex-1 min-w-0 px-2 py-1 rounded border text-xs font-mono"
                                style={{
                                  backgroundColor: 'var(--studio-surface)',
                                  borderColor: 'var(--studio-border)',
                                }}
                              />
                            </div>
                          )}

                          {nodeStyle.backgroundType === 'gradient' && (
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                value={nodeStyle.gradientFrom ?? '#065F46'}
                                onChange={(e) =>
                                  patchNodeVisualStyle(
                                    { gradientFrom: e.target.value },
                                    'gradFrom'
                                  )
                                }
                                className="px-2 py-1 rounded border text-[11px] font-mono"
                                style={{
                                  backgroundColor: 'var(--studio-surface)',
                                  borderColor: 'var(--studio-border)',
                                }}
                                title="Cor inicial"
                              />
                              <input
                                type="text"
                                value={nodeStyle.gradientTo ?? '#16A34A'}
                                onChange={(e) =>
                                  patchNodeVisualStyle(
                                    { gradientTo: e.target.value },
                                    'gradTo'
                                  )
                                }
                                className="px-2 py-1 rounded border text-[11px] font-mono"
                                style={{
                                  backgroundColor: 'var(--studio-surface)',
                                  borderColor: 'var(--studio-border)',
                                }}
                                title="Cor final"
                              />
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-2">
                            <div className="flex flex-col gap-0.5">
                              <label
                                className="text-[10px]"
                                style={{ color: 'var(--studio-text-muted)' }}
                              >
                                Cor do Texto
                              </label>
                              <input
                                type="text"
                                placeholder="Herdar"
                                value={nodeStyle.textColor ?? ''}
                                onChange={(e) =>
                                  patchNodeVisualStyle(
                                    { textColor: e.target.value.trim() || undefined },
                                    'textColor'
                                  )
                                }
                                className="px-2 py-1 rounded border text-[11px] font-mono"
                                style={{
                                  backgroundColor: 'var(--studio-surface)',
                                  borderColor: 'var(--studio-border)',
                                }}
                              />
                            </div>
                            <div className="flex flex-col gap-0.5">
                              <label
                                className="text-[10px]"
                                style={{ color: 'var(--studio-text-muted)' }}
                              >
                                Arredondamento
                              </label>
                              <input
                                type="text"
                                placeholder="Ex: 12px"
                                value={nodeStyle.borderRadius ?? ''}
                                onChange={(e) =>
                                  patchNodeVisualStyle(
                                    {
                                      borderRadius:
                                        e.target.value.trim() || undefined,
                                    },
                                    'radius'
                                  )
                                }
                                className="px-2 py-1 rounded border text-[11px] font-mono"
                                style={{
                                  backgroundColor: 'var(--studio-surface)',
                                  borderColor: 'var(--studio-border)',
                                }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Concentric Margin & Padding Box Model + Layout + Sizing */}
                        {targetNode.kind === 'frame' && (
                          <DesignAccordion
                            title="Layout"
                            badge={targetNode.display}
                            defaultOpen
                          >
                            <FrameLayoutControls
                              frame={targetNode}
                              onPatchFrame={(framePatch) =>
                                commitNodeUpdate(
                                  (curr) =>
                                    curr.kind === 'frame'
                                      ? { ...curr, ...framePatch }
                                      : curr,
                                  `node:${selectedBlock.id}:${targetNode.id}:layout`
                                )
                              }
                            />
                          </DesignAccordion>
                        )}

                        <DesignAccordion title="Spacing" defaultOpen>
                          <BoxModelControl
                            showInternalSpacing={false}
                            wrapperStyle={{
                              paddingTop: nodeStyle.paddingTop,
                              paddingRight: nodeStyle.paddingRight,
                              paddingBottom: nodeStyle.paddingBottom,
                              paddingLeft: nodeStyle.paddingLeft,
                              marginTop: nodeStyle.marginTop,
                              marginRight: nodeStyle.marginRight,
                              marginBottom: nodeStyle.marginBottom,
                              marginLeft: nodeStyle.marginLeft,
                            }}
                            onPatch={(patch, suffix) =>
                              patchNodeVisualStyle(
                                {
                                  ...(patch.paddingTop !== undefined ||
                                  'paddingTop' in patch
                                    ? { paddingTop: patch.paddingTop }
                                    : {}),
                                  ...(patch.paddingRight !== undefined ||
                                  'paddingRight' in patch
                                    ? { paddingRight: patch.paddingRight }
                                    : {}),
                                  ...(patch.paddingBottom !== undefined ||
                                  'paddingBottom' in patch
                                    ? { paddingBottom: patch.paddingBottom }
                                    : {}),
                                  ...(patch.paddingLeft !== undefined ||
                                  'paddingLeft' in patch
                                    ? { paddingLeft: patch.paddingLeft }
                                    : {}),
                                  ...(patch.marginTop !== undefined ||
                                  'marginTop' in patch
                                    ? { marginTop: patch.marginTop }
                                    : {}),
                                  ...(patch.marginRight !== undefined ||
                                  'marginRight' in patch
                                    ? { marginRight: patch.marginRight }
                                    : {}),
                                  ...(patch.marginBottom !== undefined ||
                                  'marginBottom' in patch
                                    ? { marginBottom: patch.marginBottom }
                                    : {}),
                                  ...(patch.marginLeft !== undefined ||
                                  'marginLeft' in patch
                                    ? { marginLeft: patch.marginLeft }
                                    : {}),
                                },
                                suffix
                              )
                            }
                            onScrubPatch={(patch, phase) =>
                              patchNodeVisualStyle(
                                {
                                  paddingTop: patch.paddingTop,
                                  paddingRight: patch.paddingRight,
                                  paddingBottom: patch.paddingBottom,
                                  paddingLeft: patch.paddingLeft,
                                  marginTop: patch.marginTop,
                                  marginRight: patch.marginRight,
                                  marginBottom: patch.marginBottom,
                                  marginLeft: patch.marginLeft,
                                },
                                'box-scrub',
                                { replacePresent: phase !== 'start' }
                              )
                            }
                          />
                        </DesignAccordion>

                        <DesignAccordion
                          title="Sizing"
                          defaultOpen={false}
                        >
                          <NodeSizingControls
                            node={targetNode}
                            parentFrame={parentFrame}
                            onPatchNode={(nodePatch) =>
                              commitNodeUpdate(
                                (curr) => ({ ...curr, ...nodePatch } as CanvasNode),
                                `node:${selectedBlock.id}:${targetNode.id}:sizing`
                              )
                            }
                            onMakeParentRelative={
                              parentFrame
                                ? () => {
                                    const nextRoot = updateCanvasNodeInTree(
                                      canvasRoot,
                                      parentFrame.id,
                                      (curr) =>
                                        curr.kind === 'frame'
                                          ? { ...curr, position: 'relative' }
                                          : curr
                                    );
                                    const nextCfg = commitLayoutCanvasRoot(
                                      layoutCfg,
                                      nextRoot
                                    );
                                    ctx.updateBlockProps(selectedBlock.id, {
                                      ...props,
                                      ...nextCfg,
                                    });
                                  }
                                : undefined
                            }
                          />
                        </DesignAccordion>

                        <BorderControl
                          border={nodeStyle.border}
                          onChange={(nextBorder) =>
                            patchNodeVisualStyle({ border: nextBorder }, 'border')
                          }
                        />

                        <EffectsControl
                          effects={nodeStyle.effects}
                          onChange={(nextEffects) =>
                            patchNodeVisualStyle(
                              { effects: nextEffects },
                              'effects'
                            )
                          }
                        />

                        {!isRootNode && (
                          <PositionControl
                            positionStyle={{
                              position: targetNode.position ?? 'relative',
                              top:
                                targetNode.inset?.top != null
                                  ? `${targetNode.inset.top}px`
                                  : undefined,
                              right:
                                targetNode.inset?.right != null
                                  ? `${targetNode.inset.right}px`
                                  : undefined,
                              bottom:
                                targetNode.inset?.bottom != null
                                  ? `${targetNode.inset.bottom}px`
                                  : undefined,
                              left:
                                targetNode.inset?.left != null
                                  ? `${targetNode.inset.left}px`
                                  : undefined,
                              zIndex: targetNode.zIndex,
                            }}
                            parentNeedsRelative={parentNeedsRelative}
                            onMakeParentRelative={
                              parentFrame
                                ? () => {
                                    const nextRoot = updateCanvasNodeInTree(
                                      canvasRoot,
                                      parentFrame.id,
                                      (curr) =>
                                        curr.kind === 'frame'
                                          ? { ...curr, position: 'relative' }
                                          : curr
                                    );
                                    const nextCfg = commitLayoutCanvasRoot(
                                      layoutCfg,
                                      nextRoot
                                    );
                                    ctx.updateBlockProps(selectedBlock.id, {
                                      ...props,
                                      ...nextCfg,
                                    });
                                  }
                                : undefined
                            }
                            onChange={(nextPos) => {
                              const parseNum = (s?: string) => {
                                if (!s) return undefined;
                                const cleaned = Number.parseFloat(s);
                                return Number.isNaN(cleaned) ? undefined : cleaned;
                              };
                              commitNodeUpdate(
                                (curr) => ({
                                  ...curr,
                                  position: (nextPos?.position ?? 'relative') as CanvasNode['position'],
                                  inset: nextPos
                                    ? {
                                        top: parseNum(nextPos.top),
                                        right: parseNum(nextPos.right),
                                        bottom: parseNum(nextPos.bottom),
                                        left: parseNum(nextPos.left),
                                      }
                                    : undefined,
                                  zIndex: nextPos?.zIndex,
                                }),
                                `node:${selectedBlock.id}:${targetNode.id}:pos`
                              );
                            }}
                          />
                        )}

                        <TailwindClassesPanel
                          generatedClasses={canvasNodeToTailwindClasses(targetNode)}
                          customClasses={nodeStyle.customClasses}
                          onAddClass={(rawToken) => {
                            const parsed = parseTailwindClassToNodePatch(
                              rawToken,
                              targetNode
                            );
                            if (parsed.recognized) {
                              commitNodeUpdate((curr) => {
                                const mergedStyle = parsed.stylePatch
                                  ? { ...curr.style, ...parsed.stylePatch }
                                  : curr.style;
                                return {
                                  ...curr,
                                  ...parsed.nodePatch,
                                  ...(mergedStyle ? { style: mergedStyle } : {}),
                                } as CanvasNode;
                              });
                            } else if (parsed.customClass) {
                              const prevCustom = nodeStyle.customClasses ?? [];
                              if (!prevCustom.includes(parsed.customClass)) {
                                patchNodeVisualStyle(
                                  {
                                    customClasses: [
                                      ...prevCustom,
                                      parsed.customClass,
                                    ],
                                  },
                                  'customClasses'
                                );
                              }
                            }
                          }}
                          onRemoveCustomClass={(token) => {
                            const nextCustom = (nodeStyle.customClasses ?? []).filter(
                              (c) => c !== token
                            );
                            patchNodeVisualStyle(
                              {
                                customClasses:
                                  nextCustom.length > 0 ? nextCustom : undefined,
                              },
                              'customClasses'
                            );
                          }}
                        />
                      </>
                    )}
                  </div>
                );
              })()
            ) : (
              <>
            {/* Interactive States Selector for Section (Sticky in Design tab) */}
            {ctx && (
              <div
                className="sticky -top-4 z-10 -mx-4 px-4 pt-2 pb-2.5 border-b"
                style={{
                  backgroundColor: 'var(--studio-surface)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <InteractiveStateControl
                  activeState={activeVisualState}
                  onChangeActiveState={setActiveVisualState}
                  states={wrapperStyle.interactiveStates}
                  onChangeStates={(nextStates) =>
                    handleWrapperStylePatch(
                      { interactiveStates: nextStates },
                      'interactiveStates'
                    )
                  }
                  simulatedState={ctx.canvasSimulateState}
                  onToggleSimulate={(enabled) =>
                    ctx.setCanvasSimulateState(
                      enabled && activeVisualState !== 'default'
                        ? activeVisualState
                        : 'none'
                    )
                  }
                />
              </div>
            )}

            {/* Default State Section Style Controls */}
            {activeVisualState === 'default' && (
              <>
            {/* 0. Responsive Breakpoint Switcher & Overrides */}
            {ctx && (
              <div
                className="p-3 rounded-xl border flex flex-col gap-3"
                style={{
                  backgroundColor: 'var(--studio-surface-subtle)',
                  borderColor: 'var(--studio-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--studio-accent-text)' }}
                  >
                    Responsividade ({activeBreakpoint})
                  </span>
                  {hasBreakpointOverride(wrapperStyle, activeBreakpoint) && (
                    <button
                      type="button"
                      onClick={() => clearBreakpointOverride(activeBreakpoint)}
                      className="inline-flex items-center gap-1 text-[10px] font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--studio-text-secondary)' }}
                      title="Limpar ajustes específicos deste dispositivo"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      Limpar
                    </button>
                  )}
                </div>

                <div
                  className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  {(
                    [
                      { id: 'desktop', label: 'Desktop', icon: Laptop },
                      { id: 'tablet', label: 'Tablet', icon: Tablet },
                      { id: 'mobile', label: 'Mobile', icon: Smartphone },
                    ] as const
                  ).map((bp) => {
                    const Icon = bp.icon;
                    const isSelected = activeBreakpoint === bp.id;
                    const hasCustom = hasBreakpointOverride(wrapperStyle, bp.id);
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => handleBreakpointSelect(bp.id)}
                        className="relative flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'var(--studio-accent-soft)',
                                color: 'var(--studio-accent-text)',
                              }
                            : { color: 'var(--studio-text-secondary)' }
                        }
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{bp.label}</span>
                        {hasCustom && (
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: '#16A34A' }}
                            title="Possui overrides personalizados neste breakpoint"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="text-xs">
                    Ocultar no{' '}
                    <strong>
                      {activeBreakpoint === 'desktop'
                        ? 'Desktop'
                        : activeBreakpoint === 'tablet'
                        ? 'Tablet'
                        : 'Mobile'}
                    </strong>
                  </span>
                  <input
                    type="checkbox"
                    checked={isHiddenOnActiveBp}
                    onChange={(e) =>
                      updateBreakpointOverride(
                        activeBreakpoint,
                        { hidden: e.target.checked },
                        'hidden'
                      )
                    }
                    className="accent-[#16A34A]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label
                      className="text-[10px] font-medium"
                      style={{ color: 'var(--studio-text-secondary)' }}
                    >
                      Padding Vertical ({activeBreakpoint})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={160}
                      step={4}
                      value={
                        typeof activeRespOverride.paddingY === 'number'
                          ? activeRespOverride.paddingY
                          : ''
                      }
                      placeholder={
                        typeof wrapperStyle.paddingY === 'number'
                          ? `Herdar (${wrapperStyle.paddingY}px)`
                          : 'Auto'
                      }
                      onChange={(e) =>
                        updateBreakpointOverride(
                          activeBreakpoint,
                          {
                            paddingY:
                              e.target.value === ''
                                ? undefined
                                : Number(e.target.value),
                          },
                          'paddingY'
                        )
                      }
                      className="px-2 py-1 rounded-lg border text-xs"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      className="text-[10px] font-medium"
                      style={{ color: 'var(--studio-text-secondary)' }}
                    >
                      Padding Horiz. ({activeBreakpoint})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={96}
                      step={4}
                      value={
                        typeof activeRespOverride.paddingX === 'number'
                          ? activeRespOverride.paddingX
                          : ''
                      }
                      placeholder={
                        typeof wrapperStyle.paddingX === 'number'
                          ? `Herdar (${wrapperStyle.paddingX}px)`
                          : 'Auto'
                      }
                      onChange={(e) =>
                        updateBreakpointOverride(
                          activeBreakpoint,
                          {
                            paddingX:
                              e.target.value === ''
                                ? undefined
                                : Number(e.target.value),
                          },
                          'paddingX'
                        )
                      }
                      className="px-2 py-1 rounded-lg border text-xs"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 items-center gap-2">
                  <CascadePropertyLabel
                    label={`Alinhamento (${activeBreakpoint})`}
                    property="textAlign"
                    wrapperStyle={wrapperStyle}
                    activeBreakpoint={activeBreakpoint}
                    activeState={activeVisualState}
                  />
                  <div
                    className="col-span-2 flex items-center justify-end gap-0.5 p-0.5 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--studio-surface)',
                      borderColor: 'var(--studio-border)',
                    }}
                  >
                    {(
                      [
                        { id: 'left', icon: AlignLeft, label: 'Esquerda' },
                        { id: 'center', icon: AlignCenter, label: 'Centro' },
                        { id: 'right', icon: AlignRight, label: 'Direita' },
                      ] as const
                    ).map((al) => {
                      const AlignIcon = al.icon;
                      const isAlActive = activeRespOverride.textAlign === al.id;
                      return (
                        <button
                          key={al.id}
                          type="button"
                          onClick={() =>
                            updateBreakpointOverride(
                              activeBreakpoint,
                              {
                                textAlign: isAlActive
                                  ? undefined
                                  : (al.id as SectionTextAlign),
                              },
                              'align'
                            )
                          }
                          className="p-1 rounded cursor-pointer"
                          style={
                            isAlActive
                              ? {
                                  backgroundColor: 'var(--studio-accent-soft)',
                                  color: 'var(--studio-accent-text)',
                                }
                              : { color: 'var(--studio-text-secondary)' }
                          }
                          title={al.label}
                        >
                          <AlignIcon className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {supportsGridColumns && (
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[11px]"
                      style={{ color: 'var(--studio-text-secondary)' }}
                    >
                      Colunas ({activeBreakpoint})
                    </span>
                    <select
                      value={
                        typeof activeRespOverride.columns === 'number'
                          ? String(activeRespOverride.columns)
                          : ''
                      }
                      onChange={(e) =>
                        updateBreakpointOverride(
                          activeBreakpoint,
                          {
                            columns: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          },
                          'columns'
                        )
                      }
                      className="px-2 py-1 rounded-lg border text-xs"
                      style={{
                        backgroundColor: 'var(--studio-surface)',
                        borderColor: 'var(--studio-border)',
                      }}
                    >
                      <option value="">Padrão do bloco</option>
                      <option value="1">1 Coluna</option>
                      <option value="2">2 Colunas</option>
                      <option value="3">3 Colunas</option>
                      <option value="4">4 Colunas</option>
                      <option value="5">5 Colunas</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* 1. Section Background Controls at Top of Style Tab */}
            {ctx && (
              <div className="flex flex-col gap-3">
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  Fundo da Seção
                </span>

                <div
                  className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--studio-surface-subtle)',
                    borderColor: 'var(--studio-border)',
                  }}
                >
                  {(
                    [
                      { id: 'inherit', label: 'Herdar' },
                      { id: 'solid', label: 'Sólida' },
                      { id: 'gradient', label: 'Gradiente' },
                    ] as const
                  ).map((opt) => {
                    const isSelected = activeBgType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          const patch: Partial<BlockWrapperStyle> = {
                            backgroundType: opt.id as SectionBackgroundType,
                          };
                          if (opt.id === 'solid' && !wrapperStyle.backgroundColor) {
                            patch.backgroundColor = '#F6F8F7';
                          }
                          if (opt.id === 'gradient') {
                            patch.gradientFrom = wrapperStyle.gradientFrom || '#065F46';
                            patch.gradientTo = wrapperStyle.gradientTo || '#16A34A';
                            patch.gradientAngle =
                              typeof wrapperStyle.gradientAngle === 'number'
                                ? wrapperStyle.gradientAngle
                                : 135;
                          }
                          handleWrapperStylePatch(patch, 'backgroundType');
                        }}
                        className="py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'var(--studio-surface)',
                                color: 'var(--studio-accent-text)',
                                boxShadow: 'var(--studio-shadow-sm)',
                              }
                            : { color: 'var(--studio-text-secondary)' }
                        }
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {activeBgType === 'solid' && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(wrapperStyle.backgroundColor || '')
                            ? wrapperStyle.backgroundColor
                            : '#F6F8F7'
                        }
                        onChange={(e) =>
                          handleWrapperStylePatch(
                            { backgroundType: 'solid', backgroundColor: e.target.value },
                            'backgroundColor'
                          )
                        }
                        className="w-8 h-8 rounded-lg border p-0.5 cursor-pointer shrink-0"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                      <input
                        type="text"
                        value={wrapperStyle.backgroundColor ?? ''}
                        placeholder="#F6F8F7"
                        onChange={(e) =>
                          handleWrapperStylePatch(
                            { backgroundType: 'solid', backgroundColor: e.target.value },
                            'backgroundColor'
                          )
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#16A34A]/40"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                          color: 'var(--studio-text-primary)',
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SECTION_BG_SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            handleWrapperStylePatch(
                              { backgroundType: 'solid', backgroundColor: hex },
                              'backgroundColor'
                            )
                          }
                          className="w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110"
                          style={{
                            backgroundColor: hex,
                            borderColor:
                              (wrapperStyle.backgroundColor || '').toLowerCase() ===
                              hex.toLowerCase()
                                ? '#16A34A'
                                : 'var(--studio-border)',
                          }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {activeBgType === 'gradient' && (
                  <div className="flex flex-col gap-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col gap-1">
                        <span
                          className="text-[10px] font-medium"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        >
                          Cor Inicial
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(wrapperStyle.gradientFrom || '')
                                ? wrapperStyle.gradientFrom
                                : '#065F46'
                            }
                            onChange={(e) =>
                              handleWrapperStylePatch(
                                { backgroundType: 'gradient', gradientFrom: e.target.value },
                                'gradientFrom'
                              )
                            }
                            className="w-7 h-7 rounded border p-0.5 cursor-pointer shrink-0"
                            style={{ borderColor: 'var(--studio-border)' }}
                          />
                          <input
                            type="text"
                            value={wrapperStyle.gradientFrom ?? '#065F46'}
                            onChange={(e) =>
                              handleWrapperStylePatch(
                                { backgroundType: 'gradient', gradientFrom: e.target.value },
                                'gradientFrom'
                              )
                            }
                            className="w-full min-w-0 px-2 py-1 rounded border text-[11px] font-mono"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span
                          className="text-[10px] font-medium"
                          style={{ color: 'var(--studio-text-secondary)' }}
                        >
                          Cor Final
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(wrapperStyle.gradientTo || '')
                                ? wrapperStyle.gradientTo
                                : '#16A34A'
                            }
                            onChange={(e) =>
                              handleWrapperStylePatch(
                                { backgroundType: 'gradient', gradientTo: e.target.value },
                                'gradientTo'
                              )
                            }
                            className="w-7 h-7 rounded border p-0.5 cursor-pointer shrink-0"
                            style={{ borderColor: 'var(--studio-border)' }}
                          />
                          <input
                            type="text"
                            value={wrapperStyle.gradientTo ?? '#16A34A'}
                            onChange={(e) =>
                              handleWrapperStylePatch(
                                { backgroundType: 'gradient', gradientTo: e.target.value },
                                'gradientTo'
                              )
                            }
                            className="w-full min-w-0 px-2 py-1 rounded border text-[11px] font-mono"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px]"
                        style={{ color: 'var(--studio-text-secondary)' }}
                      >
                        Ângulo: <strong>{wrapperStyle.gradientAngle ?? 135}°</strong>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        step={5}
                        value={wrapperStyle.gradientAngle ?? 135}
                        onChange={(e) =>
                          handleWrapperStylePatch(
                            {
                              backgroundType: 'gradient',
                              gradientAngle: Number(e.target.value),
                            },
                            'gradientAngle'
                          )
                        }
                        className="w-36 accent-[#16A34A] cursor-pointer"
                      />
                    </div>

                    <div className="grid grid-cols-4 gap-1">
                      {GRADIENT_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            handleWrapperStylePatch(
                              {
                                backgroundType: 'gradient',
                                gradientFrom: preset.from,
                                gradientTo: preset.to,
                                gradientAngle: preset.angle,
                              },
                              'gradientPreset'
                            )
                          }
                          className="h-6 rounded-md border text-[9px] font-semibold text-white cursor-pointer"
                          style={{
                            backgroundImage: `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`,
                            borderColor: 'var(--studio-border)',
                            color: preset.from === '#F6F8F7' ? '#065F46' : '#FFFFFF',
                          }}
                          title={preset.label}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeBgType !== 'inherit' && (
                  <div className="flex flex-col gap-1.5">
                    <span
                      className="text-xs font-medium"
                      style={{ color: 'var(--studio-text-secondary)' }}
                    >
                      Contraste do Texto na Seção
                    </span>
                    <div
                      className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
                      style={{
                        backgroundColor: 'var(--studio-surface-subtle)',
                        borderColor: 'var(--studio-border)',
                      }}
                    >
                      {(
                        [
                          { id: 'auto', label: 'Automático' },
                          { id: 'light', label: 'Texto Escuro' },
                          { id: 'dark', label: 'Texto Claro' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            handleWrapperStylePatch({ textTone: opt.id }, 'textTone')
                          }
                          className="py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer"
                          style={
                            activeTextTone === opt.id
                              ? {
                                  backgroundColor: 'var(--studio-surface)',
                                  color: 'var(--studio-accent-text)',
                                  boxShadow: 'var(--studio-shadow-sm)',
                                }
                              : { color: 'var(--studio-text-secondary)' }
                          }
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <span
                    className="text-xs font-medium"
                    style={{ color: 'var(--studio-text-secondary)' }}
                  >
                    Largura da Seção / Imagem
                  </span>
                  <div
                    className="grid grid-cols-3 gap-1 p-1 rounded-xl border"
                    style={{
                      backgroundColor: 'var(--studio-surface-subtle)',
                      borderColor: 'var(--studio-border)',
                    }}
                  >
                    {(
                      [
                        { id: 'full-line', label: '100% Ponta a Ponta' },
                        { id: 'full-bleed', label: 'Fundo 100%' },
                        { id: 'contained', label: 'Com laterais' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          handleWrapperStylePatch(
                            { backgroundWidth: opt.id },
                            'backgroundWidth'
                          )
                        }
                        className="py-1.5 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer"
                        style={
                          activeBgWidth === opt.id
                            ? {
                                backgroundColor: 'var(--studio-surface)',
                                color: 'var(--studio-accent-text)',
                                boxShadow: 'var(--studio-shadow-sm)',
                              }
                            : { color: 'var(--studio-text-secondary)' }
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <span
                    className="text-[10px] leading-snug"
                    style={{ color: 'var(--studio-text-muted)' }}
                  >
                    Por padrão todas as seções ocupam 100% de ponta a ponta; ajuste os espaçamentos ou limites abaixo quando quiser.
                  </span>
                </div>
              </div>
            )}

            {/* 2. Section Text, Subtext & Icon Colors */}
            {ctx && (
              <div
                className="flex flex-col gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  Cores de Texto e Ícones
                </span>
                {SECTION_COLOR_FIELDS.map((field) => (
                  <SchemaFieldRenderer
                    key={field.key}
                    field={field}
                    value={wrapperStyle[field.key as keyof BlockWrapperStyle]}
                    onChange={(val) =>
                      handleWrapperStylePatch(
                        {
                          [field.key]:
                            typeof val === 'string' && val.trim() ? val : undefined,
                        } as Partial<BlockWrapperStyle>,
                        field.key
                      )
                    }
                  />
                ))}
              </div>
            )}

            {/* 2.5 Per-Section Granular Typography */}
            {ctx && (
              <TypographySectionControl
                wrapperStyle={wrapperStyle}
                availableFonts={buildAvailableFontOptions(
                  ctx.siteTheme.importedGoogleFonts
                )}
                onPatch={handleWrapperStylePatch}
                onOpenGoogleFonts={() => ctx.setIsGoogleFontsModalOpen(true)}
              />
            )}

            {/* 3. Per-Section Granular Border Radius Overrides */}
            {ctx && (
              <div
                className="flex flex-col gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  Border Radius da Seção (Overrides)
                </span>
                <RadiusPickerControl
                  label="Botões da Seção"
                  value={wrapperStyle.buttonRadius}
                  allowInherit
                  compact
                  onChange={(val) =>
                    handleWrapperStylePatch(
                      { buttonRadius: val || undefined },
                      'buttonRadius'
                    )
                  }
                />
                <RadiusPickerControl
                  label="Imagens da Seção"
                  value={wrapperStyle.imageRadius}
                  allowInherit
                  compact
                  onChange={(val) =>
                    handleWrapperStylePatch(
                      { imageRadius: val || undefined },
                      'imageRadius'
                    )
                  }
                />
                <RadiusPickerControl
                  label="Cards e Container"
                  value={wrapperStyle.cardRadius}
                  allowInherit
                  compact
                  onChange={(val) =>
                    handleWrapperStylePatch(
                      { cardRadius: val || undefined },
                      'cardRadius'
                    )
                  }
                />
              </div>
            )}

            {/* 3. Block-Specific Style Fields */}
            {styleFields.length > 0 && (
              <div
                className="flex flex-col gap-4 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--studio-accent-text)' }}
                >
                  Aparência do Bloco
                </span>
                {styleFields.map((field) => (
                  <SchemaFieldRenderer
                    key={field.key}
                    field={field}
                    value={props[field.key]}
                    onChange={(val) => handlePropChange(field.key, val)}
                    focusedFieldKey={focusedFieldKey}
                    focusNonce={focusNonce}
                  />
                ))}
              </div>
            )}

            {/* 4. Box Model (4 sides), Internal Spacing & Content Width */}
            {ctx && (
              <div
                className="flex flex-col gap-4 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <BoxModelControl
                  wrapperStyle={wrapperStyle}
                  onPatch={handleWrapperStylePatch}
                  onScrubPatch={(patch, phase) => {
                    const nextWrapper: BlockWrapperStyle = {
                      ...wrapperStyle,
                      ...patch,
                    };
                    if (phase === 'start') {
                      ctx.updateBlockMeta(
                        selectedBlock.id,
                        { wrapperStyle: nextWrapper },
                        'box-scrub-session'
                      );
                    } else {
                      ctx.updateBlockMeta(
                        selectedBlock.id,
                        { wrapperStyle: nextWrapper },
                        undefined,
                        { replacePresent: true }
                      );
                    }
                  }}
                />
                {WRAPPER_STYLE_SCHEMA.map((field) => (
                  <SchemaFieldRenderer
                    key={field.key}
                    field={field}
                    value={
                      wrapperStyle[field.key as keyof BlockWrapperStyle]
                    }
                    onChange={(val) =>
                      handleWrapperStylePatch(
                        { [field.key]: val } as Partial<BlockWrapperStyle>,
                        field.key
                      )
                    }
                  />
                ))}
              </div>
            )}

            {/* 4.5 Borders, Effects & Position Controls for Section */}
            {ctx && (
              <div className="flex flex-col gap-3">
                <BorderControl
                  border={wrapperStyle.border}
                  onChange={(nextBorder) =>
                    handleWrapperStylePatch({ border: nextBorder }, 'border')
                  }
                />
                <EffectsControl
                  effects={wrapperStyle.effects}
                  onChange={(nextEffects) =>
                    handleWrapperStylePatch({ effects: nextEffects }, 'effects')
                  }
                />
                <PositionControl
                  positionStyle={wrapperStyle.position}
                  onChange={(nextPos) =>
                    handleWrapperStylePatch(
                      {
                        position: nextPos
                          ? {
                              ...nextPos,
                              position: (nextPos.position ?? 'static') as PositionMode,
                            }
                          : undefined,
                      },
                      'position'
                    )
                  }
                />
              </div>
            )}

            {/* Tailwind Classes Inspector for Section */}
            {ctx && (
              <TailwindClassesPanel
                generatedClasses={wrapperStyleToTailwindClasses(wrapperStyle)}
                customClasses={wrapperStyle.customClasses}
                onAddClass={(rawToken) => {
                  const parsed = parseTailwindClassToWrapperPatch(
                    rawToken,
                    wrapperStyle
                  );
                  if (parsed.recognized && parsed.patch) {
                    handleWrapperStylePatch(parsed.patch, 'tailwindAdd');
                  } else if (parsed.customClass) {
                    const prevCustom = wrapperStyle.customClasses ?? [];
                    if (!prevCustom.includes(parsed.customClass)) {
                      handleWrapperStylePatch(
                        { customClasses: [...prevCustom, parsed.customClass] },
                        'customClasses'
                      );
                    }
                  }
                }}
                onRemoveCustomClass={(token) => {
                  const nextCustom = (wrapperStyle.customClasses ?? []).filter(
                    (c) => c !== token
                  );
                  handleWrapperStylePatch(
                    { customClasses: nextCustom.length > 0 ? nextCustom : undefined },
                    'customClasses'
                  );
                }}
              />
            )}
              </>
            )}
              </>
            )}
          </>
        )}

        {activeTab === 'advanced' && (
          <>
            {advancedFields.map((field) => (
              <SchemaFieldRenderer
                key={field.key}
                field={field}
                value={props[field.key]}
                onChange={(val) => handlePropChange(field.key, val)}
                focusedFieldKey={focusedFieldKey}
                focusNonce={focusNonce}
              />
            ))}

            {/* Section Entrance Animation (moved into Interactions tab) */}
            {ctx && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--studio-accent-text)' }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Animação de Entrada</span>
                  </span>
                  {(wrapperStyle.entranceAnimation ?? 'none') !== 'none' && (
                    <button
                      type="button"
                      onClick={() =>
                        ctx.triggerSectionAnimationPreview(selectedBlock.id)
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer transition-colors"
                      style={{
                        backgroundColor: 'var(--studio-accent-soft)',
                        borderColor: 'var(--studio-accent)',
                        color: 'var(--studio-accent-text)',
                      }}
                    >
                      <Play className="w-2.5 h-2.5" />
                      <span>Testar Animação</span>
                    </button>
                  )}
                </div>

                <select
                  value={wrapperStyle.entranceAnimation ?? 'none'}
                  onChange={(e) =>
                    handleWrapperStylePatch(
                      {
                        entranceAnimation: e.target
                          .value as SectionEntranceAnimation,
                      },
                      'entranceAnimation'
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer focus:outline-none"
                  style={{
                    backgroundColor: 'var(--studio-surface)',
                    borderColor: 'var(--studio-border)',
                    color: 'var(--studio-text-primary)',
                  }}
                >
                  {ENTRANCE_ANIMATION_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {(wrapperStyle.entranceAnimation ?? 'none') !== 'none' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex flex-col gap-1">
                      <label
                        className="text-[10px] font-medium"
                        style={{ color: 'var(--studio-text-secondary)' }}
                      >
                        Duração (ms)
                      </label>
                      <input
                        type="number"
                        min={150}
                        max={2500}
                        step={50}
                        value={wrapperStyle.animationDurationMs ?? 500}
                        onChange={(e) =>
                          handleWrapperStylePatch(
                            {
                              animationDurationMs: Math.max(
                                100,
                                Number(e.target.value) || 500
                              ),
                            },
                            'animDuration'
                          )
                        }
                        className="px-2 py-1 rounded-lg border text-xs font-mono"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label
                        className="text-[10px] font-medium"
                        style={{ color: 'var(--studio-text-secondary)' }}
                      >
                        Atraso (ms)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={2000}
                        step={50}
                        value={wrapperStyle.animationDelayMs ?? 0}
                        onChange={(e) =>
                          handleWrapperStylePatch(
                            {
                              animationDelayMs: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            },
                            'animDelay'
                          )
                        }
                        className="px-2 py-1 rounded-lg border text-xs font-mono"
                        style={{
                          backgroundColor: 'var(--studio-surface)',
                          borderColor: 'var(--studio-border)',
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {ctx && (
              <div
                className="flex flex-col gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--studio-border)' }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--studio-accent-text)' }}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Experimento A/B (Variantes)</span>
                  </span>
                  {selectedBlock.variants && selectedBlock.variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => ctx.balanceBlockVariants(selectedBlock.id)}
                      className="inline-flex items-center gap-1 text-[10px] font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--studio-text-secondary)' }}
                      title="Distribuir percentuais igualmente"
                    >
                      <Scale className="w-3 h-3" />
                      Balancear %
                    </button>
                  )}
                </div>

                {!selectedBlock.variants || selectedBlock.variants.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => ctx.enableBlockVariants(selectedBlock.id)}
                    className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--studio-accent-soft)',
                      borderColor: 'var(--studio-accent)',
                      color: 'var(--studio-accent-text)',
                    }}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Ativar Teste A/B nesta Seção</span>
                  </button>
                ) : (
                  <div className="flex flex-col gap-2">
                    {selectedBlock.variants.map((variant) => {
                      const isVarActive =
                        (selectedBlock.activeVariantId ??
                          selectedBlock.variants?.[0]?.id) === variant.id;
                      return (
                        <div
                          key={variant.id}
                          onClick={() =>
                            ctx.selectBlockVariant(selectedBlock.id, variant.id)
                          }
                          className="p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer"
                          style={{
                            backgroundColor: isVarActive
                              ? 'var(--studio-accent-soft)'
                              : 'var(--studio-surface-subtle)',
                            borderColor: isVarActive
                              ? 'var(--studio-accent)'
                              : 'var(--studio-border)',
                          }}
                        >
                          <input
                            type="text"
                            value={variant.name}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              ctx.updateBlockVariantMeta(
                                selectedBlock.id,
                                variant.id,
                                { name: e.target.value }
                              )
                            }
                            className="flex-1 min-w-0 px-2 py-1 rounded border text-xs font-medium"
                            style={{
                              backgroundColor: 'var(--studio-surface)',
                              borderColor: 'var(--studio-border)',
                            }}
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={variant.trafficPercent}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                ctx.updateBlockVariantMeta(
                                  selectedBlock.id,
                                  variant.id,
                                  { trafficPercent: Number(e.target.value) }
                                )
                              }
                              className="w-12 px-1.5 py-1 rounded border text-xs font-mono text-right"
                              style={{
                                backgroundColor: 'var(--studio-surface)',
                                borderColor: 'var(--studio-border)',
                              }}
                            />
                            <span
                              className="text-[11px]"
                              style={{ color: 'var(--studio-text-secondary)' }}
                            >
                              %
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              ctx.deleteBlockVariant(selectedBlock.id, variant.id);
                            }}
                            className="p-1 rounded cursor-pointer"
                            style={{ color: 'var(--studio-danger)' }}
                            title="Remover variante"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}

                    <div className="flex items-center justify-between text-[11px]">
                      <span style={{ color: 'var(--studio-text-secondary)' }}>
                        Soma do tráfego:{' '}
                        <strong>
                          {selectedBlock.variants.reduce(
                            (acc, v) => acc + v.trafficPercent,
                            0
                          )}
                          %
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => ctx.addBlockVariant(selectedBlock.id)}
                        className="inline-flex items-center gap-1 font-semibold cursor-pointer"
                        style={{ color: 'var(--studio-accent-text)' }}
                      >
                        <Plus className="w-3 h-3" />
                        Adicionar Variante
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
