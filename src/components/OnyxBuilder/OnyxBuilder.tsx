import React, { useState } from 'react';
import type { BlockData } from 'onyx-ui-components';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { BuilderProvider, useBuilder } from './store/BuilderContext';
import {
  toExportableBlocks,
  type SiteThemeTokens,
  type StudioTheme,
} from './store/types';
import { BuilderTopbar } from './BuilderTopbar';
import { BlockPaletteSidebar } from './BlockPaletteSidebar';
import { BuilderCanvas } from './BuilderCanvas';
import { BuilderSidebar } from './BuilderSidebar';
import { BlockSelectorMenu } from './BlockSelectorMenu';
import { JsonPreviewModal } from './JsonPreviewModal';

export interface OnyxBuilderProps {
  initialBlocks?: BlockData[];
  onExport?: (blocks: BlockData[]) => void;
  initialTheme?: Partial<SiteThemeTokens>;
  onThemeChange?: (theme: SiteThemeTokens) => void;
  defaultStudioTheme?: StudioTheme;
}

const OnyxBuilderShell = ({
  onExport,
}: {
  onExport?: (blocks: BlockData[]) => void;
}) => {
  const {
    blocks,
    studioTheme,
    isPreviewMode,
    activeBlockId,
    isSelectorOpen,
    setIsSelectorOpen,
    addBlock,
  } = useBuilder();

  const [fitScalePercent, setFitScalePercent] = useState<number>(100);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  const handleExport = () => {
    const exported = toExportableBlocks(blocks);
    if (onExport) {
      onExport(exported);
    } else {
      console.log('Exported Blocks JSON:', JSON.stringify(exported, null, 2));
    }
    setPublishNotice(`${exported.length} seção(ões) exportada(s) com sucesso!`);
    window.setTimeout(() => setPublishNotice(null), 2600);
  };

  return (
    <div
      data-studio-theme={studioTheme}
      className="onyx-studio-root flex flex-col w-full h-screen font-sans overflow-hidden relative"
    >
      <BuilderTopbar
        onExport={handleExport}
        fitScalePercent={fitScalePercent}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {!isPreviewMode && <BlockPaletteSidebar />}

        <BuilderCanvas onFitScaleChange={setFitScalePercent} />

        <AnimatePresence>
          {!isPreviewMode && activeBlockId && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 332, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', damping: 28, stiffness: 320 }}
              className="overflow-hidden shrink-0 flex flex-col z-20"
            >
              <BuilderSidebar />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Publish Confirmation Toast */}
      <AnimatePresence>
        {publishNotice && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-5 right-5 z-[110] flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-xl"
            style={{ backgroundColor: 'var(--studio-primary)' }}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{publishNotice}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <BlockSelectorMenu
        isOpen={isSelectorOpen}
        onClose={() => setIsSelectorOpen(false)}
        onSelectBlock={(type) => addBlock(type)}
      />

      <JsonPreviewModal />
    </div>
  );
};

export const OnyxBuilder = ({
  initialBlocks = [],
  onExport,
  initialTheme,
  onThemeChange,
  defaultStudioTheme = 'light',
}: OnyxBuilderProps) => {
  return (
    <BuilderProvider
      initialBlocks={initialBlocks}
      initialTheme={initialTheme}
      onThemeChange={onThemeChange}
      defaultStudioTheme={defaultStudioTheme}
    >
      <OnyxBuilderShell onExport={onExport} />
    </BuilderProvider>
  );
};
