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
    case 'HeroBanner':
      return {
        title: 'Design Without Limits',
        description: 'Build stunning, performant digital experiences faster than ever with Onyx UI.',
        buttonText: 'Start Shopping',
        imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop',
      };
    case 'ProductShowcase':
      return {
        title: 'Trending Products',
        subtitle: 'Our top picks for this season',
        products: [
          { id: 'p1', name: 'Minimalist Watch', price: 299, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30', category: 'Accessories', rating: 4.8 },
          { id: 'p2', name: 'Wireless Headphones', price: 199, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e', category: 'Electronics', rating: 4.9 },
          { id: 'p3', name: 'Leather Sneakers', price: 149, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff', category: 'Footwear', rating: 4.7 }
        ]
      };
    case 'CategoryGrid':
      return {
        title: 'Shop by Category',
        subtitle: 'Explore our curated collections',
        categories: [
          { id: 'c1', title: 'Men', image: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e', itemCount: 120 },
          { id: 'c2', title: 'Women', image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c', itemCount: 85 },
          { id: 'c3', title: 'Accessories', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30', itemCount: 42 },
          { id: 'c4', title: 'Footwear', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff', itemCount: 64 }
        ]
      };
    case 'PromoBanner':
      return {
        headline: 'Summer Special Sale',
        description: 'Get exclusive discounts up to 50% off on all new arrivals.',
        buttonText: 'Claim Offer',
        badge: '50% OFF',
        imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8',
        variant: 'emerald'
      };
    case 'TestimonialCarousel':
      return {
        title: 'What Customers Say',
        subtitle: 'Real reviews from verified buyers',
        testimonials: [
          { id: 't1', name: 'Sarah Jenkins', text: 'Absolute perfection. The build quality and design exceeded all my expectations.', rating: 5, role: 'Verified Buyer' },
          { id: 't2', name: 'Marcus Vance', text: 'Fast delivery and outstanding customer support. Will definitely buy again!', rating: 5, role: 'Design Lead' },
          { id: 't3', name: 'Elena Rostova', text: 'Clean aesthetic and super intuitive to use. Highly recommended!', rating: 5, role: 'Creative Director' }
        ]
      };
    case 'NewsletterBlock':
      return {
        title: 'Subscribe to Our Newsletter',
        subtitle: 'Get 10% off your first order plus exclusive weekly offers.',
        buttonText: 'Subscribe',
        placeholder: 'Enter your email address'
      };
    case 'FeatureGrid':
      return {
        title: 'Why Choose Onyx',
        subtitle: 'Built for speed, beauty, and performance',
        features: [
          { title: 'Free Express Shipping', description: 'On all orders over $100 worldwide', icon: 'Truck' },
          { title: '24/7 Priority Support', description: 'Dedicated support team ready to help', icon: 'Headphones' },
          { title: '30-Day Guarantee', description: 'No questions asked return policy', icon: 'ShieldCheck' }
        ]
      };
    case 'CountdownTimer':
      return {
        title: 'Flash Sale Ends In',
        subtitle: 'Don\'t miss out on these limited-time deals',
        targetDate: new Date(Date.now() + 86400000 * 2).toISOString(),
        buttonText: 'Shop Deals'
      };
    case 'MarqueeBanner':
      return {
        items: ['FREE SHIPPING WORLDWIDE', '30-DAY RETURNS', '24/7 CUSTOMER SUPPORT', 'PREMIUM QUALITY GUARANTEED']
      };
    case 'BrandSlider':
      return {
        brands: [
          { id: 'b1', name: 'Nike' },
          { id: 'b2', name: 'Adidas' },
          { id: 'b3', name: 'Puma' },
          { id: 'b4', name: 'Under Armour' },
          { id: 'b5', name: 'Reebok' }
        ]
      };
    default:
      return {};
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
