import type React from 'react';
import type { BlockSchemaDefinition } from '../registry/schemaTypes';

export type PluginSettingsState = Record<string, Record<string, unknown>>;

export interface PluginScriptContext {
  isPreviewMode: boolean;
  siteThemeMode: 'light' | 'dark';
  settings: Record<string, unknown>;
}

export interface PluginScriptInjection {
  id: string;
  name: string;
  placement: 'head' | 'body-end';
  getCode?: (settings: Record<string, unknown>) => string;
  renderWidget?: (ctx: PluginScriptContext) => React.ReactNode;
}

export interface PluginSettingsTab {
  id: string;
  label: string;
  render: (ctx: {
    settings: Record<string, unknown>;
    onChange: (next: Record<string, unknown>) => void;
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
  enabledByDefault?: boolean;
  defaultSettings?: Record<string, unknown>;
  blocks?: readonly PluginBlockRegistration[];
  scripts?: readonly PluginScriptInjection[];
  settingsTabs?: readonly PluginSettingsTab[];
}
