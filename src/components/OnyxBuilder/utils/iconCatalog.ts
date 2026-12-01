import {
  Award,
  CheckCircle2,
  Clock,
  CreditCard,
  Crown,
  Flame,
  Gem,
  Gift,
  Globe,
  Headphones,
  Heart,
  Layers,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Palette,
  Percent,
  Phone,
  RefreshCw,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  ThumbsUp,
  Truck,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export interface IconCatalogEntry {
  value: string;
  label: string;
  icon: LucideIcon;
}

export const ICON_CATALOG_LIST: readonly IconCatalogEntry[] = [
  { value: 'Truck', label: 'Frete / Entrega (Truck)', icon: Truck },
  { value: 'Headphones', label: 'Suporte (Headphones)', icon: Headphones },
  { value: 'ShieldCheck', label: 'Segurança (Shield)', icon: ShieldCheck },
  { value: 'Zap', label: 'Rapidez / Raio (Zap)', icon: Zap },
  { value: 'Sparkles', label: 'Destaque (Sparkles)', icon: Sparkles },
  { value: 'Palette', label: 'Design (Palette)', icon: Palette },
  { value: 'Award', label: 'Garantia / Prêmio (Award)', icon: Award },
  { value: 'Clock', label: 'Prazo / Relógio (Clock)', icon: Clock },
  { value: 'CheckCircle2', label: 'Aprovado / Check', icon: CheckCircle2 },
  { value: 'Star', label: 'Favorito / Estrela (Star)', icon: Star },
  { value: 'CreditCard', label: 'Cartão / Pagamento', icon: CreditCard },
  { value: 'Lock', label: 'Cadeado / Compra Segura', icon: Lock },
  { value: 'Gift', label: 'Presente / Brinde (Gift)', icon: Gift },
  { value: 'Percent', label: 'Desconto / %', icon: Percent },
  { value: 'Package', label: 'Pacote / Envio (Package)', icon: Package },
  { value: 'RefreshCw', label: 'Troca Fácil (Refresh)', icon: RefreshCw },
  { value: 'Heart', label: 'Coração / Favoritos', icon: Heart },
  { value: 'ThumbsUp', label: 'Aprovação (ThumbsUp)', icon: ThumbsUp },
  { value: 'Globe', label: 'Global / Envio Mundial', icon: Globe },
  { value: 'MapPin', label: 'Localização (MapPin)', icon: MapPin },
  { value: 'Phone', label: 'Telefone', icon: Phone },
  { value: 'Mail', label: 'E-mail', icon: Mail },
  { value: 'MessageCircle', label: 'Chat / WhatsApp', icon: MessageCircle },
  { value: 'ShoppingBag', label: 'Sacola / Loja', icon: ShoppingBag },
  { value: 'Tag', label: 'Oferta / Tag', icon: Tag },
  { value: 'Flame', label: 'Em Alta / Flame', icon: Flame },
  { value: 'Rocket', label: 'Lançamento / Foguete', icon: Rocket },
  { value: 'Crown', label: 'Premium / Coroa', icon: Crown },
  { value: 'Gem', label: 'Exclusivo / Diamante', icon: Gem },
  { value: 'Layers', label: 'Módulos / Camadas', icon: Layers },
] as const;

export const ICON_CATALOG_MAP: Record<string, LucideIcon> =
  ICON_CATALOG_LIST.reduce((acc, entry) => {
    acc[entry.value] = entry.icon;
    return acc;
  }, {} as Record<string, LucideIcon>);

export function getIconByName(rawIcon: unknown): LucideIcon {
  if (typeof rawIcon === 'function') {
    return rawIcon as LucideIcon;
  }
  if (typeof rawIcon === 'string' && ICON_CATALOG_MAP[rawIcon]) {
    return ICON_CATALOG_MAP[rawIcon];
  }
  return Sparkles;
}
