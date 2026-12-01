import {
  DEFAULT_SITE_THEME,
  deepClone,
  type BuilderBlock,
  type SiteThemeTokens,
} from '../store/types';
import type {
  CmsCollection,
  CmsCollectionItem,
  CmsPage,
  CmsProjectData,
  MediaAsset,
} from './types';

export interface SeedProjectOptions {
  initialHomeBlocks?: BuilderBlock[];
  initialTheme?: Partial<SiteThemeTokens>;
}

const DEFAULT_HOME_BLOCKS: BuilderBlock[] = [
  {
    id: 'seed_hero_1',
    type: 'HeroBanner',
    props: {
      title: 'Experiências Digitais Sem Limites',
      description:
        'Construa lojas e portais de conteúdo com blocos Onyx UI, coleções dinâmicas e publicação instantânea.',
      buttonText: 'Explorar Coleção',
      imageUrl:
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1600&auto=format&fit=crop',
    },
  },
  {
    id: 'seed_products_1',
    type: 'ProductShowcase',
    props: {
      title: 'Destaques da Temporada',
      subtitle: 'Curadoria com acabamento premium',
      products: [
        {
          id: 'p1',
          name: 'Minimalist Watch',
          price: 299,
          installments: '10x de $29.90',
          imageUrl:
            'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
          badge: 'Best Seller',
        },
        {
          id: 'p2',
          name: 'Wireless Headphones',
          price: 199,
          installments: '10x de $19.90',
          imageUrl:
            'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
          badge: 'New',
        },
        {
          id: 'p3',
          name: 'Leather Sneakers',
          price: 149,
          installments: '6x de $24.83',
          imageUrl:
            'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
        },
      ],
    },
  },
  {
    id: 'seed_features_1',
    type: 'FeatureGrid',
    props: {
      title: 'Por que escolher a Onyx',
      subtitle: 'Velocidade, estética e performance de ponta a ponta',
      variant: 'cards',
      features: [
        {
          id: 'f1',
          icon: 'Truck',
          title: 'Frete Expresso Grátis',
          description: 'Em todos os pedidos acima de $100.',
        },
        {
          id: 'f2',
          icon: 'Headphones',
          title: 'Suporte Prioritário 24/7',
          description: 'Especialistas prontos para ajudar.',
        },
        {
          id: 'f3',
          icon: 'ShieldCheck',
          title: 'Garantia de 30 Dias',
          description: 'Devolução simples e sem burocracia.',
        },
        {
          id: 'f4',
          icon: 'Zap',
          title: 'Checkout Instantâneo',
          description: 'Experiência fluida em qualquer tela.',
        },
      ],
    },
  },
];

