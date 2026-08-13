import React, { useState } from 'react';
import type { BlockData } from 'onyx-ui-components';
import { EditableBlockWrapper } from './EditableBlockWrapper';
import { Plus, Move, Sparkles } from 'lucide-react';
import { Reorder, useDragControls } from 'framer-motion';

// Import ecommerce components from onyx-ui-components
import {
  OnyxHeroBanner,
  OnyxProductShowcase,
  OnyxCategoryGrid,
  OnyxPromoBanner,
  OnyxTestimonialCarousel,
  OnyxNewsletterBlock,
  OnyxFeatureGrid,
  OnyxCountdownTimer,
  OnyxMarqueeBanner,
  OnyxBrandSlider,
} from 'onyx-ui-components';

interface BuilderCanvasProps {
  blocks: BlockData[];
  activeBlockId: string | null;
  onSelectBlock: (id: string) => void;
  onReorder: (newBlocks: BlockData[]) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onAddBlockClick: () => void;
  onAddBlockType: (type: BlockData['type'], index?: number) => void;
}

const ReorderableBlock = ({
  block,
  index,
  activeBlockId,
  onSelectBlock,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
  onAddBlockType,
  renderComponent,
}: {
  block: BlockData;
  index: number;
  activeBlockId: string | null;
  onSelectBlock: (id: string) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onAddBlockType: (type: BlockData['type'], index?: number) => void;
  renderComponent: (block: BlockData) => React.ReactNode;
}) => {
  const dragControls = useDragControls();
  const [isDragOverTop, setIsDragOverTop] = useState(false);
  const [isDragOverBottom, setIsDragOverBottom] = useState(false);

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverTop(false);
    setIsDragOverBottom(false);
    const blockType = e.dataTransfer.getData('text/plain') as BlockData['type'];
    if (blockType) {
      onAddBlockType(blockType, dropIndex);
    }
  };

  return (
    <Reorder.Item
      key={block.id}
      value={block}
      dragListener={false}
      dragControls={dragControls}
      className="w-full relative select-none"
    >
      {/* Top Drop Zone */}
      <div 
        className={`absolute top-0 left-0 right-0 h-10 -mt-5 z-20 transition-all duration-200 flex items-center justify-center opacity-0 ${isDragOverTop ? 'opacity-100 bg-emerald-500/20 border-y border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'hover:opacity-0'}`}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; setIsDragOverTop(true); }}
        onDragLeave={(e) => { e.preventDefault(); setIsDragOverTop(false); }}
        onDrop={(e) => handleDrop(e, index)}
      >
        {isDragOverTop && <span className="text-emerald-400 text-xs font-semibold px-3 py-1 bg-zinc-950 rounded-full shadow-lg border border-emerald-500/50 flex items-center gap-1"><Sparkles className="w-3 h-3" /> Soltar bloco aqui</span>}
      </div>

      <EditableBlockWrapper
        id={block.id}
        type={block.type}
        isActive={activeBlockId === block.id}
        onClick={onSelectBlock}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        dragControls={dragControls}
      >
        {renderComponent(block)}
      </EditableBlockWrapper>

      {/* Bottom Drop Zone */}
      <div 
        className={`absolute bottom-0 left-0 right-0 h-10 -mb-5 z-20 transition-all duration-200 flex items-center justify-center opacity-0 ${isDragOverBottom ? 'opacity-100 bg-emerald-500/20 border-y border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)]' : 'hover:opacity-0'}`}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; setIsDragOverBottom(true); }}
        onDragLeave={(e) => { e.preventDefault(); setIsDragOverBottom(false); }}
        onDrop={(e) => handleDrop(e, index + 1)}
      >
        {isDragOverBottom && <span className="text-emerald-400 text-xs font-semibold px-3 py-1 bg-zinc-950 rounded-full shadow-lg border border-emerald-500/50 flex items-center gap-1"><Sparkles className="w-3 h-3" /> Soltar bloco aqui</span>}
      </div>
    </Reorder.Item>
  );
};

