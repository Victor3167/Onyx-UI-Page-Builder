import type { BuilderBlockType } from '../store/types';
import type { BlockCategory, BlockSchemaDefinition, SchemaField } from './schemaTypes';
import {
  getPluginBlockRegistration,
  getRegisteredPlugins,
} from '../plugins/pluginRegistry';
import '../plugins/builtinPlugins';

import { ICON_CATALOG_LIST } from '../utils/iconCatalog';
import { createDefaultLayoutContainerProps } from '../layout/layoutTypes';
import { createDefaultFormBuilderProps } from '../forms/formTypes';

export const FEATURE_ICON_OPTIONS = ICON_CATALOG_LIST.map((entry) => ({
  label: entry.label,
  value: entry.value,
}));

const CLASS_NAME_FIELD: SchemaField = {
  key: 'className',
  label: 'Classes CSS / Tailwind',
  type: 'text',
  tab: 'advanced',
  placeholder: 'Ex: pt-16 pb-16 max-w-6xl mx-auto',
  description: 'Classes utilitárias extras aplicadas diretamente no componente Onyx.',
};

export const BLOCK_REGISTRY_LIST: readonly BlockSchemaDefinition[] = [
  {
    type: 'HeroBanner',
    label: 'Hero Banner',
    description: 'Banner principal de alto impacto com chamada para ação',
    category: 'Layout & Hero',
    defaultProps: () => ({
      title: 'Design Without Limits',
      description: 'Build stunning, performant digital experiences faster than ever with Onyx UI.',
      buttonText: 'Start Shopping',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop',
    }),
    fields: [
      {
        key: 'title',
        label: 'Título Principal',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
        placeholder: 'Digite o título do hero...',
      },
      {
        key: 'description',
        label: 'Descrição',
        type: 'textarea',
        tab: 'content',
        inlineEditable: true,
        placeholder: 'Subtítulo ou texto de apoio...',
      },
      {
        key: 'buttonText',
        label: 'Texto do Botão (CTA)',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
        placeholder: 'Ex: Começar Agora',
      },
      {
        key: 'imageUrl',
        label: 'Imagem de Fundo',
        type: 'image',
        tab: 'content',
        placeholder: 'https://...',
      },
      {
        key: 'imageRadius',
        label: 'Border Radius do Banner',
        type: 'radius',
        tab: 'style',
        allowInherit: true,
        description: 'Sobrescreve o arredondamento da imagem deste Hero.',
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'ProductShowcase',
    label: 'Product Showcase',
    description: 'Vitrine responsiva de produtos com preço e botão de compra',
    category: 'E-commerce',
    childrenConfig: {
      propKey: 'products',
      containerLabel: 'Lista de Produtos',
      itemLabelKey: 'name',
    },
    defaultProps: () => ({
      title: 'Trending Products',
      subtitle: 'Our top picks for this season',
      products: [
        {
          id: 'p1',
          name: 'Minimalist Watch',
          price: 299,
          installments: '10x de $29.90',
          imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
          badge: 'Best Seller',
        },
        {
          id: 'p2',
          name: 'Wireless Headphones',
          price: 199,
          installments: '10x de $19.90',
          imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
          badge: 'New',
        },
        {
          id: 'p3',
          name: 'Leather Sneakers',
          price: 149,
          installments: '6x de $24.83',
          imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
        },
      ],
    }),
    fields: [
      {
        key: 'title',
        label: 'Título da Vitrine',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'subtitle',
        label: 'Subtítulo',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'products',
        label: 'Produtos',
        type: 'array',
        tab: 'content',
        itemLabelKey: 'name',
        defaultItem: {
          id: 'p_new',
          name: 'Novo Produto',
          price: 129,
          installments: '6x de $21.50',
          imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
          badge: '',
        },
        itemSchema: [
          { key: 'name', label: 'Nome do Produto', type: 'text', tab: 'content' },
          { key: 'price', label: 'Preço (USD)', type: 'number', tab: 'content', min: 0, step: 1 },
          { key: 'installments', label: 'Parcelamento', type: 'text', tab: 'content' },
          { key: 'badge', label: 'Selo / Tag', type: 'text', tab: 'content', placeholder: 'Ex: Novo' },
          { key: 'imageUrl', label: 'Imagem', type: 'image', tab: 'content' },
          {
            key: 'imageRadius',
            label: 'Raio da Imagem (Override)',
            type: 'radius',
            tab: 'content',
            allowInherit: true,
          },
        ],
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'CategoryGrid',
    label: 'Category Grid',
    description: 'Grade interativa de categorias de produtos',
    category: 'E-commerce',
    childrenConfig: {
      propKey: 'categories',
      containerLabel: 'Grade de Categorias',
      itemLabelKey: 'name',
    },
    defaultProps: () => ({
      title: 'Shop by Category',
      subtitle: 'Explore our curated collections',
      columns: 4,
      categories: [
        {
          id: 'c1',
          name: 'Men',
          subtitle: '120 products',
          imageUrl: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&w=800&q=80',
        },
        {
          id: 'c2',
          name: 'Women',
          subtitle: '85 products',
          imageUrl: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80',
        },
        {
          id: 'c3',
          name: 'Accessories',
          subtitle: '42 products',
          imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
        },
        {
          id: 'c4',
          name: 'Footwear',
          subtitle: '64 products',
          imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
        },
      ],
    }),
    fields: [
      {
        key: 'title',
        label: 'Título',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'subtitle',
        label: 'Subtítulo',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'categories',
        label: 'Categorias',
        type: 'array',
        tab: 'content',
        itemLabelKey: 'name',
        defaultItem: {
          id: 'c_new',
          name: 'Nova Categoria',
          subtitle: '24 produtos',
          imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
        },
        itemSchema: [
          { key: 'name', label: 'Nome', type: 'text', tab: 'content' },
          { key: 'subtitle', label: 'Subtítulo', type: 'text', tab: 'content' },
          { key: 'imageUrl', label: 'Imagem de Fundo', type: 'image', tab: 'content' },
          {
            key: 'imageRadius',
            label: 'Raio da Imagem (Override)',
            type: 'radius',
            tab: 'content',
            allowInherit: true,
          },
        ],
      },
      {
        key: 'columns',
        label: 'Colunas (Desktop)',
        type: 'select',
        tab: 'style',
        valueType: 'number',
        options: [
          { label: '3 Colunas', value: 3 },
          { label: '4 Colunas', value: 4 },
          { label: '5 Colunas', value: 5 },
          { label: '6 Colunas', value: 6 },
        ],
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'PromoBanner',
    label: 'Promo Banner',
    description: 'Banner promocional com selo de oferta e CTA',
    category: 'E-commerce',
    defaultProps: () => ({
      headline: 'Summer Special Sale',
      description: 'Get exclusive discounts up to 50% off on all new arrivals.',
      buttonText: 'Claim Offer',
      badge: '50% OFF',
      imageUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
      variant: 'emerald',
    }),
    fields: [
      {
        key: 'headline',
        label: 'Chamada Principal',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'description',
        label: 'Descrição',
        type: 'textarea',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'badge',
        label: 'Badge de Destaque',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
        placeholder: 'Ex: 50% OFF',
      },
      {
        key: 'buttonText',
        label: 'Texto do Botão',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'imageUrl',
        label: 'Imagem de Fundo',
        type: 'image',
        tab: 'content',
      },
      {
        key: 'variant',
        label: 'Variante de Cor',
        type: 'select',
        tab: 'style',
        options: [
          { label: 'Esmeralda (Verde)', value: 'emerald' },
          { label: 'Âmbar (Dourado)', value: 'amber' },
          { label: 'Rosa (Coral)', value: 'rose' },
          { label: 'Violeta', value: 'violet' },
        ],
      },
      {
        key: 'imageRadius',
        label: 'Border Radius da Imagem',
        type: 'radius',
        tab: 'style',
        allowInherit: true,
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'FeatureGrid',
    label: 'Feature Grid',
    description: 'Grade de benefícios, diferenciais e selos de confiança',
    category: 'Layout & Hero',
    childrenConfig: {
      propKey: 'features',
      containerLabel: 'Lista de Diferenciais',
      itemLabelKey: 'title',
    },
    defaultProps: () => ({
      title: 'Why Choose Onyx',
      subtitle: 'Built for speed, beauty, and performance',
      variant: 'cards',
      features: [
        {
          id: 'f1',
          icon: 'Truck',
          title: 'Free Express Shipping',
          description: 'On all orders over $100 worldwide',
        },
        {
          id: 'f2',
          icon: 'Headphones',
          title: '24/7 Priority Support',
          description: 'Dedicated support team ready to help',
        },
        {
          id: 'f3',
          icon: 'ShieldCheck',
          title: '30-Day Guarantee',
          description: 'No questions asked return policy',
        },
        {
          id: 'f4',
          icon: 'Zap',
          title: 'Lightning Checkout',
          description: 'Seamless one-click experience',
        },
      ],
    }),
    fields: [
      {
        key: 'title',
        label: 'Título',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'subtitle',
        label: 'Subtítulo',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'features',
        label: 'Diferenciais',
        type: 'array',
        tab: 'content',
        itemLabelKey: 'title',
        defaultItem: {
          id: 'f_new',
          icon: 'Sparkles',
          title: 'Novo Diferencial',
          description: 'Descreva o benefício para o cliente.',
        },
        itemSchema: [
          {
            key: 'icon',
            label: 'Ícone',
            type: 'icon',
            tab: 'content',
          },
          { key: 'title', label: 'Título', type: 'text', tab: 'content' },
          { key: 'description', label: 'Descrição', type: 'textarea', tab: 'content' },
        ],
      },
      {
        key: 'variant',
        label: 'Layout Visual',
        type: 'select',
        tab: 'style',
        options: [
          { label: 'Cards em Grade', value: 'cards' },
          { label: 'Faixa Inline', value: 'inline' },
        ],
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'MarqueeBanner',
    label: 'Marquee Banner',
    description: 'Faixa contínua com textos de destaque em movimento',
    category: 'Layout & Hero',
    childrenConfig: {
      propKey: 'items',
      containerLabel: 'Mensagens do Letreiro',
    },
    defaultProps: () => ({
      items: [
        'FREE SHIPPING WORLDWIDE',
        '30-DAY RETURNS',
        '24/7 CUSTOMER SUPPORT',
        'PREMIUM QUALITY GUARANTEED',
      ],
      separator: '•',
      speed: 20,
      direction: 'left',
      variant: 'emerald',
    }),
    fields: [
      {
        key: 'items',
        label: 'Frases em Destaque',
        type: 'array',
        tab: 'content',
        defaultItem: 'NOVA OFERTA ESPECIAL',
        itemSchema: {
          key: 'value',
          label: 'Texto',
          type: 'text',
          tab: 'content',
        },
      },
      {
        key: 'separator',
        label: 'Separador',
        type: 'text',
        tab: 'content',
        placeholder: '•',
      },
      {
        key: 'variant',
        label: 'Estilo de Fundo',
        type: 'select',
        tab: 'style',
        options: [
          { label: 'Esmeralda', value: 'emerald' },
          { label: 'Âmbar', value: 'amber' },
          { label: 'Rosa', value: 'rose' },
          { label: 'Neutro (Zinc)', value: 'zinc' },
        ],
      },
      {
        key: 'direction',
        label: 'Direção',
        type: 'select',
        tab: 'style',
        options: [
          { label: 'Esquerda', value: 'left' },
          { label: 'Direita', value: 'right' },
        ],
      },
      {
        key: 'speed',
        label: 'Velocidade (segundos por ciclo)',
        type: 'number',
        tab: 'style',
        min: 5,
        max: 60,
        step: 1,
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'TestimonialCarousel',
    label: 'Testimonials',
    description: 'Carrossel de avaliações verificadas de clientes',
    category: 'Social Proof',
    childrenConfig: {
      propKey: 'testimonials',
      containerLabel: 'Depoimentos',
      itemLabelKey: 'name',
    },
    defaultProps: () => ({
      title: 'What Customers Say',
      subtitle: 'Real reviews from verified buyers',
      autoPlayInterval: 5000,
      testimonials: [
        {
          id: 't1',
          name: 'Sarah Jenkins',
          text: 'Absolute perfection. The build quality and design exceeded all my expectations.',
          rating: 5,
          date: 'há 2 dias',
          verified: true,
        },
        {
          id: 't2',
          name: 'Marcus Vance',
          text: 'Fast delivery and outstanding customer support. Will definitely buy again!',
          rating: 5,
          date: 'há 5 dias',
          verified: true,
        },
        {
          id: 't3',
          name: 'Elena Rostova',
          text: 'Clean aesthetic and super intuitive to use. Highly recommended!',
          rating: 4.5,
          date: 'há 1 semana',
          verified: true,
        },
      ],
    }),
    fields: [
      {
        key: 'title',
        label: 'Título',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'subtitle',
        label: 'Subtítulo',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'testimonials',
        label: 'Depoimentos',
        type: 'array',
        tab: 'content',
        itemLabelKey: 'name',
        defaultItem: {
          id: 't_new',
          name: 'Novo Cliente',
          text: 'Excelente experiência de compra!',
          rating: 5,
          date: 'hoje',
          verified: true,
        },
        itemSchema: [
          { key: 'name', label: 'Nome do Cliente', type: 'text', tab: 'content' },
          { key: 'text', label: 'Depoimento', type: 'textarea', tab: 'content' },
          { key: 'rating', label: 'Nota (0 a 5)', type: 'number', tab: 'content', min: 0, max: 5, step: 0.5 },
          { key: 'date', label: 'Data', type: 'text', tab: 'content' },
          { key: 'verified', label: 'Compra Verificada', type: 'boolean', tab: 'content' },
          { key: 'avatarUrl', label: 'Avatar (opcional)', type: 'image', tab: 'content' },
          {
            key: 'imageRadius',
            label: 'Raio do Avatar / Imagem (Override)',
            type: 'radius',
            tab: 'content',
            allowInherit: true,
          },
        ],
      },
      {
        key: 'autoPlayInterval',
        label: 'Auto-play (ms, 0 desativa)',
        type: 'number',
        tab: 'style',
        min: 0,
        max: 15000,
        step: 500,
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'BrandSlider',
    label: 'Brand Slider',
    description: 'Carrossel infinito com logotipos de marcas parceiras',
    category: 'Social Proof',
    childrenConfig: {
      propKey: 'brands',
      containerLabel: 'Logos de Parceiros',
      itemLabelKey: 'name',
    },
    defaultProps: () => ({
      title: 'Trusted by Leading Brands',
      subtitle: 'Official partners around the world',
      speed: 30,
      logoHeight: 40,
      brands: [
        {
          id: 'b1',
          name: 'Onyx Studio',
          logoUrl: 'https://placehold.co/160x48/16a34a/ffffff?text=ONYX',
        },
        {
          id: 'b2',
          name: 'Vertex Labs',
          logoUrl: 'https://placehold.co/160x48/065f46/ffffff?text=VERTEX',
        },
        {
          id: 'b3',
          name: 'Nordic Co',
          logoUrl: 'https://placehold.co/160x48/1f2937/ffffff?text=NORDIC',
        },
        {
          id: 'b4',
          name: 'Aura Supply',
          logoUrl: 'https://placehold.co/160x48/047857/ffffff?text=AURA',
        },
        {
          id: 'b5',
          name: 'Kinetix',
          logoUrl: 'https://placehold.co/160x48/111827/ffffff?text=KINETIX',
        },
      ],
    }),
    fields: [
      {
        key: 'title',
        label: 'Título',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'subtitle',
        label: 'Subtítulo',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'brands',
        label: 'Marcas',
        type: 'array',
        tab: 'content',
        itemLabelKey: 'name',
        defaultItem: {
          id: 'b_new',
          name: 'Nova Marca',
          logoUrl: 'https://placehold.co/160x48/065f46/ffffff?text=BRAND',
        },
        itemSchema: [
          { key: 'name', label: 'Nome da Marca', type: 'text', tab: 'content' },
          { key: 'logoUrl', label: 'URL do Logotipo', type: 'image', tab: 'content' },
        ],
      },
      {
        key: 'speed',
        label: 'Velocidade (segundos)',
        type: 'number',
        tab: 'style',
        min: 5,
        max: 90,
        step: 5,
      },
      {
        key: 'logoHeight',
        label: 'Altura dos Logos (px)',
        type: 'number',
        tab: 'style',
        min: 20,
        max: 100,
        step: 4,
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'NewsletterBlock',
    label: 'Newsletter',
    description: 'Formulário de captura de e-mails com feedback animado',
    category: 'Conversion',
    defaultProps: () => ({
      title: 'Subscribe to Our Newsletter',
      description: 'Get 10% off your first order plus exclusive weekly offers.',
      placeholder: 'Enter your email address',
      buttonText: 'Subscribe',
      successMessage: 'Done! You will receive our news 🎉',
    }),
    fields: [
      {
        key: 'title',
        label: 'Título',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'description',
        label: 'Descrição',
        type: 'textarea',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'placeholder',
        label: 'Placeholder do E-mail',
        type: 'text',
        tab: 'content',
      },
      {
        key: 'buttonText',
        label: 'Texto do Botão',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'successMessage',
        label: 'Mensagem de Sucesso',
        type: 'text',
        tab: 'content',
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'CountdownTimer',
    label: 'Countdown',
    description: 'Cronômetro regressivo de urgência para ofertas relâmpago',
    category: 'Conversion',
    defaultProps: () => ({
      label: 'Flash Sale Ends In',
      targetDate: new Date(Date.now() + 86400000 * 2).toISOString(),
      size: 'md',
    }),
    fields: [
      {
        key: 'label',
        label: 'Rótulo Superior',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'targetDate',
        label: 'Data Alvo (ISO 8601)',
        type: 'text',
        tab: 'content',
        placeholder: '2026-12-31T23:59:59Z',
      },
      {
        key: 'size',
        label: 'Tamanho',
        type: 'select',
        tab: 'style',
        options: [
          { label: 'Pequeno (SM)', value: 'sm' },
          { label: 'Médio (MD)', value: 'md' },
          { label: 'Grande (LG)', value: 'lg' },
        ],
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'CollectionList',
    label: 'Listagem de Coleção',
    description: 'Exibe um grid dinâmico conectado a qualquer coleção do CMS',
    category: 'CMS & Dinâmico',
    defaultProps: () => ({
      title: 'Últimas Publicações',
      subtitle: 'Conteúdo atualizado dinamicamente pelo CMS',
      collectionId: 'col_blog',
      columns: 3,
      limit: 6,
      statusFilter: 'published',
      showCategory: true,
      showDateOrPrice: true,
      emptyMessage: 'Nenhum item encontrado nesta coleção.',
    }),
    fields: [
      {
        key: 'title',
        label: 'Título da Seção',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'subtitle',
        label: 'Subtítulo',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'collectionId',
        label: 'Coleção Vinculada',
        type: 'select',
        tab: 'content',
        dynamicOptions: 'collections',
        options: [],
        description: 'Escolha qual coleção do CMS alimentará esta listagem.',
      },
      {
        key: 'limit',
        label: 'Quantidade Máxima de Itens',
        type: 'number',
        tab: 'content',
        min: 1,
        max: 24,
        step: 1,
      },
      {
        key: 'statusFilter',
        label: 'Filtro de Publicação',
        type: 'select',
        tab: 'content',
        options: [
          { label: 'Somente Publicados', value: 'published' },
          { label: 'Todos (incl. Rascunhos)', value: 'all' },
        ],
      },
      {
        key: 'emptyMessage',
        label: 'Mensagem se Vazio',
        type: 'text',
        tab: 'content',
      },
      {
        key: 'columns',
        label: 'Colunas (Desktop)',
        type: 'select',
        tab: 'style',
        valueType: 'number',
        options: [
          { label: '2 Colunas', value: 2 },
          { label: '3 Colunas', value: 3 },
          { label: '4 Colunas', value: 4 },
        ],
      },
      {
        key: 'showCategory',
        label: 'Exibir Badge / Categoria',
        type: 'boolean',
        tab: 'style',
      },
      {
        key: 'showDateOrPrice',
        label: 'Exibir Data ou Preço',
        type: 'boolean',
        tab: 'style',
      },
      {
        key: 'imageRadius',
        label: 'Border Radius das Capas',
        type: 'radius',
        tab: 'style',
        allowInherit: true,
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'CollectionItemDetail',
    label: 'Detalhe do Item (Template)',
    description: 'Renderiza o item dinâmico completo em páginas /colecao/[slug]',
    category: 'CMS & Dinâmico',
    defaultProps: () => ({
      showCoverImage: true,
      showMetaBadge: true,
      backButtonLabel: 'Voltar para listagem',
      backButtonHref: '/blog',
    }),
    fields: [
      {
        key: 'backButtonLabel',
        label: 'Texto do Botão Voltar',
        type: 'text',
        tab: 'content',
        inlineEditable: true,
      },
      {
        key: 'backButtonHref',
        label: 'Rota do Botão Voltar',
        type: 'text',
        tab: 'content',
        allowPagePicker: true,
        placeholder: '/blog',
      },
      {
        key: 'showCoverImage',
        label: 'Exibir Imagem de Capa',
        type: 'boolean',
        tab: 'style',
      },
      {
        key: 'showMetaBadge',
        label: 'Exibir Metadados / Badge',
        type: 'boolean',
        tab: 'style',
      },
      {
        key: 'imageRadius',
        label: 'Border Radius da Capa',
        type: 'radius',
        tab: 'style',
        allowInherit: true,
      },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'LayoutContainer',
    label: 'Colunas / Container Livre',
    description:
      'Grid flexível com colunas e elementos atômicos (título, texto, botão, imagem, vídeo, embed)',
    category: 'Layout & Hero',
    defaultProps: () => ({ ...createDefaultLayoutContainerProps() }),
    fields: [
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'ProductDetail',
    label: 'Página de Produto (PDP)',
    description:
      'Página detalhada de produto com galeria, variações de tamanho/cor, favoritos e carrinho',
    category: 'E-commerce',
    defaultProps: () => ({
      name: 'Onyx Chrono Steel',
      sku: 'ONX-CHR-42',
      category: 'Wearables',
      price: 349,
      compareAtPrice: 429,
      installments: '10x de R$ 34,90 sem juros',
      imageUrl:
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
      gallery:
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80\nhttps://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=1000&q=80',
      description:
        'Relógio minimalista em aço escovado com vidro de safira e garantia oficial.',
      sizes: '40mm|0, 42mm|0, 44mm|40',
      colors: 'Preto Fosco:#111827, Prata Aço:#D4D4D8, Esmeralda:#16A34A',
      specs:
        'Caixa: Aço Inox 316L escovado\nVidro: Safira antirreflexo\nGarantia: 12 meses oficial Onyx',
      addToCartLabel: 'Adicionar ao Carrinho',
      backButtonLabel: 'Voltar para a vitrine',
      backButtonHref: '/',
      showSizeSelector: true,
      showColorSelector: true,
      inStock: true,
    }),
    fields: [
      { key: 'name', label: 'Nome do Produto (fallback)', type: 'text', tab: 'content' },
      { key: 'sku', label: 'SKU', type: 'text', tab: 'content' },
      { key: 'category', label: 'Categoria', type: 'text', tab: 'content' },
      { key: 'price', label: 'Preço Base', type: 'number', tab: 'content', min: 0 },
      { key: 'compareAtPrice', label: 'Preço Anterior (De)', type: 'number', tab: 'content', min: 0 },
      { key: 'installments', label: 'Parcelamento', type: 'text', tab: 'content' },
      { key: 'imageUrl', label: 'Imagem Principal', type: 'image', tab: 'content' },
      { key: 'gallery', label: 'Galeria (URLs por linha)', type: 'textarea', tab: 'content' },
      { key: 'description', label: 'Descrição Curta', type: 'textarea', tab: 'content' },
      { key: 'sizes', label: 'Tamanhos (ex: P|0, M|0, G|20)', type: 'text', tab: 'content' },
      { key: 'colors', label: 'Cores (Nome:#HEX por vírgula)', type: 'text', tab: 'content' },
      { key: 'specs', label: 'Especificações (Chave: Valor por linha)', type: 'textarea', tab: 'content' },
      { key: 'addToCartLabel', label: 'Texto do Botão Comprar', type: 'text', tab: 'content' },
      { key: 'backButtonLabel', label: 'Texto do Botão Voltar', type: 'text', tab: 'content' },
      {
        key: 'backButtonHref',
        label: 'Destino ao Voltar',
        type: 'text',
        tab: 'content',
        allowPagePicker: true,
      },
      { key: 'showSizeSelector', label: 'Exibir Seletor de Tamanhos', type: 'boolean', tab: 'style' },
      { key: 'showColorSelector', label: 'Exibir Swatches de Cores', type: 'boolean', tab: 'style' },
      { key: 'inStock', label: 'Em Estoque', type: 'boolean', tab: 'style' },
      { key: 'imageRadius', label: 'Border Radius da Galeria', type: 'radius', tab: 'style', allowInherit: true },
      CLASS_NAME_FIELD,
    ],
  },
  {
    type: 'FormBuilder',
    label: 'Construtor de Formulário',
    description:
      'Formulário dinâmico com campos customizáveis, Webhook opcional e painel de Leads no CMS',
    category: 'Conversion',
    defaultProps: () => ({ ...createDefaultFormBuilderProps() }),
    fields: [
      CLASS_NAME_FIELD,
    ],
  },
];

export const GLOBAL_HEADER_SCHEMA: readonly SchemaField[] = [
  {
    key: 'logoText',
    label: 'Texto da Marca',
    type: 'text',
    tab: 'content',
    placeholder: 'ONYX',
  },
  {
    key: 'logoAccent',
    label: 'Detalhe em Destaque',
    type: 'text',
    tab: 'content',
    placeholder: '.',
  },
  {
    key: 'links',
    label: 'Links do Menu Principal',
    type: 'array',
    tab: 'content',
    itemLabelKey: 'label',
    defaultItem: { label: 'Nova Página', href: '/' },
    itemSchema: [
      { key: 'label', label: 'Rótulo', type: 'text', tab: 'content' },
      {
        key: 'href',
        label: 'Destino (Página CMS ou URL)',
        type: 'text',
        tab: 'content',
        allowPagePicker: true,
        placeholder: '/blog ou https://...',
      },
    ],
  },
  {
    key: 'sticky',
    label: 'Fixar Header no Topo (Sticky)',
    type: 'boolean',
    tab: 'style',
  },
  {
    key: 'backgroundColor',
    label: 'Cor de Fundo do Header',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'textColor',
    label: 'Cor dos Textos e Ícones',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'borderColor',
    label: 'Cor da Borda Inferior',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'showSearch',
    label: 'Mostrar Barra de Pesquisa',
    type: 'boolean',
    tab: 'style',
  },
  {
    key: 'searchPlaceholder',
    label: 'Placeholder da Busca',
    type: 'text',
    tab: 'style',
    placeholder: 'O que você está procurando?',
  },
  {
    key: 'searchBgColor',
    label: 'Fundo da Barra de Pesquisa',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'searchBorderColor',
    label: 'Borda da Barra de Pesquisa',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'searchTextColor',
    label: 'Texto da Barra de Pesquisa',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'searchIconColor',
    label: 'Cor do Ícone da Lupa',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'searchRadius',
    label: 'Border Radius da Busca',
    type: 'radius',
    tab: 'style',
    allowInherit: true,
  },
  {
    key: 'showAccount',
    label: 'Exibir Ícone de Login / Conta',
    type: 'boolean',
    tab: 'account',
  },
  {
    key: 'accountTitle',
    label: 'Título do Card de Acesso',
    type: 'text',
    tab: 'account',
    placeholder: 'Acesse sua conta',
  },
  {
    key: 'accountSubtitle',
    label: 'Subtítulo do Card de Acesso',
    type: 'textarea',
    tab: 'account',
    placeholder: 'Acompanhe seus pedidos e favoritos.',
  },
  {
    key: 'loginButtonLabel',
    label: 'Texto do Botão Entrar',
    type: 'text',
    tab: 'account',
    placeholder: 'Entrar',
  },
  {
    key: 'registerButtonLabel',
    label: 'Texto do Botão Criar Conta',
    type: 'text',
    tab: 'account',
    placeholder: 'Criar conta',
  },
  {
    key: 'contactPhone',
    label: 'Telefone de Atendimento',
    type: 'text',
    tab: 'account',
    placeholder: '(11) 3000-4500',
  },
  {
    key: 'contactWhatsapp',
    label: 'WhatsApp',
    type: 'text',
    tab: 'account',
    placeholder: '(11) 99999-8888',
  },
  {
    key: 'contactEmail',
    label: 'E-mail de Suporte',
    type: 'text',
    tab: 'account',
    placeholder: 'suporte@loja.com.br',
  },
  {
    key: 'contactHours',
    label: 'Horário de Atendimento',
    type: 'text',
    tab: 'account',
    placeholder: 'Seg a Sex · 09h às 18h',
  },
  {
    key: 'showWishlist',
    label: 'Exibir Ícone de Favoritos',
    type: 'boolean',
    tab: 'advanced',
  },
  {
    key: 'showCart',
    label: 'Exibir Ícone do Carrinho',
    type: 'boolean',
    tab: 'advanced',
  },
  {
    key: 'freeShippingThreshold',
    label: 'Frete Grátis a partir de (R$)',
    type: 'number',
    tab: 'advanced',
    min: 0,
    max: 5000,
    step: 10,
  },
  {
    key: 'coupons',
    label: 'Cupons de Desconto Ativos',
    type: 'array',
    tab: 'advanced',
    itemLabelKey: 'code',
    defaultItem: {
      id: 'cp_new',
      code: 'BEMVINDO15',
      type: 'percent',
      value: 15,
      description: '15% OFF na primeira compra',
    },
    itemSchema: [
      { key: 'code', label: 'Código (Ex: ONYX10)', type: 'text', tab: 'advanced' },
      {
        key: 'type',
        label: 'Tipo de Desconto',
        type: 'select',
        tab: 'advanced',
        options: [
          { label: 'Porcentagem (%)', value: 'percent' },
          { label: 'Valor Fixo (R$)', value: 'fixed' },
          { label: 'Frete Grátis', value: 'free-shipping' },
        ],
      },
      {
        key: 'value',
        label: 'Valor (% ou R$)',
        type: 'number',
        tab: 'advanced',
        min: 0,
        max: 1000,
        step: 1,
      },
      {
        key: 'description',
        label: 'Descrição',
        type: 'text',
        tab: 'advanced',
      },
    ],
  },
  {
    key: 'demoCartItems',
    label: 'Produtos Iniciais no Carrinho (Demo)',
    type: 'array',
    tab: 'advanced',
    itemLabelKey: 'name',
    defaultItem: {
      id: 'demo_item',
      name: 'Produto Demo',
      price: 149,
      quantity: 1,
      imageUrl:
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
    },
    itemSchema: [
      { key: 'name', label: 'Nome', type: 'text', tab: 'advanced' },
      { key: 'price', label: 'Preço Unitário', type: 'number', tab: 'advanced', min: 1 },
      { key: 'quantity', label: 'Quantidade', type: 'number', tab: 'advanced', min: 1, max: 20 },
      { key: 'imageUrl', label: 'Imagem', type: 'image', tab: 'advanced' },
    ],
  },
  {
    key: 'checkoutMode',
    label: 'Modo de Finalização (Checkout)',
    type: 'select',
    tab: 'advanced',
    options: [
      { label: 'Simulado (Meus Pedidos)', value: 'simulated' },
      { label: 'Enviar Pedido no WhatsApp', value: 'whatsapp' },
      { label: 'Link de Checkout Externo', value: 'external-url' },
    ],
  },
  {
    key: 'checkoutWhatsappNumber',
    label: 'WhatsApp de Pedidos (ex: 5511999998888)',
    type: 'text',
    tab: 'advanced',
    placeholder: 'Se vazio, usa o WhatsApp de atendimento',
  },
  {
    key: 'checkoutExternalUrl',
    label: 'URL de Checkout Externo (Stripe / MP / Asaas)',
    type: 'text',
    tab: 'advanced',
    placeholder: 'https://checkout.seudominio.com/...',
  },
  {
    key: 'checkoutPassQueryParams',
    label: 'Anexar total/cupom/CEP via Query Params na URL',
    type: 'boolean',
    tab: 'advanced',
  },
];

export const GLOBAL_FOOTER_SCHEMA: readonly SchemaField[] = [
  {
    key: 'logoText',
    label: 'Texto da Marca',
    type: 'text',
    tab: 'content',
    placeholder: 'ONYX',
  },
  {
    key: 'logoAccent',
    label: 'Detalhe em Destaque',
    type: 'text',
    tab: 'content',
    placeholder: '.',
  },
  {
    key: 'logoImageUrl',
    label: 'Logo em Imagem (opcional)',
    type: 'image',
    tab: 'content',
    placeholder: 'https://...',
  },
  {
    key: 'description',
    label: 'Descrição Institucional',
    type: 'textarea',
    tab: 'content',
  },
  {
    key: 'columns',
    label: 'Colunas de Links',
    type: 'array',
    tab: 'content',
    itemLabelKey: 'title',
    defaultItem: {
      title: 'Nova Coluna',
      links: [{ label: 'Home', href: '/' }],
    },
    itemSchema: [
      { key: 'title', label: 'Título da Coluna', type: 'text', tab: 'content' },
      {
        key: 'links',
        label: 'Links',
        type: 'array',
        tab: 'content',
        itemLabelKey: 'label',
        defaultItem: { label: 'Novo Link', href: '/' },
        itemSchema: [
          { key: 'label', label: 'Rótulo', type: 'text', tab: 'content' },
          {
            key: 'href',
            label: 'Destino (Página CMS ou URL)',
            type: 'text',
            tab: 'content',
            allowPagePicker: true,
            placeholder: '/ ou https://...',
          },
        ],
      },
    ],
  },
  {
    key: 'phone',
    label: 'Telefone',
    type: 'text',
    tab: 'content',
    placeholder: '(11) 3000-4500',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    type: 'text',
    tab: 'content',
    placeholder: '(11) 99999-8888',
  },
  {
    key: 'email',
    label: 'E-mail de Contato',
    type: 'text',
    tab: 'content',
    placeholder: 'contato@loja.com.br',
  },
  {
    key: 'address',
    label: 'Endereço',
    type: 'text',
    tab: 'content',
    placeholder: 'Av. Paulista, 1400 · São Paulo, SP',
  },
  {
    key: 'cnpj',
    label: 'CNPJ / Registro',
    type: 'text',
    tab: 'content',
    placeholder: 'CNPJ 00.000.000/0001-00',
  },
  {
    key: 'copyrightText',
    label: 'Texto de Copyright',
    type: 'text',
    tab: 'content',
    placeholder: '© 2026 Sua Marca. Todos os direitos reservados.',
  },
  {
    key: 'socialLinks',
    label: 'Redes Sociais',
    type: 'array',
    tab: 'content',
    itemLabelKey: 'label',
    defaultItem: {
      id: 'soc_new',
      platform: 'instagram',
      label: 'Instagram',
      url: 'https://instagram.com',
    },
    itemSchema: [
      {
        key: 'platform',
        label: 'Plataforma',
        type: 'select',
        tab: 'content',
        options: [
          { label: 'Instagram', value: 'instagram' },
          { label: 'WhatsApp', value: 'whatsapp' },
          { label: 'YouTube', value: 'youtube' },
          { label: 'LinkedIn', value: 'linkedin' },
          { label: 'TikTok', value: 'tiktok' },
          { label: 'X / Twitter', value: 'x' },
        ],
      },
      { key: 'label', label: 'Nome / Tooltip', type: 'text', tab: 'content' },
      { key: 'url', label: 'URL do Perfil', type: 'text', tab: 'content' },
    ],
  },
  {
    key: 'backgroundColor',
    label: 'Cor de Fundo do Footer',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'textColor',
    label: 'Cor do Texto do Footer',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'borderColor',
    label: 'Cor da Borda Superior',
    type: 'color',
    tab: 'style',
  },
  {
    key: 'showNewsletter',
    label: 'Exibir Mini Newsletter no Footer',
    type: 'boolean',
    tab: 'advanced',
  },
  {
    key: 'newsletterTitle',
    label: 'Título da Newsletter',
    type: 'text',
    tab: 'advanced',
  },
  {
    key: 'newsletterDescription',
    label: 'Subtítulo da Newsletter',
    type: 'text',
    tab: 'advanced',
  },
  {
    key: 'newsletterPlaceholder',
    label: 'Placeholder do E-mail',
    type: 'text',
    tab: 'advanced',
  },
  {
    key: 'newsletterButtonText',
    label: 'Botão da Newsletter',
    type: 'text',
    tab: 'advanced',
  },
  {
    key: 'showPaymentPix',
    label: 'Selo de Pagamento: Pix',
    type: 'boolean',
    tab: 'advanced',
  },
  {
    key: 'showPaymentCard',
    label: 'Selo de Pagamento: Cartão',
    type: 'boolean',
    tab: 'advanced',
  },
  {
    key: 'showPaymentBoleto',
    label: 'Selo de Pagamento: Boleto',
    type: 'boolean',
    tab: 'advanced',
  },
  {
    key: 'showSecureBadge',
    label: 'Exibir Selo de Site Seguro',
    type: 'boolean',
    tab: 'advanced',
  },
  {
    key: 'secureBadgeLabel',
    label: 'Texto do Selo Seguro',
    type: 'text',
    tab: 'advanced',
    placeholder: 'Compra 100% Segura · SSL',
  },
];

export const BLOCK_CATEGORIES: readonly BlockCategory[] = [
  'E-commerce',
  'Layout & Hero',
  'Social Proof',
  'Conversion',
  'CMS & Dinâmico',
  'Plugins',
];

export const BLOCK_REGISTRY_MAP: Record<string, BlockSchemaDefinition> =
  BLOCK_REGISTRY_LIST.reduce(
    (acc, def) => {
      acc[def.type] = def;
      return acc;
    },
    {} as Record<string, BlockSchemaDefinition>
  );

export function getAllBlockSchemas(
  enabledPluginIds?: readonly string[]
): BlockSchemaDefinition[] {
  const plugins = getRegisteredPlugins();
  const pluginSchemas: BlockSchemaDefinition[] = [];
  for (const plugin of plugins) {
    if (enabledPluginIds && !enabledPluginIds.includes(plugin.id)) {
      continue;
    }
    if (plugin.blocks) {
      for (const blk of plugin.blocks) {
        pluginSchemas.push(blk.schema);
      }
    }
  }
  return [...BLOCK_REGISTRY_LIST, ...pluginSchemas];
}

export function getBlockSchema(type: BuilderBlockType): BlockSchemaDefinition {
  const core = BLOCK_REGISTRY_MAP[type];
  if (core) return core;
  const fromPlugin = getPluginBlockRegistration(type);
  if (fromPlugin) return fromPlugin.schema;
  return {
    type,
    label: String(type),
    description: 'Bloco personalizado',
    category: 'Plugins',
    defaultProps: () => ({}),
    fields: [],
  };
}

export function getDefaultPropsForBlock(
  type: BuilderBlockType
): Record<string, unknown> {
  const core = BLOCK_REGISTRY_MAP[type];
  if (core) return core.defaultProps();
  const fromPlugin = getPluginBlockRegistration(type);
  if (fromPlugin) return fromPlugin.schema.defaultProps();
  return {};
}
