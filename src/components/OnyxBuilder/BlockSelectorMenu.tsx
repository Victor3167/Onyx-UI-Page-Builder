import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Database,
  LayoutGrid,
  MessageSquare,
  Puzzle,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import type { BuilderBlockType } from './store/types';
import { useOptionalBuilder } from './store/BuilderContext';
import {
  BLOCK_CATEGORIES,
  getAllBlockSchemas,
  getDefaultPropsForBlock,
} from './registry/blockRegistry';
import type { BlockCategory } from './registry/schemaTypes';
import { useRegisteredPlugins } from './plugins/pluginRegistry';

export { getDefaultPropsForBlock };

const CATEGORY_ICONS: Record<
  BlockCategory,
  React.ComponentType<{ className?: string }>
> = {
  'E-commerce': ShoppingBag,
  'Layout & Hero': LayoutGrid,
  'Social Proof': MessageSquare,
  Conversion: Sparkles,
  'CMS & Dinâmico': Database,
  Plugins: Puzzle,
};

export interface BlockSelectorMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectBlock: (type: BuilderBlockType) => void;
}

export const BlockSelectorMenu = ({
  isOpen,
  onClose,
  onSelectBlock,
}: BlockSelectorMenuProps) => {
  const ctx = useOptionalBuilder();
  useRegisteredPlugins();
  const allSchemas = getAllBlockSchemas(ctx?.enabledPluginIds);

  const blockGroups = BLOCK_CATEGORIES.map((category) => ({
    category,
    icon: CATEGORY_ICONS[category],
    blocks: allSchemas.filter((b) => b.category === category),
  })).filter((g) => g.blocks.length > 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[100]"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: 'spring', damping: 26, stiffness: 320 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-3xl rounded-2xl border shadow-2xl z-[101] overflow-hidden flex flex-col max-h-[82vh]"
            style={{
              backgroundColor: 'var(--studio-surface)',
              borderColor: 'var(--studio-border)',
              color: 'var(--studio-text-primary)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-3.5 border-b"
              style={{ borderColor: 'var(--studio-border)' }}
            >
              <div>
                <h2 className="text-sm font-semibold">Adicionar Bloco</h2>
                <p
                  className="text-xs"
                  style={{ color: 'var(--studio-text-secondary)' }}
                >
                  Escolha um componente Onyx UI, bloco CMS ou extensão de plugin
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
                style={{ color: 'var(--studio-text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 overflow-y-auto studio-scrollbar flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {blockGroups.map((group) => {
                  const Icon = group.icon;
                  return (
                    <div key={group.category} className="flex flex-col gap-3">
                      <div
                        className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--studio-accent-text)' }}
                      >
                        <Icon className="w-4 h-4" />
                        <h3>{group.category}</h3>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {group.blocks.map((block) => (
                          <button
                            key={block.type}
                            type="button"
                            onClick={() => {
                              onSelectBlock(block.type);
                              onClose();
                            }}
                            className="flex flex-col items-start p-3.5 rounded-xl border text-left transition-all cursor-pointer group"
                            style={{
                              backgroundColor: 'var(--studio-surface-subtle)',
                              borderColor: 'var(--studio-border)',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor =
                                'var(--studio-accent)';
                              e.currentTarget.style.backgroundColor =
                                'var(--studio-accent-soft)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor =
                                'var(--studio-border)';
                              e.currentTarget.style.backgroundColor =
                                'var(--studio-surface-subtle)';
                            }}
                          >
                            <span
                              className="text-xs font-semibold"
                              style={{ color: 'var(--studio-text-primary)' }}
                            >
                              {block.label}
                            </span>
                            <span
                              className="text-[11px] mt-0.5"
                              style={{ color: 'var(--studio-text-secondary)' }}
                            >
                              {block.description}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
