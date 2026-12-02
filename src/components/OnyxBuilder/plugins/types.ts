import type React from 'react';
import type { BlockSchemaDefinition } from '../registry/schemaTypes';

export type PluginCategory =
  | 'blocks'
  | 'marketing'
  | 'support'
  | 'code'
  | 'custom';

export type PluginSettingsState = Record<string, Record<string, unknown>>;

export interface PluginScriptContext {
  isPreviewMode: boolean;
  isStandalonePreview?: boolean;
  siteThemeMode: 'light' | 'dark';
  settings: Record<string, unknown>;
  placementMode?: 'viewport-fixed' | 'canvas-overlay';
  pages?: readonly { id: string; title: string; slug: string }[];
  onNavigate?: (href: string) => void;
  onCaptureLead?: (payload: {
    formName: string;
    fields: Record<string, string>;
    webhookStatus?: 'sent' | 'failed' | 'skipped';
  }) => void | Promise<void>;
  forceOpenNonce?: number;
}

export interface PluginScriptInjection {
  id: string;
  name: string;
  placement: 'head' | 'body-end' | 'top-bar' | 'overlay';
  getCode?: (settings: Record<string, unknown>) => string;
  renderWidget?: (ctx: PluginScriptContext) => React.ReactNode;
}

export interface PluginSettingsTab {
  id: string;
  label: string;
  render: (ctx: {
    settings: Record<string, unknown>;
    onChange: (next: Record<string, unknown>) => void;
    pages?: readonly { id: string; title: string; slug: string }[];
    openMediaPicker?: (
      onSelect: (asset: { url: string; alt: string; name: string }) => void
    ) => void;
    onTriggerTest?: () => void;
  }) => React.ReactNode;
}

export interface PluginBlockRegistration {
  schema: BlockSchemaDefinition;
  render: (props: Record<string, unknown>) => React.ReactNode;
}

export interface OnyxBuilderPlugin {
  id: string;
  name: string;
  version: string;
  description?: string;
  category?: PluginCategory;
  isCustom?: boolean;
  enabledByDefault?: boolean;
  defaultSettings?: Record<string, unknown>;
  blocks?: readonly PluginBlockRegistration[];
  scripts?: readonly PluginScriptInjection[];
  settingsTabs?: readonly PluginSettingsTab[];
}
