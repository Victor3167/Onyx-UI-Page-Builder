import React, { useEffect, useState } from 'react';
import type { BlockData } from 'onyx-ui-components';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { BuilderProvider, useBuilder } from './store/BuilderContext';
import {
  toExportableBlocks,
  type SiteThemeTokens,
  type StudioTheme,
} from './store/types';
import type { CmsPage } from './cms/types';
import type { CmsRepository } from './cms/repository';
import type { OnyxBuilderPlugin } from './plugins/types';
import { registerPlugin } from './plugins/pluginRegistry';
import type { AiPageGenerator } from './ai/aiClient';
import { BuilderTopbar } from './BuilderTopbar';
import { BlockPaletteSidebar } from './BlockPaletteSidebar';
import { BuilderCanvas } from './BuilderCanvas';
import { BuilderSidebar } from './BuilderSidebar';
import { BlockSelectorMenu } from './BlockSelectorMenu';
import { JsonPreviewModal } from './JsonPreviewModal';
import { PagesManagerModal } from './cms/PagesManagerModal';
import { CollectionsModal } from './cms/CollectionsModal';
import { MediaLibraryModal } from './cms/MediaLibraryModal';
import { ReleasesModal } from './cms/ReleasesModal';
import { PluginsModal } from './plugins/PluginsModal';
import { AiCopilotDrawer } from './ai/AiCopilotDrawer';
import { CommandPalette } from './CommandPalette';
import { ProjectBackupModal } from './cms/ProjectBackupModal';
import { PrePublishAuditModal } from './audit/PrePublishAuditModal';
import { LeadsModal } from './cms/LeadsModal';
import { GoogleFontsManagerModal } from './panels/GoogleFontsManagerModal';
import { ApiConnectionsModal } from './cms/ApiConnectionsModal';
import {
  collectThemeGoogleFonts,
  syncGoogleFontsInDocumentHead,
} from './utils/googleFontsLoader';

export interface OnyxBuilderProps {
  initialBlocks?: BlockData[];
  onExport?: (blocks: BlockData[]) => void;
  initialTheme?: Partial<SiteThemeTokens>;
  onThemeChange?: (theme: SiteThemeTokens) => void;
  defaultStudioTheme?: StudioTheme;
  repository?: CmsRepository;
  onPublishPage?: (page: CmsPage) => void;
  plugins?: OnyxBuilderPlugin[];
  aiGenerator?: AiPageGenerator;
}

const OnyxBuilderShell = ({
  onExport,
  aiGenerator,
}: {
  onExport?: (blocks: BlockData[]) => void;
  aiGenerator?: AiPageGenerator;
}) => {
  const {
    blocks,
    siteTheme,
    studioTheme,
    isPreviewMode,
    activeBlockId,
    activeGlobalSlot,
    isSelectorOpen,
    setIsSelectorOpen,
    addBlock,
    publishActivePage,
    studioToast,
  } = useBuilder();

  const [fitScalePercent, setFitScalePercent] = useState<number>(100);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  useEffect(() => {
    const fonts = collectThemeGoogleFonts(siteTheme, blocks);
    syncGoogleFontsInDocumentHead(fonts);
  }, [siteTheme, blocks]);

  const handlePublishAndExport = () => {
    const published = publishActivePage();
    const exported = toExportableBlocks(blocks);
    if (onExport) {
      onExport(exported);
    } else {
      console.log('Published CMS Page:', JSON.stringify(published, null, 2));
    }
    setPublishNotice(
      published
        ? `Página "${published.title}" (${published.slug}) publicada!`
        : `${exported.length} seção(ões) publicada(s)!`
    );
    window.setTimeout(() => setPublishNotice(null), 2800);
  };

  const showRightInspector =
    !isPreviewMode && (Boolean(activeBlockId) || Boolean(activeGlobalSlot));

  return (
    <div
      data-studio-theme={studioTheme}
      className="onyx-studio-root flex flex-col w-full h-screen font-sans overflow-hidden relative"
    >
      <BuilderTopbar
        onExport={handlePublishAndExport}
        fitScalePercent={fitScalePercent}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {!isPreviewMode && <BlockPaletteSidebar />}

        <BuilderCanvas onFitScaleChange={setFitScalePercent} />

        <AnimatePresence>
          {showRightInspector && (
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

      {/* Publish / Action Toast */}
      <AnimatePresence>
        {(publishNotice || studioToast) && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-5 right-5 z-[130] flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white shadow-xl"
            style={{ backgroundColor: 'var(--studio-primary)' }}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{publishNotice ?? studioToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals & Drawers */}
      <BlockSelectorMenu
        isOpen={isSelectorOpen}
        onClose={() => setIsSelectorOpen(false)}
        onSelectBlock={(type) => addBlock(type)}
      />

      <JsonPreviewModal />
      <PagesManagerModal />
      <CollectionsModal />
      <MediaLibraryModal />
      <ReleasesModal />
      <PluginsModal />
      <AiCopilotDrawer aiGenerator={aiGenerator} />
      <CommandPalette onPublish={handlePublishAndExport} />
      <ProjectBackupModal />
      <PrePublishAuditModal onPublish={handlePublishAndExport} />
      <LeadsModal />
      <GoogleFontsManagerModal />
      <ApiConnectionsModal />
    </div>
  );
};

export const OnyxBuilder = ({
  initialBlocks,
  onExport,
  initialTheme,
  onThemeChange,
  defaultStudioTheme = 'light',
  repository,
  onPublishPage,
  plugins,
  aiGenerator,
}: OnyxBuilderProps) => {
  useEffect(() => {
    if (!plugins || plugins.length === 0) return;
    for (const plugin of plugins) {
      registerPlugin(plugin);
    }
  }, [plugins]);

  return (
    <BuilderProvider
      initialBlocks={initialBlocks}
      initialTheme={initialTheme}
      onThemeChange={onThemeChange}
      defaultStudioTheme={defaultStudioTheme}
      repository={repository}
      onPublishPage={onPublishPage}
    >
      <OnyxBuilderShell onExport={onExport} aiGenerator={aiGenerator} />
    </BuilderProvider>
  );
};
