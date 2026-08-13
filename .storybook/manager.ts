import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

addons.setConfig({
  theme: create({
    base: 'dark',
    brandTitle: 'Onyx UI Page Builder',
    brandUrl: '/',
    brandTarget: '_self',

    // Colors from Portfolio
    colorPrimary: '#10b981',
    colorSecondary: '#10b981',

    // UI
    appBg: '#050505',
    appContentBg: '#050505',
    appPreviewBg: '#050505',
    appBorderColor: '#18181b',
    appBorderRadius: 4,

    // Typography
    fontBase: '"Inter", sans-serif',
    fontCode: 'monospace',

    // Text colors
    textColor: '#ffffff',
    textInverseColor: '#050505',

    // Toolbar default and active colors
    barTextColor: '#a1a1aa',
    barSelectedColor: '#10b981',
    barHoverColor: '#ffffff',
    barBg: '#050505',

    // Form colors
    inputBg: '#050505',
    inputBorder: '#18181b',
    inputTextColor: '#ffffff',
    inputBorderRadius: 4,
  }),
});
