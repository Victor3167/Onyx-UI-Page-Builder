# Onyx UI Page Builder

Editor visual de páginas estilo Gutenberg para componentes **Onyx UI**.

## 🚀 Instalação

```bash
npm install onyx-ui-page-builder onyx-ui-components
```

## 📦 Uso

```tsx
import { OnyxBuilder } from 'onyx-ui-page-builder';
import 'onyx-ui-page-builder/style.css';
import 'onyx-ui-components/style.css';

function App() {
  return (
    <OnyxBuilder
      initialBlocks={[]}
      onExport={(blocks) => {
        // Salve o JSON no seu backend
        fetch('/api/pages', {
          method: 'POST',
          body: JSON.stringify({ blocks }),
        });
      }}
    />
  );
}
```

## 🛠 Tech Stack

- **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **Framer Motion** (animações com física)
- **Lucide React** (ícones)
- **onyx-ui-components** (componentes de e-commerce renderizados no canvas)

## 📖 Storybook

```bash
npm run storybook
```

Acesse em [http://localhost:6007](http://localhost:6007)

## 🏗 Build

```bash
npm run build:lib
```

## 🎯 Features

- **Visual Editing** — Preview em tempo real de todos os blocos no canvas
- **Property Inspector** — Painel lateral que gera formulários dinamicamente baseado nas `props` do bloco selecionado
- **Responsive Viewport** — Alterne entre Desktop, Tablet e Mobile instantaneamente
- **Block Management** — Mover, duplicar, deletar blocos com toolbar interativa
- **Export JSON** — Exporte a árvore de blocos para salvar no banco de dados

## 📝 Licença

MIT
