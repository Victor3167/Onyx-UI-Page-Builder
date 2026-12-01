import { useEffect, useState } from 'react';
import type { BuilderBlockType } from '../store/types';
import type {
  OnyxBuilderPlugin,
  PluginBlockRegistration,
} from './types';

type PluginListener = () => void;

const pluginStore = new Map<string, OnyxBuilderPlugin>();
const listeners = new Set<PluginListener>();
let snapshotVersion = 0;

function notifyListeners(): void {
  snapshotVersion += 1;
  for (const listener of listeners) {
    listener();
  }
}

export function registerPlugin(plugin: OnyxBuilderPlugin): void {
  pluginStore.set(plugin.id, plugin);
  notifyListeners();
}

export function unregisterPlugin(pluginId: string): void {
  if (pluginStore.delete(pluginId)) {
    notifyListeners();
  }
}

export function getRegisteredPlugins(): OnyxBuilderPlugin[] {
  return Array.from(pluginStore.values());
}

export function getPluginById(id: string): OnyxBuilderPlugin | undefined {
  return pluginStore.get(id);
}

export function getPluginBlockRegistration(
  type: BuilderBlockType
): PluginBlockRegistration | undefined {
  for (const plugin of pluginStore.values()) {
    const match = plugin.blocks?.find((b) => b.schema.type === type);
    if (match) return match;
  }
  return undefined;
}

export function subscribePlugins(listener: PluginListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useRegisteredPlugins(): OnyxBuilderPlugin[] {
  const [, setVersion] = useState(snapshotVersion);

  useEffect(() => {
    return subscribePlugins(() => setVersion(snapshotVersion));
  }, []);

  return getRegisteredPlugins();
}
