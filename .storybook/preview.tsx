import type { Preview } from '@storybook/react-vite'
import '../src/index.css';
import 'onyx-ui-components/style.css';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },

    a11y: {
      test: 'todo'
    },
    options: {
      storySort: {
        order: [
          'OnyxBuilder',
          '*'
        ],
      },
    },
  },
};

export default preview;
