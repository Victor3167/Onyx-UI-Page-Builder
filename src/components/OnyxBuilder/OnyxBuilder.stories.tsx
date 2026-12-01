import type { Meta, StoryObj } from '@storybook/react';
import { OnyxBuilder } from './OnyxBuilder';
import type { BlockData } from 'onyx-ui-components';

const meta = {
  title: 'OnyxBuilder/Builder',
  component: OnyxBuilder,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: `
# OnyxBuilder Studio (Light + Green Rebrand)

Visual page builder for Onyx UI components featuring:
- Light & Dark studio theme with isolated site canvas
- Layers navigator, Reusable linked symbols, and Global site design tokens
- Schema-driven dynamic property inspector (Content, Style, Advanced)
- Immutable Undo/Redo history and inline double-click text editing
        `,
      },
    },
  },
} satisfies Meta<typeof OnyxBuilder>;

export default meta;
type Story = StoryObj<typeof meta>;

const initialBlocks: BlockData[] = [
  {
    id: 'hero-1',
    type: 'HeroBanner',
    props: {
      title: 'Design Without Limits',
      description: 'Build stunning, performant digital experiences faster than ever with OnyxBuilder.',
      buttonText: 'Start Building',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop',
    },
  },
  {
    id: 'marquee-1',
    type: 'MarqueeBanner',
    props: {
      items: ['React 19', 'Tailwind v4', 'Framer Motion', 'TypeScript', 'Premium UI'],
      separator: '•',
      speed: 20,
      direction: 'left',
      variant: 'emerald',
    },
  },
  {
    id: 'features-1',
    type: 'FeatureGrid',
    props: {
      title: 'Why choose Onyx?',
      subtitle: 'Everything you need to build next-generation applications.',
      variant: 'cards',
      features: [
        {
          id: 'f-1',
          title: 'Lightning Fast',
          description: 'Optimized for performance with modern React patterns.',
          icon: 'Zap',
        },
        {
          id: 'f-2',
          title: 'Beautifully Designed',
          description: 'Premium aesthetics out of the box with light & dark site themes.',
          icon: 'Palette',
        },
        {
          id: 'f-3',
          title: 'Fully Accessible',
          description: 'Built with accessibility in mind for all users.',
          icon: 'ShieldCheck',
        },
      ],
    },
  },
];

export const Default: Story = {
  args: {
    initialBlocks,
  },
};

export const EmptyState: Story = {
  args: {
    initialBlocks: [],
  },
};
