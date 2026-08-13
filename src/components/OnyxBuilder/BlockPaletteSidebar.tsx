import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GripVertical,
  Plus,
  Search,
  ShoppingBag,
  LayoutGrid,
  MessageSquare,
  Layers,
  ChevronLeft,
  ChevronRight,
  Boxes,
} from 'lucide-react';
import type { BlockData } from 'onyx-ui-components';

export const BLOCK_PALETTE = [
  {
    category: 'E-commerce',
    icon: ShoppingBag,
    blocks: [
      { type: 'ProductShowcase', label: 'Product Showcase', desc: 'Exibe produto principal em destaque' },
      { type: 'CategoryGrid', label: 'Category Grid', desc: 'Grade de categorias de produtos' },
      { type: 'PromoBanner', label: 'Promo Banner', desc: 'Banner de promoção com contador' },
    ],
  },
  {
    category: 'Layout & Hero',
    icon: LayoutGrid,
    blocks: [
      { type: 'HeroBanner', label: 'Hero Banner', desc: 'Banner principal com chamada para ação' },
      { type: 'FeatureGrid', label: 'Feature Grid', desc: 'Grade de diferenciais/recursos' },
      { type: 'MarqueeBanner', label: 'Marquee Banner', desc: 'Texto rolante de destaques' },
    ],
  },
  {
    category: 'Social Proof',
    icon: MessageSquare,
    blocks: [
      { type: 'TestimonialCarousel', label: 'Testimonials', desc: 'Carrossel de avaliações' },
      { type: 'BrandSlider', label: 'Brand Slider', desc: 'Carrossel de logotipos de parceiros' },
    ],
  },
  {
    category: 'Conversion',
    icon: Layers,
    blocks: [
      { type: 'NewsletterBlock', label: 'Newsletter', desc: 'Formulário de captura de e-mails' },
      { type: 'CountdownTimer', label: 'Countdown', desc: 'Cronômetro de urgência para vendas' },
    ],
  },
];

interface BlockPaletteSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  onAddBlock: (type: BlockData['type']) => void;
}

export const BlockPaletteSidebar = ({
  isOpen,
  onToggle,
  onAddBlock,
}: BlockPaletteSidebarProps) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleDragStart = (e: React.DragEvent, type: BlockData['type']) => {
    e.dataTransfer.setData('text/plain', type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const filteredPalette = BLOCK_PALETTE.map((cat) => ({
    ...cat,
    blocks: cat.blocks.filter(
      (b) =>
        b.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.desc.toLowerCase().includes(searchTerm.toLowerCase())
    ),
  })).filter((cat) => cat.blocks.length > 0);

  return (
    <AnimatePresence initial={false}>
      {isOpen ? (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 300, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="border-r border-white/10 bg-zinc-950 flex flex-col shrink-0 overflow-hidden select-none z-20"
        >
          <div className="w-[300px] h-full flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400">
                <Boxes className="w-5 h-5" />
                <h2 className="text-sm font-semibold text-white">Blocos</h2>
              </div>
              <button
                onClick={onToggle}
                className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/10 rounded-md transition-colors"
                title="Recolher painel"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Search */}
            <div className="p-3 border-b border-white/5">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Buscar bloco..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-zinc-900 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                />
              </div>
            </div>

            {/* Blocks List */}
            <div className="flex-1 overflow-y-auto p-3 custom-scrollbar flex flex-col gap-6">
              {filteredPalette.length === 0 ? (
                <div className="text-center text-xs text-zinc-500 py-8">
                  Nenhum bloco encontrado
                </div>
              ) : (
                filteredPalette.map((category) => (
                  <div key={category.category} className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider px-1">
                      <category.icon className="w-3.5 h-3.5" />
                      <span>{category.category}</span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {category.blocks.map((block) => (
                        <div
                          key={block.type}
                          draggable
                          onDragStart={(e) =>
                            handleDragStart(e, block.type as BlockData['type'])
                          }
                          onClick={() =>
                            onAddBlock(block.type as BlockData['type'])
                          }
                          className="group relative flex items-center justify-between p-3 bg-zinc-900/80 hover:bg-zinc-800 border border-white/5 hover:border-emerald-500/40 rounded-xl cursor-grab active:cursor-grabbing transition-all shadow-sm hover:shadow-emerald-500/10"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-1.5 bg-white/5 group-hover:bg-emerald-500/20 text-zinc-400 group-hover:text-emerald-400 rounded-lg transition-colors">
                              <GripVertical className="w-4 h-4" />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs font-medium text-white group-hover:text-emerald-300 transition-colors">
                                {block.label}
                              </span>
                              <span className="text-[10px] text-zinc-500 line-clamp-1">
                                {block.desc}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddBlock(block.type as BlockData['type']);
                            }}
                            className="p-1 text-zinc-500 hover:text-white hover:bg-emerald-500/20 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                            title="Adicionar ao canvas"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Drag helper footer hint */}
            <div className="p-3 border-t border-white/10 bg-zinc-900/40 text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
              <span>💡 Arraste o bloco e solte no canvas</span>
            </div>
          </div>

          <style>{`
            .custom-scrollbar::-webkit-scrollbar { width: 6px; }
            .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
            .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1); border-radius: 10px; }
            .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.2); }
          `}</style>
        </motion.aside>
      ) : (
        <button
          onClick={onToggle}
          className="absolute left-4 top-20 z-30 p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-white/10 hover:border-emerald-500/50 rounded-xl text-zinc-400 hover:text-white transition-all shadow-xl flex items-center gap-2 group"
          title="Expandir biblioteca de blocos"
        >
          <Boxes className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-medium pr-1 hidden group-hover:inline">Blocos</span>
          <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white" />
        </button>
      )}
    </AnimatePresence>
  );
};
