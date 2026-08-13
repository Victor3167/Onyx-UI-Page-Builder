import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import dts from 'vite-plugin-dts'

// https://vite.dev/config/
export default defineConfig(() => {
  const isLib = process.env.BUILD_MODE === 'lib';

  return {
    plugins: [
      react(),
      tailwindcss(),
      isLib && dts({ 
        include: ['src'],
        tsconfigPath: './tsconfig.app.json'
      })
    ].filter(Boolean),
    build: isLib
      ? {
          copyPublicDir: false,
          lib: {
            entry: `${import.meta.dirname}/src/index.ts`,
            name: 'OnyxUIPageBuilder',
            fileName: 'onyx-ui-page-builder',
          },
          rollupOptions: {
            external: [
              'react', 
              'react-dom', 
              'react/jsx-runtime',
              'framer-motion',
              'lucide-react',
              'clsx',
              'tailwind-merge',
              'onyx-ui-components'
            ],
            output: {
              globals: {
                react: 'React',
                'react-dom': 'ReactDOM',
                'react/jsx-runtime': 'jsxRuntime',
                'framer-motion': 'framerMotion',
                'lucide-react': 'lucideReact',
                'clsx': 'clsx',
                'tailwind-merge': 'tailwindMerge',
                'onyx-ui-components': 'OnyxUI'
              },
            },
          },
        }
      : {
          outDir: 'dist',
        },
  };
});

