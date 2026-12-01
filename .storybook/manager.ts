import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Onyx UI Page Builder',
    brandUrl: '/',
    brandTarget: '_self',

    colorPrimary: '#065F46',
    colorSecondary: '#16A34A',

    // UI
    appBg: '#F6F8F7',
    appContentBg: '#FFFFFF',
    appPreviewBg: '#F6F8F7',
    appBorderColor: '#E5E7EB',
    appBorderRadius: 8,

    // Typography
    fontBase: '"Inter", system-ui, sans-serif',
    fontCode: 'monospace',

    // Text colors
    textColor: '#111827',
    textInverseColor: '#FFFFFF',

    // Toolbar default and active colors
    barTextColor: '#6B7280',
    barSelectedColor: '#16A34A',
    barHoverColor: '#111827',
    barBg: '#FFFFFF',

    // Form colors
    inputBg: '#FFFFFF',
    inputBorder: '#E5E7EB',
    inputTextColor: '#111827',
    inputBorderRadius: 6,
  }),
});
