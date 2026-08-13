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
# OnyxBuilder (Gutenberg-style Editor)

A fully visual, drag-and-drop page builder designed for Onyx UI components.

## Features
- **Visual Editing**: Real-time preview of all blocks in a canvas.
- **Interactive Wrappers**: Hover and select blocks to reveal toolbars (Move Up/Down, Duplicate, Delete).
- **Property Inspector**: A side panel that dynamically generates a form/JSON editor based on the selected block's \`props\`.
- **Responsive Viewport**: Toggle between Desktop, Tablet, and Mobile views instantly.
- **Export**: Get the final JSON tree to save to your database.

## Installation

\`\`\`bash
npm install onyx-ui-page-builder onyx-ui-components
\`\`\`

## Usage

\`\`\`tsx
import { OnyxBuilder } from 'onyx-ui-page-builder';
import 'onyx-ui-page-builder/style.css';
import 'onyx-ui-components/style.css';

function App() {
  return (
    <OnyxBuilder
      onExport={(blocks) => {
        // Save blocks JSON to your backend
        console.log(blocks);
      }}
    />
  );
}
\`\`\`
        `,
      },
    },
  },
} satisfies Meta<typeof OnyxBuilder>;

export default meta;
type Story = StoryObj<typeof meta>;

// Example initial state
const initialBlocks: BlockData[] = [
  {
    id: 'hero-1',
    type: 'HeroBanner',
    props: {
      title: 'Design Without Limits',
      subtitle: 'Build stunning, performant digital experiences faster than ever with OnyxBuilder.',
      buttonText: 'Start Building',
      image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop',
    },
  },
  {
    id: 'marquee-1',
    type: 'MarqueeBanner',
    props: {
      items: ['React 19', 'Tailwind v4', 'Framer Motion', 'TypeScript', 'Premium UI'],
    },
  },
  {
    id: 'features-1',
    type: 'FeatureGrid',
    props: {
      title: 'Why choose Onyx?',
      subtitle: 'Everything you need to build next-generation applications.',
      features: [
        {
          title: 'Lightning Fast',
          description: 'Optimized for performance with modern React patterns.',
          icon: 'Zap',
        },
        {
          title: 'Beautifully Designed',
          description: 'Premium aesthetics out of the box with dark mode first.',
          icon: 'Palette',
        },
        {
          title: 'Fully Accessible',
          description: 'Built with accessibility in mind for all users.',
          icon: 'Accessibility',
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