export function createSeedCmsProject(
  options?: SeedProjectOptions
): CmsProjectData {
  const now = new Date().toISOString();

  const homeBlocks =
    options?.initialHomeBlocks !== undefined
      ? deepClone(options.initialHomeBlocks)
      : deepClone(DEFAULT_HOME_BLOCKS);

  const collections: CmsCollection[] = [
    {
      id: 'col_blog',
      name: 'Blog Posts',
      slug: 'blog',
      description: 'Artigos editoriais, novidades e guias de produto.',
      createdAt: now,
      updatedAt: now,
      fields: [
        {
          id: 'fld_cover',
          key: 'coverImage',
          label: 'Imagem de Capa',
          type: 'image',
          required: true,
        },
        {
          id: 'fld_cat',
          key: 'category',
          label: 'Categoria',
          type: 'select',
          options: ['Design', 'Tecnologia', 'E-commerce'],
        },
        {
          id: 'fld_excerpt',
          key: 'excerpt',
          label: 'Resumo',
          type: 'textarea',
          required: true,
        },
        {
          id: 'fld_content',
          key: 'content',
          label: 'Conteúdo Completo',
          type: 'richtext',
        },
        {
          id: 'fld_date',
          key: 'publishedDate',
          label: 'Data de Publicação',
          type: 'date',
        },
        {
          id: 'fld_featured',
          key: 'featured',
          label: 'Artigo em Destaque',
          type: 'boolean',
        },
      ],
    },
    {
      id: 'col_products',
      name: 'Catálogo de Produtos',
      slug: 'produtos',
      description: 'Produtos gerenciados dinamicamente pelo CMS.',
      createdAt: now,
      updatedAt: now,
      fields: [
        {
          id: 'fld_p_img',
          key: 'image',
          label: 'Foto do Produto',
          type: 'image',
          required: true,
        },
        {
          id: 'fld_p_price',
          key: 'price',
          label: 'Preço (USD)',
          type: 'number',
          required: true,
        },
        {
          id: 'fld_p_cat',
          key: 'category',
          label: 'Categoria',
          type: 'select',
          options: ['Wearables', 'Áudio', 'Lifestyle'],
        },
        {
          id: 'fld_p_desc',
          key: 'summary',
          label: 'Descrição',
          type: 'richtext',
        },
        {
          id: 'fld_p_stock',
          key: 'inStock',
          label: 'Disponível em Estoque',
          type: 'boolean',
        },
      ],
    },
  ];

  const collectionItems: CmsCollectionItem[] = [
    {
      id: 'item_blog_1',
      collectionId: 'col_blog',
      title: 'Design Systems para E-commerce em 2026',
      slug: 'design-systems-2026',
      status: 'published',
      createdAt: now,
      updatedAt: now,
      data: {
        coverImage:
          'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1200&q=80',
        category: 'Design',
        excerpt:
          'Como tokens semânticos e blocos orientados a schema aceleram times de produto e marketing.',
        content:
          '## Arquitetura orientada a blocos\n\nUm Design System moderno conecta componentes visuais diretamente a schemas declarativos.\n\n- **Consistência visual:** tokens de cor, tipografia e raio propagam em toda a loja.\n- **Autonomia editorial:** equipes publicam páginas sem depender de deploy manual.',
        publishedDate: '2026-11-18',
        featured: true,
      },
    },
    {
      id: 'item_blog_2',
      collectionId: 'col_blog',
      title: 'Otimizando Conversão com Layouts Dinâmicos',
      slug: 'otimizando-conversao-layouts',
      status: 'published',
      createdAt: now,
      updatedAt: now,
      data: {
        coverImage:
          'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
        category: 'E-commerce',
        excerpt:
          'Estratégias práticas para combinar provas sociais, contagem regressiva e vitrines enxutas.',
        content:
          '## Foco em velocidade e clareza\n\nReduzir atrito visual aumenta a taxa de adição ao carrinho.\n\nTeste variações em modo rascunho antes de publicar a versão oficial da sua vitrine.',
        publishedDate: '2026-11-24',
        featured: false,
      },
    },
    {
      id: 'item_blog_3',
      collectionId: 'col_blog',
      title: 'Performance Core Web Vitals no Varejo Digital',
      slug: 'core-web-vitals-varejo',
      status: 'published',
      createdAt: now,
      updatedAt: now,
      data: {
        coverImage:
          'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
        category: 'Tecnologia',
        excerpt:
          'Imagens WebP responsivas e hidratação leve mantêm o LCP abaixo de 1,5 segundo.',
        content:
          '## Cada milissegundo importa\n\nCompactar imagens no upload e isolar CSS garante renderização instantânea tanto no desktop quanto no mobile.',
        publishedDate: '2026-11-29',
        featured: false,
      },
    },
    {
      id: 'item_prod_1',
      collectionId: 'col_products',
      title: 'Onyx Chrono Steel',
      slug: 'onyx-chrono-steel',
      status: 'published',
      createdAt: now,
      updatedAt: now,
      data: {
        image:
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
        price: 349,
        category: 'Wearables',
        summary: 'Relógio minimalista em aço escovado com vidro de safira.',
        inStock: true,
      },
    },
    {
      id: 'item_prod_2',
      collectionId: 'col_products',
      title: 'Studio ANC Headphones',
      slug: 'studio-anc-headphones',
      status: 'published',
      createdAt: now,
      updatedAt: now,
      data: {
        image:
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        price: 229,
        category: 'Áudio',
        summary: 'Cancelamento ativo de ruído com 40h de bateria contínua.',
        inStock: true,
      },
    },
    {
      id: 'item_prod_3',
      collectionId: 'col_products',
      title: 'Runner Knit Edition',
      slug: 'runner-knit-edition',
      status: 'published',
      createdAt: now,
      updatedAt: now,
      data: {
        image:
          'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
        price: 169,
        category: 'Lifestyle',
        summary: 'Tênis leve com solado responsivo de alta durabilidade.',
        inStock: true,
      },
    },
  ];

  const pages: CmsPage[] = [
    {
      id: 'page_home',
      title: 'Home',
      slug: '/',
      isHome: true,
      status: 'published',
      kind: 'static',
      draftContent: homeBlocks,
      publishedContent: deepClone(homeBlocks),
      publishedAt: now,
      hasUnpublishedChanges: false,
      layout: {
        showGlobalHeader: true,
        showGlobalFooter: true,
      },
      seo: {
        metaTitle: 'Onyx Store — Design & Performance',
        metaDescription:
          'Descubra produtos selecionados com design minimalista e experiência de compra instantânea.',
        ogImage:
          'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop',
        canonicalUrl: 'https://onyxstore.example.com/',
        noIndex: false,
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'page_blog',
      title: 'Blog',
      slug: '/blog',
      isHome: false,
      status: 'published',
      kind: 'static',
      draftContent: [
        {
          id: 'blog_list_1',
          type: 'CollectionList',
          props: {
            title: 'Jornal Onyx',
            subtitle: 'Artigos sobre design systems, e-commerce e tecnologia',
            collectionId: 'col_blog',
            columns: 3,
            limit: 6,
            statusFilter: 'published',
            showCategory: true,
            showDateOrPrice: true,
            emptyMessage: 'Nenhum artigo publicado nesta coleção ainda.',
          },
        },
        {
          id: 'blog_newsletter_1',
          type: 'NewsletterBlock',
          props: {
            title: 'Receba novos artigos',
            description: 'Curadoria semanal direto no seu e-mail, sem spam.',
            placeholder: 'voce@empresa.com',
            buttonText: 'Inscrever-se',
            successMessage: 'Inscrição confirmada!',
          },
        },
      ],
      publishedContent: [
        {
          id: 'blog_list_1',
          type: 'CollectionList',
          props: {
            title: 'Jornal Onyx',
            subtitle: 'Artigos sobre design systems, e-commerce e tecnologia',
            collectionId: 'col_blog',
            columns: 3,
            limit: 6,
            statusFilter: 'published',
            showCategory: true,
            showDateOrPrice: true,
            emptyMessage: 'Nenhum artigo publicado nesta coleção ainda.',
          },
        },
        {
          id: 'blog_newsletter_1',
          type: 'NewsletterBlock',
          props: {
            title: 'Receba novos artigos',
            description: 'Curadoria semanal direto no seu e-mail, sem spam.',
            placeholder: 'voce@empresa.com',
            buttonText: 'Inscrever-se',
            successMessage: 'Inscrição confirmada!',
          },
        },
      ],
      publishedAt: now,
      hasUnpublishedChanges: false,
      layout: {
        showGlobalHeader: true,
        showGlobalFooter: true,
      },
      seo: {
        metaTitle: 'Blog — Onyx Store',
        metaDescription:
          'Histórias, bastidores de produto e guias práticos publicados pela equipe Onyx.',
        ogImage:
          'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1200&q=80',
        canonicalUrl: 'https://onyxstore.example.com/blog',
        noIndex: false,
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'page_blog_template',
      title: 'Artigo (Template)',
      slug: '/blog/[slug]',
      isHome: false,
      status: 'published',
      kind: 'collection-template',
      boundCollectionId: 'col_blog',
      draftContent: [
        {
          id: 'blog_detail_1',
          type: 'CollectionItemDetail',
          props: {
            showCoverImage: true,
            showMetaBadge: true,
            backButtonLabel: 'Voltar para o Blog',
            backButtonHref: '/blog',
          },
        },
        {
          id: 'blog_detail_cta',
          type: 'NewsletterBlock',
          props: {
            title: 'Curtiu este conteúdo?',
            description: 'Assine nossa newsletter para receber os próximos lançamentos.',
            placeholder: 'seu@email.com',
            buttonText: 'Assinar',
            successMessage: 'Obrigado por assinar!',
          },
        },
      ],
      publishedContent: [
        {
          id: 'blog_detail_1',
          type: 'CollectionItemDetail',
          props: {
            showCoverImage: true,
            showMetaBadge: true,
            backButtonLabel: 'Voltar para o Blog',
            backButtonHref: '/blog',
          },
        },
        {
          id: 'blog_detail_cta',
          type: 'NewsletterBlock',
          props: {
            title: 'Curtiu este conteúdo?',
            description: 'Assine nossa newsletter para receber os próximos lançamentos.',
            placeholder: 'seu@email.com',
            buttonText: 'Assinar',
            successMessage: 'Obrigado por assinar!',
          },
        },
      ],
      publishedAt: now,
      hasUnpublishedChanges: false,
      layout: {
        showGlobalHeader: true,
        showGlobalFooter: true,
      },
      seo: {
        metaTitle: '{{title}} — Blog Onyx',
        metaDescription: 'Leia o artigo completo no Jornal Onyx.',
        ogImage: '',
        canonicalUrl: '',
        noIndex: false,
      },
      createdAt: now,
      updatedAt: now,
    },
  ];

  const media: MediaAsset[] = [
    {
      id: 'media_1',
      name: 'Abstract Emerald Wave',
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1600&auto=format&fit=crop',
      alt: 'Arte abstrata escura com formas fluidas',
      mimeType: 'image/jpeg',
      width: 1600,
      height: 1067,
      createdAt: now,
    },
    {
      id: 'media_2',
      name: 'Minimalist Watch',
      url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      alt: 'Relógio minimalista em fundo claro',
      mimeType: 'image/jpeg',
      width: 800,
      height: 800,
      createdAt: now,
    },
    {
      id: 'media_3',
      name: 'Studio Headphones',
      url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      alt: 'Headphone sem fio preto',
      mimeType: 'image/jpeg',
      width: 800,
      height: 800,
      createdAt: now,
    },
    {
      id: 'media_4',
      name: 'Performance Sneakers',
      url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
      alt: 'Tênis esportivo vermelho em destaque',
      mimeType: 'image/jpeg',
      width: 800,
      height: 800,
      createdAt: now,
    },
    {
      id: 'media_5',
      name: 'Design System Workspace',
      url: 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1200&q=80',
      alt: 'Paleta e layout de design em mesa criativa',
      mimeType: 'image/jpeg',
      width: 1200,
      height: 800,
      createdAt: now,
    },
    {
      id: 'media_6',
      name: 'Analytics Dashboard',
      url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
      alt: 'Laptop exibindo métricas de e-commerce',
      mimeType: 'image/jpeg',
      width: 1200,
      height: 800,
      createdAt: now,
    },
  ];

  return {
    pages,
    globalHeader: {
      slot: 'header',
      enabled: true,
      updatedAt: now,
      props: {
        logoText: 'ONYX',
        logoAccent: '.',
        links: [
          { label: 'Home', href: '/' },
          { label: 'Blog', href: '/blog' },
          { label: 'Lançamentos', href: '/#seed_products_1' },
          { label: 'Diferenciais', href: '/#seed_features_1' },
        ],
        cartCount: 2,
        wishlistCount: 1,
      },
    },
    globalFooter: {
      slot: 'footer',
      enabled: true,
      updatedAt: now,
      props: {
        logoText: 'ONYX',
        logoAccent: '.',
        description:
          'Plataforma visual e CMS modular construída com Onyx UI Components.',
        columns: [
          {
            title: 'Navegação',
            links: [
              { label: 'Página Inicial', href: '/' },
              { label: 'Jornal & Blog', href: '/blog' },
            ],
          },
          {
            title: 'Institucional',
            links: [
              { label: 'Sobre a Onyx', href: '/' },
              { label: 'Sustentabilidade', href: '/blog' },
            ],
          },
          {
            title: 'Suporte',
            links: [
              { label: 'Central de Ajuda', href: 'https://example.com/ajuda' },
              { label: 'Política de Troca', href: 'https://example.com/trocas' },
            ],
          },
        ],
      },
    },
    symbols: [],
    collections,
    collectionItems,
    media,
    siteTheme: {
      ...DEFAULT_SITE_THEME,
      ...options?.initialTheme,
    },
    releases: [
      {
        id: 'rel_seed_home_1',
        pageId: 'page_home',
        versionNumber: 1,
        note: 'Release inicial da Home',
        publishedAt: now,
        snapshot: deepClone(homeBlocks),
        seoSnapshot: deepClone(pages[0].seo),
      },
    ],
    enabledPluginIds: ['saas-blocks-pack'],
    pluginSettings: {
      'whatsapp-widget': {
        phone: '5511999999999',
        message: 'Olá! Gostaria de saber mais sobre os produtos.',
        buttonLabel: 'Fale conosco',
        position: 'bottom-right',
      },
      'analytics-pixel': {
        ga4MeasurementId: 'G-ONYXDEMO01',
        metaPixelId: '',
      },
    },
  };
}
