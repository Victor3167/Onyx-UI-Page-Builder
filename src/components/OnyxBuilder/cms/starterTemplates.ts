import { generateBuilderId, type BuilderBlock } from '../store/types';

export type PageStarterTemplateId =
  | 'blank'
  | 'saas-landing'
  | 'ecommerce-home'
  | 'launch-capture'
  | 'about-institutional'
  | 'product-pdp';

export interface PageStarterTemplate {
  id: PageStarterTemplateId;
  name: string;
  description: string;
  badge: string;
  blockLabels: readonly string[];
  buildBlocks: () => BuilderBlock[];
}

function futureIsoDate(daysAhead: number): string {
  return new Date(Date.now() + 86400000 * daysAhead).toISOString();
}

export const PAGE_STARTER_TEMPLATES: readonly PageStarterTemplate[] = [
  {
    id: 'blank',
    name: 'Página em Branco',
    description: 'Comece do zero com total liberdade para montar suas seções.',
    badge: '0 blocos',
    blockLabels: ['Canvas livre'],
    buildBlocks: () => [],
  },
  {
    id: 'saas-landing',
    name: 'Landing Page SaaS',
    description:
      'Estrutura completa de conversão com Hero, Benefícios, Tabela de Preços, Depoimentos, FAQ e Newsletter.',
    badge: '6 blocos',
    blockLabels: [
      'Hero Banner',
      'Diferenciais',
      'Tabela de Preços',
      'Depoimentos',
      'FAQ',
      'Newsletter',
    ],
    buildBlocks: () => [
      {
        id: generateBuilderId('blk'),
        type: 'HeroBanner',
        customLabel: 'Hero SaaS Principal',
        props: {
          title: 'Automatize sua operação e escale suas vendas sem complicação',
          description:
            'Centralize páginas, campanhas, estoque e atendimento em uma única plataforma de alta performance.',
          buttonText: 'Começar Teste Grátis',
          imageUrl:
            'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=2000&q=80',
        },
        wrapperStyle: {
          backgroundWidth: 'full-bleed',
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'FeatureGrid',
        customLabel: 'Diferenciais da Plataforma',
        props: {
          title: 'Por que times modernos escolhem nossa plataforma',
          subtitle: 'Recursos pensados para acelerar lançamentos e reduzir custos operacionais',
          variant: 'cards',
          features: [
            {
              id: generateBuilderId('feat'),
              icon: 'Rocket',
              title: 'Publicação Instantânea',
              description:
                'Crie e publique novas páginas de campanha em minutos sem depender de deploys manuais.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'Zap',
              title: 'Performance Extrema',
              description:
                'Carregamento ultrarrápido com arquitetura otimizada para SEO e Core Web Vitals.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'Layers',
              title: 'Componentes Reutilizáveis',
              description:
                'Sincronize cabeçalhos, rodapés e blocos globais em todo o seu site com um clique.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'ShieldCheck',
              title: 'Segurança e Rollback',
              description:
                'Histórico completo de versões publicadas com restauração instantânea a qualquer momento.',
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'PricingTable',
        customLabel: 'Planos e Assinaturas',
        props: {
          title: 'Planos transparentes para cada estágio',
          subtitle: 'Sem taxas ocultas. Mude de plano ou cancele quando quiser.',
          plans: [
            {
              id: 'plan_starter',
              name: 'Essencial',
              price: 'R$ 79',
              period: '/mês',
              description: 'Ideal para projetos em validação e pequenas operações.',
              featuresText:
                'Até 10 páginas ativas\nEditor visual completo\nSuporte por e-mail',
              ctaText: 'Iniciar no Essencial',
              highlighted: false,
            },
            {
              id: 'plan_growth',
              name: 'Pro Studio',
              price: 'R$ 189',
              period: '/mês',
              description: 'Nosso plano mais popular para empresas em crescimento.',
              featuresText:
                'Páginas e coleções ilimitadas\nTestes A/B nativos e Releases\nCopiloto de IA + Exportação TSX',
              ctaText: 'Testar 14 Dias Grátis',
              highlighted: true,
            },
            {
              id: 'plan_scale',
              name: 'Enterprise',
              price: 'Sob consulta',
              period: '',
              description: 'Infraestrutura dedicada, SLA garantido e governança.',
              featuresText:
                'Múltiplos domínios e times\nAuditoria avançada e SSO\nGerente de conta dedicado',
              ctaText: 'Falar com Especialista',
              highlighted: false,
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'TestimonialCarousel',
        customLabel: 'Prova Social de Clientes',
        props: {
          title: 'Histórias reais de quem já usa',
          subtitle: 'Mais de 1.200 empresas confiam na nossa tecnologia todos os dias',
          autoPlayInterval: 5000,
          testimonials: [
            {
              id: generateBuilderId('test'),
              name: 'Mariana Costa · Head de Growth',
              text: 'Reduzimos de 2 semanas para 40 minutos o tempo entre a ideia de uma campanha e a página no ar.',
              rating: 5,
              date: 'há 3 dias',
              verified: true,
            },
            {
              id: generateBuilderId('test'),
              name: 'Rafael Almeida · CTO',
              text: 'A exportação limpa em React + Tailwind e o versionamento com rollback deram total tranquilidade ao time técnico.',
              rating: 5,
              date: 'há 1 semana',
              verified: true,
            },
            {
              id: generateBuilderId('test'),
              name: 'Camila Ferreira · Fundadora',
              text: 'Nossa taxa de conversão subiu 34% já no primeiro mês usando os testes A/B nativos por seção.',
              rating: 5,
              date: 'há 2 semanas',
              verified: true,
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'FaqAccordion',
        customLabel: 'Perguntas Frequentes',
        props: {
          title: 'Dúvidas Frequentes',
          subtitle: 'Tudo o que você precisa saber antes de começar',
          items: [
            {
              id: generateBuilderId('faq'),
              question: 'Preciso saber programar para editar as páginas?',
              answer:
                'Não. Todo o conteúdo, cores, imagens e seções podem ser editados visualmente no estúdio com preview ao vivo.',
            },
            {
              id: generateBuilderId('faq'),
              question: 'Posso exportar o código fonte para meu projeto React?',
              answer:
                'Sim! Você pode gerar o código TSX limpo com Tailwind CSS ou consumir o JSON Headless via API.',
            },
            {
              id: generateBuilderId('faq'),
              question: 'Existe fidelidade ou multa de cancelamento?',
              answer:
                'Nenhuma. Os planos mensais podem ser cancelados ou ajustados a qualquer momento sem custos adicionais.',
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'NewsletterBlock',
        customLabel: 'Newsletter SaaS',
        props: {
          title: 'Receba conteúdos exclusivos sobre crescimento digital',
          description:
            'Assine nossa newsletter semanal e ganhe acesso antecipado a novos recursos e templates.',
          placeholder: 'Seu melhor e-mail corporativo',
          buttonText: 'Quero Receber',
          successMessage: 'Inscrição confirmada! Confira sua caixa de entrada.',
        },
      },
    ],
  },
  {
    id: 'ecommerce-home',
    name: 'Home de E-commerce',
    description:
      'Vitrine pronta para loja virtual com Hero, Categorias, Produtos em destaque, Oferta e Marcas.',
    badge: '5 blocos',
    blockLabels: [
      'Hero Banner',
      'Categorias',
      'Vitrine de Produtos',
      'Banner Promo',
      'Marcas Parceiras',
    ],
    buildBlocks: () => [
      {
        id: generateBuilderId('blk'),
        type: 'HeroBanner',
        customLabel: 'Hero Loja',
        props: {
          title: 'Nova Coleção Essencial 2026',
          description:
            'Design atemporal, materiais premium e entrega expressa para todo o Brasil em até 48h.',
          buttonText: 'Ver Lançamentos',
          imageUrl:
            'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=2000&q=80',
        },
        wrapperStyle: {
          backgroundWidth: 'full-bleed',
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'CategoryGrid',
        customLabel: 'Grade de Categorias',
        props: {
          title: 'Compre por Categoria',
          subtitle: 'Navegue pelas linhas mais procuradas da loja',
          columns: 4,
          categories: [
            {
              id: generateBuilderId('cat'),
              name: 'Relógios & Estilo',
              subtitle: '28 itens',
              imageUrl:
                'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
            },
            {
              id: generateBuilderId('cat'),
              name: 'Áudio & Tech',
              subtitle: '19 itens',
              imageUrl:
                'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
            },
            {
              id: generateBuilderId('cat'),
              name: 'Calçados',
              subtitle: '34 itens',
              imageUrl:
                'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
            },
            {
              id: generateBuilderId('cat'),
              name: 'Acessórios',
              subtitle: '42 itens',
              imageUrl:
                'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'ProductShowcase',
        customLabel: 'Produtos em Destaque',
        props: {
          title: 'Mais Vendidos da Semana',
          subtitle: 'Peças selecionadas com envio imediato e garantia oficial',
          products: [
            {
              id: generateBuilderId('prod'),
              name: 'Relógio Minimalist Chrono',
              price: 349,
              installments: '10x de R$ 34,90 sem juros',
              imageUrl:
                'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
              badge: 'Mais Vendido',
            },
            {
              id: generateBuilderId('prod'),
              name: 'Headphone Studio Wireless',
              price: 499,
              installments: '10x de R$ 49,90 sem juros',
              imageUrl:
                'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
              badge: 'Lançamento',
            },
            {
              id: generateBuilderId('prod'),
              name: 'Tênis Urban Runner Pro',
              price: 289,
              installments: '6x de R$ 48,16 sem juros',
              imageUrl:
                'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'PromoBanner',
        customLabel: 'Banner Promocional',
        props: {
          headline: 'Semana do Cliente · Até 40% OFF',
          description:
            'Use o cupom ONYX10 no carrinho para garantir desconto extra e frete grátis acima de R$ 299.',
          buttonText: 'Aproveitar Ofertas',
          badge: '40% OFF',
          imageUrl:
            'https://images.unsplash.com/photo-1483985988635-f67771d675b9?auto=format&fit=crop&w=1400&q=80',
          variant: 'emerald',
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'BrandSlider',
        customLabel: 'Marcas Oficiais',
        props: {
          title: 'Marcas e Parceiros Oficiais',
          subtitle: 'Curadoria com garantia e procedência comprovada',
          speed: 28,
          logoHeight: 40,
          brands: [
            {
              id: generateBuilderId('brand'),
              name: 'Onyx Studio',
              logoUrl: 'https://placehold.co/160x48/16a34a/ffffff?text=ONYX',
            },
            {
              id: generateBuilderId('brand'),
              name: 'Nordic Gear',
              logoUrl: 'https://placehold.co/160x48/065f46/ffffff?text=NORDIC',
            },
            {
              id: generateBuilderId('brand'),
              name: 'Aura Design',
              logoUrl: 'https://placehold.co/160x48/111827/ffffff?text=AURA',
            },
            {
              id: generateBuilderId('brand'),
              name: 'Kinetix Lab',
              logoUrl: 'https://placehold.co/160x48/047857/ffffff?text=KINETIX',
            },
          ],
        },
      },
    ],
  },
  {
    id: 'launch-capture',
    name: 'Página de Captura / Lançamento',
    description:
      'Página focada em urgência e lista VIP com Cronômetro, Hero, Benefícios e Captura de Leads.',
    badge: '4 blocos',
    blockLabels: ['Cronômetro', 'Hero Banner', 'Benefícios', 'Newsletter VIP'],
    buildBlocks: () => [
      {
        id: generateBuilderId('blk'),
        type: 'CountdownTimer',
        customLabel: 'Contagem do Lançamento',
        props: {
          label: 'O Lote VIP de Lançamento Encerra Em',
          targetDate: futureIsoDate(14),
          size: 'md',
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'HeroBanner',
        customLabel: 'Hero Lançamento',
        props: {
          title: 'Garanta acesso antecipado com condição exclusiva de fundador',
          description:
            'Entre para a lista prioritária e receba 30% de desconto na abertura oficial das vagas.',
          buttonText: 'Entrar na Lista VIP',
          imageUrl:
            'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=2000&q=80',
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'FeatureGrid',
        customLabel: 'O que Você Recebe',
        props: {
          title: 'Benefícios do Lote Fundador',
          subtitle: 'Vantagens válidas apenas durante a janela de pré-venda',
          variant: 'cards',
          features: [
            {
              id: generateBuilderId('feat'),
              icon: 'Crown',
              title: 'Condição Vitalícia',
              description: 'Assegure o valor promocional sem reajustes surpresa.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'Gift',
              title: 'Bônus Exclusivos',
              description: 'Kit completo de templates e consultoria inicial de onboarding.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'Clock',
              title: 'Acesso Imediato',
              description: 'Link liberado antes da abertura para o público geral.',
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'NewsletterBlock',
        customLabel: 'Formulário VIP',
        props: {
          title: 'Reserve sua vaga agora mesmo',
          description:
            'Cadastre seu e-mail para receber o link secreto de abertura assim que o cronômetro zerar.',
          placeholder: 'Digite seu melhor e-mail',
          buttonText: 'Garantir Vaga VIP',
          successMessage: 'Vaga reservada na lista VIP! Fique de olho no seu e-mail.',
        },
      },
    ],
  },
  {
    id: 'about-institutional',
    name: 'Institucional / Sobre',
    description:
      'Página corporativa elegante com Manifesto/Hero, Pilares da Marca, Avaliações e Contato.',
    badge: '4 blocos',
    blockLabels: ['Hero Institucional', 'Pilares', 'Depoimentos', 'Contato'],
    buildBlocks: () => [
      {
        id: generateBuilderId('blk'),
        type: 'HeroBanner',
        customLabel: 'Sobre a Marca',
        props: {
          title: 'Construindo produtos digitais com design, ética e performance',
          description:
            'Nascemos com a missão de unir engenharia sólida e experiência de uso memorável para negócios em todo o país.',
          buttonText: 'Conhecer Nossa História',
          imageUrl:
            'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=2000&q=80',
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'FeatureGrid',
        customLabel: 'Nossos Pilares',
        props: {
          title: 'Os Pilares do Nosso Trabalho',
          subtitle: 'Valores que guiam cada entrega, atendimento e parceria',
          variant: 'cards',
          features: [
            {
              id: generateBuilderId('feat'),
              icon: 'Gem',
              title: 'Qualidade Sem Atalhos',
              description: 'Cada detalhe visual e técnico passa por revisão rigorosa.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'ThumbsUp',
              title: 'Transparência Total',
              description: 'Comunicação direta, prazos claros e foco em resultado mensurável.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'Globe',
              title: 'Alcance Nacional',
              description: 'Atendemos clientes e operações em todos os estados do Brasil.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'Headphones',
              title: 'Atendimento Humano',
              description: 'Especialistas reais acompanhando a evolução do seu projeto.',
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'TestimonialCarousel',
        customLabel: 'Parceiros e Clientes',
        props: {
          title: 'O que nossos parceiros dizem',
          subtitle: 'Relacionamentos de longo prazo construídos com confiança',
          autoPlayInterval: 6000,
          testimonials: [
            {
              id: generateBuilderId('test'),
              name: 'Lucas Mendes · Diretor Comercial',
              text: 'Parceria estratégica que transformou nossa presença digital e triplicou os contatos qualificados.',
              rating: 5,
              date: 'Parceiro desde 2024',
              verified: true,
            },
            {
              id: generateBuilderId('test'),
              name: 'Beatriz Nogueira · Gerente de Marca',
              text: 'Atenção aos detalhes impecável e entregas sempre dentro do cronograma combinado.',
              rating: 5,
              date: 'Parceira desde 2023',
              verified: true,
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'NewsletterBlock',
        customLabel: 'Canal de Contato',
        props: {
          title: 'Fale com nossa equipe institucional',
          description:
            'Deixe seu e-mail para receber nossa apresentação corporativa e agendar uma conversa.',
          placeholder: 'seuemail@empresa.com.br',
          buttonText: 'Solicitar Contato',
          successMessage: 'Recebemos seu contato! Nossa equipe responderá em breve.',
        },
      },
    ],
  },
  {
    id: 'product-pdp',
    name: 'Página de Produto (PDP)',
    description:
      'Página completa de produto com galeria, variações de cor/tamanho, garantias e vitrine relacionada.',
    badge: '3 blocos',
    blockLabels: ['Detalhe do Produto', 'Garantias', 'Produtos Relacionados'],
    buildBlocks: () => [
      {
        id: generateBuilderId('blk'),
        type: 'ProductDetail',
        customLabel: 'Detalhe do Produto',
        props: {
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
            'Relógio minimalista em aço escovado com vidro de safira e resistência à água.',
          sizes: '40mm|0, 42mm|0, 44mm|40',
          colors: 'Preto Fosco:#111827, Prata Aço:#D4D4D8, Esmeralda:#16A34A',
          addToCartLabel: 'Adicionar ao Carrinho',
          backButtonLabel: 'Voltar para a vitrine',
          backButtonHref: '/',
          showSizeSelector: true,
          showColorSelector: true,
          inStock: true,
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'FeatureGrid',
        customLabel: 'Garantias da Compra',
        props: {
          title: 'Compra protegida de ponta a ponta',
          subtitle: 'Benefícios inclusos no seu pedido',
          variant: 'inline',
          features: [
            {
              id: generateBuilderId('feat'),
              icon: 'Truck',
              title: 'Frete Expresso',
              description: 'Entrega rápida com código de rastreamento.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'ShieldCheck',
              title: 'Garantia 12 Meses',
              description: 'Assistência oficial em todo o Brasil.',
            },
            {
              id: generateBuilderId('feat'),
              icon: 'RefreshCw',
              title: 'Troca Fácil',
              description: 'Primeira troca gratuita em até 30 dias.',
            },
          ],
        },
      },
      {
        id: generateBuilderId('blk'),
        type: 'ProductShowcase',
        customLabel: 'Produtos Relacionados',
        props: {
          title: 'Combine com outros destaques',
          subtitle: 'Selecionados para você',
          products: [
            {
              id: 'p2',
              name: 'Wireless Headphones',
              price: 199,
              installments: '10x de $19.90',
              imageUrl:
                'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
              badge: 'Destaque',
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
    ],
  },
];

export function buildStarterTemplateBlocks(
  templateId: PageStarterTemplateId
): BuilderBlock[] {
  const found = PAGE_STARTER_TEMPLATES.find((t) => t.id === templateId);
  return found ? found.buildBlocks() : [];
}
