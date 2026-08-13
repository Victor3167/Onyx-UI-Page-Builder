import React, { useState } from 'react';
import type { BlockData } from 'onyx-ui-components';
import { BuilderCanvas } from './BuilderCanvas';
import { BuilderSidebar } from './BuilderSidebar';
import { BlockPaletteSidebar } from './BlockPaletteSidebar';
import { BlockSelectorMenu, getDefaultPropsForBlock } from './BlockSelectorMenu';
import { Code, Download, Laptop, Smartphone, Tablet, Boxes } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface OnyxBuilderProps {
  initialBlocks?: BlockData[];
  onExport?: (blocks: BlockData[]) => void;
}

export const OnyxBuilder = ({ initialBlocks = [], onExport }: OnyxBuilderProps) => {
  const [blocks, setBlocks] = useState<BlockData[]>(initialBlocks);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(() => typeof window !== 'undefined' ? window.innerWidth > 768 : true);
  const [viewMode, setViewMode] = useState<'desktop' | 'tablet' | 'mobile'>(() => typeof window !== 'undefined' && window.innerWidth <= 768 ? 'mobile' : 'desktop');

  const selectedBlock = blocks.find(b => b.id === activeBlockId) || null;

  // Actions
  const generateId = () => Math.random().toString(36).substr(2, 9);

  const handleAddBlock = (type: BlockData['type'], index?: number) => {
    const newBlock: BlockData = {
      id: generateId(),
      type,
      props: getDefaultPropsForBlock(type),
    };
    if (typeof index === 'number') {
      const newBlocks = [...blocks];
      newBlocks.splice(index, 0, newBlock);
      setBlocks(newBlocks);
    } else {
      setBlocks([...blocks, newBlock]);
    }
    setActiveBlockId(newBlock.id);
  };

  const handleUpdateBlock = (id: string, newProps: any) => {
    setBlocks(blocks.map(b => b.id === id ? { ...b, props: newProps } : b));
  };

  const handleDeleteBlock = (id: string) => {
    setBlocks(blocks.filter(b => b.id !== id));
    if (activeBlockId === id) setActiveBlockId(null);
  };

  const handleDuplicateBlock = (id: string) => {
    const blockToDuplicate = blocks.find(b => b.id === id);
    if (!blockToDuplicate) return;
    
    const index = blocks.findIndex(b => b.id === id);
    const newBlock = { ...blockToDuplicate, id: generateId() };
    const newBlocks = [...blocks];
    newBlocks.splice(index + 1, 0, newBlock);
    
    setBlocks(newBlocks);
    setActiveBlockId(newBlock.id);
  };

  const handleMoveUp = (id: string) => {
    const index = blocks.findIndex(b => b.id === id);
    if (index <= 0) return;
    
    const newBlocks = [...blocks];
    const temp = newBlocks[index - 1];
    newBlocks[index - 1] = newBlocks[index];
    newBlocks[index] = temp;
    
    setBlocks(newBlocks);
  };

  const handleMoveDown = (id: string) => {
    const index = blocks.findIndex(b => b.id === id);
    if (index === -1 || index === blocks.length - 1) return;
    
    const newBlocks = [...blocks];
    const temp = newBlocks[index + 1];
    newBlocks[index + 1] = newBlocks[index];
    newBlocks[index] = temp;
    
    setBlocks(newBlocks);
  };

  const handleExport = () => {
    if (onExport) {
      onExport(blocks);
    } else {
      console.log('Exported Blocks JSON:', JSON.stringify(blocks, null, 2));
      alert('Blocks JSON logged to console!');
    }
  };

  return (
    <div className="flex flex-col w-full h-screen bg-zinc-950 font-sans text-white overflow-hidden">
      
      {/* Top Navigation Bar */}
      <div className="flex-none h-14 border-b border-white/10 bg-zinc-950 flex items-center justify-between px-4 z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <span className="font-bold text-zinc-950 text-sm">O</span>
          </div>
          <h1 className="font-semibold text-sm tracking-wide">OnyxBuilder <span className="text-zinc-500 font-normal">v1.1</span></h1>
        </div>

        {/* Viewport Toggles & Left Palette Toggle */}
        <div className="flex items-center gap-2">
          {!isPaletteOpen && (
            <button
              onClick={() => setIsPaletteOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-900 border border-white/10 hover:border-emerald-500/50 rounded-lg text-emerald-400 hover:text-white transition-colors"
            >
              <Boxes className="w-4 h-4" />
              <span>Painel de Blocos</span>
            </button>
          )}

          <div className="flex items-center bg-zinc-900 rounded-lg p-1 border border-white/5">
            <button onClick={() => setViewMode('desktop')} className={cn("p-1.5 rounded-md transition-colors", viewMode === 'desktop' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-white')}>
              <Laptop className="w-4 h-4" />
            </button>
            <button onClick={() => setViewMode('tablet')} className={cn("p-1.5 rounded-md transition-colors", viewMode === 'tablet' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-white')}>
              <Tablet className="w-4 h-4" />
            </button>
            <button onClick={() => setViewMode('mobile')} className={cn("p-1.5 rounded-md transition-colors", viewMode === 'mobile' ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-white')}>
              <Smartphone className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/5 rounded-md transition-colors"
            onClick={() => console.log(JSON.stringify(blocks, null, 2))}
          >
            <Code className="w-3.5 h-3.5" />
            <span>View JSON</span>
          </button>
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-1.5 text-xs font-semibold bg-white text-zinc-950 hover:bg-zinc-200 rounded-md transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Drag & Drop Block Palette Sidebar */}
        <BlockPaletteSidebar
          isOpen={isPaletteOpen}
          onToggle={() => setIsPaletteOpen(!isPaletteOpen)}
          onAddBlock={handleAddBlock}
        />

        {/* Canvas Area */}
        <div className="flex-1 flex justify-center bg-[#050505] overflow-hidden relative">
          {/* Viewport Wrapper */}
          <motion.div
            layout
            initial={false}
            animate={{
              width: viewMode === 'desktop' ? '100%' : viewMode === 'tablet' ? '768px' : '375px',
            }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={cn(
              "h-full flex flex-col relative transition-shadow duration-500 builder-viewport-container",
              viewMode !== 'desktop' && "my-8 rounded-2xl border border-white/10 shadow-2xl bg-zinc-950 overflow-hidden"
            )}
          >
            <BuilderCanvas
              blocks={blocks}
              activeBlockId={activeBlockId}
              onSelectBlock={setActiveBlockId}
              onReorder={setBlocks}
              onMoveUp={handleMoveUp}
              onMoveDown={handleMoveDown}
              onDelete={handleDeleteBlock}
              onDuplicate={handleDuplicateBlock}
              onAddBlockClick={() => setIsSelectorOpen(true)}
              onAddBlockType={handleAddBlock}
            />
          </motion.div>
        </div>

        {/* Sidebar Panel (Inspector) */}
        <AnimatePresence>
          {activeBlockId && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="border-l border-white/10 bg-zinc-950 overflow-hidden shrink-0 flex flex-col z-10"
            >
              <div className="w-[320px] h-full flex flex-col">
                 <BuilderSidebar
                  selectedBlock={selectedBlock}
                  onUpdateBlock={handleUpdateBlock}
                  onClose={() => setActiveBlockId(null)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Modals */}
      <BlockSelectorMenu
        isOpen={isSelectorOpen}
        onClose={() => setIsSelectorOpen(false)}
        onSelectBlock={handleAddBlock}
      />
    </div>
  );
};