export const BuilderCanvas = ({
  blocks,
  activeBlockId,
  onSelectBlock,
  onReorder,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
  onAddBlockClick,
  onAddBlockType,
}: BuilderCanvasProps) => {
  const [isDragOver, setIsDragOver] = useState(false);

  const renderComponent = (block: BlockData) => {
    switch (block.type) {
      case 'HeroBanner': return <OnyxHeroBanner {...block.props} />;
      case 'ProductShowcase': return <OnyxProductShowcase {...block.props} />;
      case 'CategoryGrid': return <OnyxCategoryGrid {...block.props} />;
      case 'PromoBanner': return <OnyxPromoBanner {...block.props} />;
      case 'TestimonialCarousel': return <OnyxTestimonialCarousel {...block.props} />;
      case 'NewsletterBlock': return <OnyxNewsletterBlock {...block.props} />;
      case 'FeatureGrid': return <OnyxFeatureGrid {...block.props} />;
      case 'CountdownTimer': return <OnyxCountdownTimer {...block.props} />;
      case 'MarqueeBanner': return <OnyxMarqueeBanner {...block.props} />;
      case 'BrandSlider': return <OnyxBrandSlider {...block.props} />;
      default: return <div className="p-8 text-center text-red-400 bg-red-950/20 border border-red-500/20 rounded">Unknown block: {block.type}</div>;
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const blockType = e.dataTransfer.getData('text/plain') as BlockData['type'];
    if (blockType) {
      onAddBlockType(blockType);
    }
  };

  return (
    <div
      className={`flex-1 overflow-y-auto bg-[#050505] custom-scrollbar flex flex-col items-center transition-colors duration-300 ${
        isDragOver ? 'bg-emerald-950/20' : ''
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="w-full max-w-[1400px] mx-auto p-8 flex flex-col gap-12 min-h-full">
        {/* Drop zone indicator when dragging over */}
        {isDragOver && (
          <div className="w-full py-4 border-2 border-dashed border-emerald-500/60 bg-emerald-500/10 rounded-2xl flex items-center justify-center gap-2 text-emerald-400 font-medium animate-pulse">
            <Sparkles className="w-5 h-5" />
            <span>Solte aqui para adicionar o bloco</span>
          </div>
        )}

        {blocks.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-2xl p-12 text-center my-auto">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 text-emerald-400">
              <Move className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">Seu canvas está vazio</h3>
            <p className="text-zinc-500 mb-6 text-center max-w-md text-sm">
              Arraste blocos do painel à esquerda e solte aqui, ou clique no botão abaixo para escolher.
            </p>
            <button
              onClick={onAddBlockClick}
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-full transition-colors flex items-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Plus className="w-5 h-5" />
              Adicionar Primeiro Bloco
            </button>
          </div>
        ) : (
          <>
            <Reorder.Group
              axis="y"
              values={blocks}
              onReorder={onReorder}
              className="flex flex-col gap-12 w-full"
            >
              {blocks.map((block, index) => (
                <ReorderableBlock
                  key={block.id}
                  block={block}
                  index={index}
                  activeBlockId={activeBlockId}
                  onSelectBlock={onSelectBlock}
                  onMoveUp={onMoveUp}
                  onMoveDown={onMoveDown}
                  onDelete={onDelete}
                  onDuplicate={onDuplicate}
                  onAddBlockType={onAddBlockType}
                  renderComponent={renderComponent}
                />
              ))}
            </Reorder.Group>

            {/* Add Block Button at the bottom */}
            <div className="flex justify-center mt-8 pb-12">
              <button
                onClick={onAddBlockClick}
                className="group flex items-center gap-2 px-6 py-3 bg-zinc-900 border border-white/10 hover:border-emerald-500/50 rounded-full text-zinc-400 hover:text-white transition-all shadow-lg hover:shadow-emerald-500/20"
              >
                <div className="p-1 bg-white/5 group-hover:bg-emerald-500/20 rounded-full transition-colors">
                  <Plus className="w-4 h-4 group-hover:text-emerald-400 transition-colors" />
                </div>
                <span className="font-medium text-sm">Adicionar Bloco</span>
              </button>
            </div>
          </>
        )}
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.2); }
      `}</style>
    </div>
  );
};
