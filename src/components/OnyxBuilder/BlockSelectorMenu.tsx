import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Layers, Type, Image, ShoppingBag, MessageSquare, LayoutGrid } from 'lucide-react';
import type { BlockData } from 'onyx-ui-components';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Categories to organize our blocks visually
const BLOCK_REGISTRY = [
  {
    category: 'E-commerce',
    icon: ShoppingBag,
    blocks: [
      { type: 'ProductShowcase', label: 'Product Showcase', desc: 'Displays a main product with features' },
      { type: 'CategoryGrid', label: 'Category Grid', desc: 'Grid of product categories' },
      { type: 'PromoBanner', label: 'Promo Banner', desc: 'Banner with timer and CTA' },
    ]
  },
  {
    category: 'Layout & Hero',
    icon: LayoutGrid,
    blocks: [
      { type: 'HeroBanner', label: 'Hero Banner', desc: 'Large banner with main CTA' },
      { type: 'FeatureGrid', label: 'Feature Grid', desc: 'Grid of icon features' },
      { type: 'MarqueeBanner', label: 'Marquee Banner', desc: 'Scrolling text/icons' },
    ]
  },
  {
    category: 'Social Proof',
    icon: MessageSquare,
    blocks: [
      { type: 'TestimonialCarousel', label: 'Testimonials', desc: 'Carousel of customer reviews' },
      { type: 'BrandSlider', label: 'Brand Slider', desc: 'Scrolling list of logos' },
    ]
  },
  {
    category: 'Conversion',
    icon: Layers,
    blocks: [
      { type: 'NewsletterBlock', label: 'Newsletter', desc: 'Email subscription form' },
      { type: 'CountdownTimer', label: 'Countdown', desc: 'Urgency timer block' },
    ]
  }
];

// Provide default dummy props for each block type so they render correctly when added
export const getDefaultPropsForBlock = (type: BlockData['type']) => {
  switch (type) {
    case 'HeroBanner': return { title: 'New Collection', subtitle: 'Discover our latest arrivals', buttonText: 'Shop Now' };
    case 'ProductShowcase': return { product: { name: 'Premium Watch', price: 299, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30' } };
    case 'CategoryGrid': return { categories: [{ title: 'Men', image: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e' }, { title: 'Women', image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c' }] };
    case 'PromoBanner': return { title: 'Summer Sale', discount: 'Up to 50% Off' };
    case 'TestimonialCarousel': return { testimonials: [{ id: 't1', name: 'John Doe', text: 'Great products!', rating: 5 }] };
    case 'NewsletterBlock': return { title: 'Join our Newsletter', subtitle: 'Get 10% off your first order' };
    case 'FeatureGrid': return { features: [{ title: 'Free Shipping', description: 'On orders over $50' }, { title: '24/7 Support', description: 'Always here to help' }] };
    case 'CountdownTimer': return { targetDate: new Date(Date.now() + 86400000).toISOString(), title: 'Flash Sale Ends In' };
    case 'MarqueeBanner': return { items: ['Free Shipping Worldwide', '30-Day Returns', '24/7 Customer Support'] };
    case 'BrandSlider': return { brands: [{ name: 'Nike' }, { name: 'Adidas' }, { name: 'Puma' }] };
    default: return {};
  }
};

interface BlockSelectorMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectBlock: (type: BlockData['type']) => void;
}

export const BlockSelectorMenu = ({ isOpen, onClose, onSelectBlock }: BlockSelectorMenuProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl z-[101] overflow-hidden flex flex-col max-h-[80vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h2 className="text-lg font-semibold text-white">Add Block</h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {BLOCK_REGISTRY.map((category) => (
                  <div key={category.category}>
                    <div className="flex items-center gap-2 mb-4 text-emerald-400">
                      <category.icon className="w-5 h-5" />
                      <h3 className="font-medium">{category.category}</h3>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {category.blocks.map((block) => (
                        <button
                          key={block.type}
                          onClick={() => {
                            onSelectBlock(block.type as BlockData['type']);
                            onClose();
                          }}
                          className="flex flex-col items-start p-4 bg-zinc-900 border border-white/5 rounded-xl hover:bg-zinc-800 hover:border-emerald-500/50 transition-all group text-left"
                        >
                          <span className="font-medium text-white group-hover:text-emerald-400 transition-colors">
                            {block.label}
                          </span>
                          <span className="text-xs text-zinc-400 mt-1">
                            {block.desc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <style>{`
              .custom-scrollbar::-webkit-scrollbar { width: 6px; }
              .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
              .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1); border-radius: 10px; }
              .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.2); }
            `}</style>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
