import React from 'react';
import type { BlockData } from 'onyx-ui-components';
import { EditableBlockWrapper } from './EditableBlockWrapper';
import { Plus } from 'lucide-react';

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
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onAddBlockClick: () => void;
}

export const BuilderCanvas = ({
  blocks,
  activeBlockId,
  onSelectBlock,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
  onAddBlockClick,
}: BuilderCanvasProps) => {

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

  return (
    <div className="flex-1 overflow-y-auto bg-[#050505] custom-scrollbar flex flex-col items-center">
      <div className="w-full max-w-[1400px] mx-auto p-8 flex flex-col gap-12 min-h-full">
        
        {blocks.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-white/10 rounded-2xl p-12">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4">
              <Plus className="w-8 h-8 text-zinc-400" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">Seu canvas está vazio</h3>
            <p className="text-zinc-500 mb-6 text-center max-w-md">
              Comece a construir sua página adicionando blocos pré-construídos de e-commerce ou layout.
            </p>
            <button
              onClick={onAddBlockClick}
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-full transition-colors flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Adicionar Primeiro Bloco
            </button>
          </div>
        ) : (
          <>
            {blocks.map((block) => (
              <EditableBlockWrapper
                key={block.id}
                id={block.id}
                type={block.type}
                isActive={activeBlockId === block.id}
                onClick={onSelectBlock}
                onMoveUp={onMoveUp}
                onMoveDown={onMoveDown}
                onDelete={onDelete}
                onDuplicate={onDuplicate}
              >
                {renderComponent(block)}
              </EditableBlockWrapper>
            ))}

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
