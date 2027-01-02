export type ProductId =
  | 'airpods-pro-3'
  | 'wallet-magsafe'
  | 'cables-c-lightning'
  | 'cable-mallado-60w'
  | 'adaptador-20w';

export interface ProductOption {
  id: string;
  label: string;
  swatchHex?: string;
}

export interface ProductGalleryImage {
  src: string;
  alt: string;
  fit: 'contain' | 'cover';
  bgClass?: string;
}

export interface ProductItem {
  id: string;
  title: string;
  navLabel: string;
  price: number;
  subtitleMeta: string;
  summary: string;
  description: string;
  primaryImage: string;
  primaryFit: 'contain' | 'cover';
  primaryBgClass: string;
  hoverImage?: string;
  hoverFit?: 'contain' | 'cover';
  hoverBgClass?: string;
  editorialImage: string;
  editorialFit: 'contain' | 'cover';
  editorialBgClass: string;
  editorialHoverImage?: string;
  editorialHoverFit?: 'contain' | 'cover';
  editorialHoverBgClass?: string;
  gallery: ProductGalleryImage[];
  options: ProductOption[];
  checklist: string[];
  highlights: {
    label: string;
    value: string;
  }[];
}

// Número de WhatsApp en formato internacional sin "+" ni espacios ni "0" inicial
export const WHATSAPP_NUMBER = '584243640844';
export const WHATSAPP_DISPLAY = '+58 424-3640844';

export function formatPrice(amount: number): string {
  return `$${amount}`;
}

export interface ProductHighlight {
  label: string;
  tone: 'featured' | 'limited';
}

const PRODUCT_HIGHLIGHTS: Record<string, ProductHighlight> = {
  'airpods-pro-3': {
    label: 'Producto estrella',
    tone: 'featured',
  },
  'wallet-magsafe': {
    label: 'Pocas unidades',
    tone: 'limited',
  },
};

export function getProductHighlight(productId: string): ProductHighlight | null {
  return PRODUCT_HIGHLIGHTS[productId] ?? null;
}

export function buildWhatsAppUrl(message: string): string {
  const cleanNumber = WHATSAPP_NUMBER.replace(/\D/g, '');
  const encodedText = encodeURIComponent(message);
  if (cleanNumber) {
    return `https://wa.me/${cleanNumber}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}

export const WHATSAPP_EMPTY_MESSAGE = 'Hola, quiero más información.';

export function buildBagWhatsAppUrl(
  items: {
    title: string;
    optionLabel: string;
    price: number;
    quantity: number;
  }[]
): string {
  if (items.length === 0) {
    return buildWhatsAppUrl(WHATSAPP_EMPTY_MESSAGE);
  }
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const lines = items.map(
    (item) =>
      `${item.quantity} × ${item.title} (${item.optionLabel}) — ${formatPrice(item.price * item.quantity)}`
  );
  return buildWhatsAppUrl(`Hola, quiero hacer este pedido:\n${lines.join('\n')}\nTotal: ${formatPrice(total)}`);
}

export const HERO_SHOWCASE: {
  productId: ProductId;
  title: string;
  price: number;
  src: string;
  alt: string;
  fit: 'contain' | 'cover';
  bgClass: string;
  hoverSrc?: string;
  hoverAlt?: string;
  hoverFit?: 'contain' | 'cover';
}[] = [
  {
    productId: 'airpods-pro-3',
    title: 'AirPods Pro 3',
    price: 20,
    src: '/assets/aistudio/photo_2026-12-25_02-15-06_1eabde5f.jpg',
    alt: 'Frente de la caja sellada de AirPods Pro 3',
    fit: 'cover',
    bgClass: 'bg-[#2C2C2E]',
    hoverSrc: '/assets/aistudio/photo_2026-12-25_02-15-07_e5d0978e.jpg',
    hoverAlt: 'Reverso de la caja sellada de AirPods Pro 3',
    hoverFit: 'cover',
  },
  {
    productId: 'wallet-magsafe',
    title: 'Wallet MagSafe',
    price: 6,
    src: '/assets/aistudio/photo_2026-12-18_11-44-10_2f8a47fc.jpg',
    alt: 'Wallet MagSafe en color azul acoplada',
    fit: 'contain',
    bgClass: 'bg-[#F8F8FA]',
    hoverSrc: '/assets/aistudio/photo_2026-12-25_02-12-14_b46d0617.jpg',
    hoverAlt: 'Foto real de Wallet MagSafe color azul en mano',
    hoverFit: 'cover',
  },
  {
    productId: 'cables-c-lightning',
    title: 'Cables C-Lightning',
    price: 5,
    src: '/assets/aistudio/Cabo_Para_iPhone_Tipo_C_Lightning_1m_USB-C_Tipo_C_de_Carregamento_Turbo_20W_6e49af25.jpg',
    alt: 'Cable USB-C a Lightning de 1 metro en caja con cable blanco',
    fit: 'contain',
    bgClass: 'bg-[#FFFFFF]',
    hoverSrc: '/assets/aistudio/_______Type-C_-_Lightning_a0062153.jpg',
    hoverAlt: 'Cajas selladas de cable USB-C a Lightning de 1 m',
    hoverFit: 'cover',
  },
  {
    productId: 'cable-mallado-60w',
    title: 'Cable mallado 60W',
    price: 5,
    src: '/assets/aistudio/fe04f90a-701c-446c-a9cb-b48904564f8b_c11ecf2a.png',
    alt: 'Cable mallado USB-C de 60W en colores blanco y naranja en caja sellada',
    fit: 'contain',
    bgClass: 'bg-[#F6F6F6]',
  },
  {
    productId: 'adaptador-20w',
    title: 'Adaptador de 20W',
    price: 6,
    src: '/assets/aistudio/a3311366-3103-4823-aa01-5082d8dba66c_080d7feb.jpeg',
    alt: 'Adaptador de corriente USB-C de 20W en caja sellada',
    fit: 'contain',
    bgClass: 'bg-[#F2F2F2]',
    hoverSrc: '/assets/images/adaptador_20w_enhanced.jpg',
    hoverAlt: 'Adaptador USB-C de 20W fuera de caja sobre su empaque',
    hoverFit: 'contain',
  },
];

export const PRODUCTS: ProductItem[] = [
  {
    id: 'airpods-pro-3',
    title: 'AirPods Pro 3',
    navLabel: 'AirPods Pro 3',
    price: 20,
    subtitleMeta: 'Totalmente sellados · Cancelación de ruido',
    summary: 'Sonido de alta calidad con kit de gomitas incluido y caja totalmente sellada.',
    description:
      'Audífonos inalámbricos en empaque totalmente sellado, certificados y listos para estrenar. Incluyen kit de gomitas en varios tamaños para un ajuste cómodo y cancelación de ruido efectiva.',
    primaryImage: '/assets/aistudio/photo_2026-12-25_02-15-06_1eabde5f.jpg',
    primaryFit: 'cover',
    primaryBgClass: 'bg-[#2C2C2E]',
    hoverImage: '/assets/aistudio/photo_2026-12-25_02-15-07_e5d0978e.jpg',
    hoverFit: 'cover',
    hoverBgClass: 'bg-[#2C2C2E]',
    editorialImage: '/assets/aistudio/photo_2026-12-25_02-15-06_1eabde5f.jpg',
    editorialFit: 'cover',
    editorialBgClass: 'bg-[#2C2C2E]',
    editorialHoverImage: '/assets/aistudio/photo_2026-12-25_02-15-07_e5d0978e.jpg',
    editorialHoverFit: 'cover',
    editorialHoverBgClass: 'bg-[#2C2C2E]',
    gallery: [
      {
        src: '/assets/aistudio/photo_2026-12-25_02-15-06_1eabde5f.jpg',
        alt: 'Frente de la caja sellada de AirPods Pro 3',
        fit: 'cover',
        bgClass: 'bg-[#2C2C2E]',
      },
      {
        src: '/assets/aistudio/photo_2026-12-25_02-15-07_e5d0978e.jpg',
        alt: 'Reverso de la caja sellada de AirPods Pro 3 con precintos',
        fit: 'cover',
        bgClass: 'bg-[#2C2C2E]',
      },
    ],
    options: [
      {
        id: 'blanco',
        label: 'Blanco',
        swatchHex: '#F3F3F5',
      },
    ],
    checklist: [
      'Totalmente sellados',
      'Kit de gomitas',
      'Cancelación de ruido',
      'Sonido de alta calidad',
      'Certificados',
    ],
    highlights: [
      { label: 'Presentación', value: 'Empaque totalmente sellado' },
      { label: 'Accesorios', value: 'Kit de gomitas (S, M, L)' },
      { label: 'Audio', value: 'Cancelación de ruido y alta calidad' },
    ],
  },
  {
    id: 'wallet-magsafe',
    title: 'Wallet MagSafe',
    navLabel: 'Wallet MagSafe',
    price: 6,
    subtitleMeta: 'Color azul · Fijación magnética',
    summary: 'Tarjetero magnético en color azul profundo con perfil delgado y ajuste firme.',
    description:
      'Diseño minimalista en tono azul marino con imanes integrados de alineación segura. Ideal para llevar tus tarjetas esenciales con estilo, costuras reforzadas y acceso rápido en un solo movimiento.',
    primaryImage: '/assets/aistudio/photo_2026-12-18_11-44-10_2f8a47fc.jpg',
    primaryFit: 'contain',
    primaryBgClass: 'bg-[#F7F7F9]',
    hoverImage: '/assets/aistudio/photo_2026-12-25_02-12-14_b46d0617.jpg',
    hoverFit: 'cover',
    hoverBgClass: 'bg-[#2C2C2E]',
    editorialImage: '/assets/aistudio/photo_2026-12-18_11-44-10_2f8a47fc.jpg',
    editorialFit: 'contain',
    editorialBgClass: 'bg-[#F7F7F9]',
    editorialHoverImage: '/assets/aistudio/photo_2026-12-25_02-12-14_b46d0617.jpg',
    editorialHoverFit: 'cover',
    editorialHoverBgClass: 'bg-[#2C2C2E]',
    gallery: [
      {
        src: '/assets/aistudio/photo_2026-12-18_11-44-10_2f8a47fc.jpg',
        alt: 'Wallet MagSafe en color azul profundo acoplada al equipo',
        fit: 'contain',
        bgClass: 'bg-[#F7F7F9]',
      },
      {
        src: '/assets/aistudio/photo_2026-12-25_02-12-14_b46d0617.jpg',
        alt: 'Foto real en mano de Wallet MagSafe en color azul con tarjeta',
        fit: 'cover',
        bgClass: 'bg-[#2C2C2E]',
      },
    ],
    options: [
      {
        id: 'azul',
        label: 'Azul',
        swatchHex: '#1F314D',
      },
    ],
    checklist: [
      'Color azul profundo con acabado liso',
      'Imanes de alta fijación integrados',
      'Capacidad de hasta 3 tarjetas',
      'Costuras perimetrales reforzadas',
      'Perfil ultradelgado y acceso fácil',
    ],
    highlights: [
      { label: 'Color', value: 'Azul' },
      { label: 'Capacidad', value: 'Hasta 3 tarjetas' },
      { label: 'Fijación', value: 'Magnética de alineación firme' },
    ],
  },
  {
    id: 'cables-c-lightning',
    title: 'Cables C-Lightning',
    navLabel: 'C-Lightning',
    price: 5,
    subtitleMeta: 'Certificado 1.1 · Carga rápida 20W',
    summary: 'Cable de iPhone sellado con carga rápida de 20W que cuida la batería.',
    description:
      'Cable USB-C a Lightning de 1 metro, producto sellado con certificaciones de caja. Ofrece carga rápida certificada de 20W estable: no calienta el equipo ni disminuye el porcentaje de salud de la batería.',
    primaryImage:
      '/assets/aistudio/Cabo_Para_iPhone_Tipo_C_Lightning_1m_USB-C_Tipo_C_de_Carregamento_Turbo_20W_6e49af25.jpg',
    primaryFit: 'contain',
    primaryBgClass: 'bg-[#FFFFFF]',
    hoverImage: '/assets/aistudio/_______Type-C_-_Lightning_a0062153.jpg',
    hoverFit: 'cover',
    hoverBgClass: 'bg-[#2C2C2E]',
    editorialImage: '/assets/aistudio/_______Type-C_-_Lightning_a0062153.jpg',
    editorialFit: 'cover',
    editorialBgClass: 'bg-[#2C2C2E]',
    editorialHoverImage:
      '/assets/aistudio/Cabo_Para_iPhone_Tipo_C_Lightning_1m_USB-C_Tipo_C_de_Carregamento_Turbo_20W_6e49af25.jpg',
    editorialHoverFit: 'contain',
    editorialHoverBgClass: 'bg-[#FFFFFF]',
    gallery: [
      {
        src: '/assets/aistudio/Cabo_Para_iPhone_Tipo_C_Lightning_1m_USB-C_Tipo_C_de_Carregamento_Turbo_20W_6e49af25.jpg',
        alt: 'Cable USB-C a Lightning de 1 m junto a su caja',
        fit: 'contain',
        bgClass: 'bg-[#FFFFFF]',
      },
      {
        src: '/assets/aistudio/_______Type-C_-_Lightning_a0062153.jpg',
        alt: 'Cajas selladas de cable USB-C a Lightning de 1 m',
        fit: 'cover',
        bgClass: 'bg-[#2C2C2E]',
      },
    ],
    options: [
      {
        id: '1m-blanco',
        label: '1 m · Blanco',
        swatchHex: '#F3F3F5',
      },
    ],
    checklist: [
      'Cable de iPhone (certificado 1.1)',
      'Carga rápida certificada 20W',
      'Producto sellado',
      'Certificaciones de caja',
      'No calienta ni disminuye % de batería',
    ],
    highlights: [
      { label: 'Potencia', value: 'Carga rápida certificada 20W' },
      { label: 'Longitud', value: '1 metro' },
      { label: 'Protección', value: 'No calienta ni afecta la batería' },
    ],
  },
  {
    id: 'cable-mallado-60w',
    title: 'Cable mallado 60W',
    navLabel: 'Cable 60W',
    price: 5,
    subtitleMeta: 'Certificado 1.1 · Carga rápida 60W',
    summary: 'Cable mallado de 1 m con carga rápida de 60W que cuida la batería.',
    description:
      'Cable de iPhone trenzado de 1 metro en empaque sellado con certificaciones de caja. Ofrece carga rápida certificada de 60W estable: no calienta el equipo ni disminuye el porcentaje de salud de la batería.',
    primaryImage: '/assets/aistudio/fe04f90a-701c-446c-a9cb-b48904564f8b_c11ecf2a.png',
    primaryFit: 'contain',
    primaryBgClass: 'bg-[#F6F6F6]',
    editorialImage: '/assets/aistudio/fe04f90a-701c-446c-a9cb-b48904564f8b_c11ecf2a.png',
    editorialFit: 'contain',
    editorialBgClass: 'bg-[#F6F6F6]',
    gallery: [
      {
        src: '/assets/aistudio/fe04f90a-701c-446c-a9cb-b48904564f8b_c11ecf2a.png',
        alt: 'Cable mallado USB-C de 60W de 1 metro en colores blanco y naranja en cajas selladas',
        fit: 'contain',
        bgClass: 'bg-[#F6F6F6]',
      },
    ],
    options: [
      {
        id: 'blanco',
        label: 'Blanco',
        swatchHex: '#F3F3F5',
      },
      {
        id: 'naranja',
        label: 'Naranja',
        swatchHex: '#D95D14',
      },
    ],
    checklist: [
      'Cable de iPhone (certificado 1.1)',
      'Carga rápida certificada 60W',
      'Producto sellado',
      'Certificaciones de caja',
      'No calienta ni disminuye % de batería',
    ],
    highlights: [
      { label: 'Potencia', value: 'Carga rápida certificada 60W' },
      { label: 'Longitud', value: '1 metro' },
      { label: 'Protección', value: 'No calienta ni afecta la batería' },
    ],
  },
  {
    id: 'adaptador-20w',
    title: 'Adaptador de 20W',
    navLabel: 'Adaptador 20W',
    price: 6,
    subtitleMeta: 'Certificado · Carga rápida 20W',
    summary: 'Cargador de pared de 20W sellado con carga rápida certificada.',
    description:
      'Adaptador USB-C de 20W en empaque sellado con certificaciones de caja. Diseñado para ofrecer carga rápida y estable en cualquier toma.',
    primaryImage: '/assets/aistudio/a3311366-3103-4823-aa01-5082d8dba66c_080d7feb.jpeg',
    primaryFit: 'contain',
    primaryBgClass: 'bg-[#F2F2F2]',
    hoverImage: '/assets/images/adaptador_20w_enhanced.jpg',
    hoverFit: 'contain',
    hoverBgClass: 'bg-[#F5F5F4]',
    editorialImage: '/assets/aistudio/a3311366-3103-4823-aa01-5082d8dba66c_080d7feb.jpeg',
    editorialFit: 'contain',
    editorialBgClass: 'bg-[#F2F2F2]',
    editorialHoverImage: '/assets/images/adaptador_20w_enhanced.jpg',
    editorialHoverFit: 'contain',
    editorialHoverBgClass: 'bg-[#F5F5F4]',
    gallery: [
      {
        src: '/assets/aistudio/a3311366-3103-4823-aa01-5082d8dba66c_080d7feb.jpeg',
        alt: 'Adaptador de corriente USB-C de 20W blanco en caja sellada',
        fit: 'contain',
        bgClass: 'bg-[#F2F2F2]',
      },
      {
        src: '/assets/images/adaptador_20w_enhanced.jpg',
        alt: 'Adaptador USB-C de 20W sobre su caja mostrando puerto USB-C y enchufe',
        fit: 'contain',
        bgClass: 'bg-[#F5F5F4]',
      },
    ],
    options: [
      {
        id: 'blanco',
        label: 'Blanco',
        swatchHex: '#F3F3F5',
      },
    ],
    checklist: [
      'Cargadores 20W (certificados)',
      'Carga rápida certificada 20W',
      'Producto sellado',
      'Certificaciones de caja',
    ],
    highlights: [
      { label: 'Potencia', value: 'Carga rápida certificada 20W' },
      { label: 'Presentación', value: 'Producto sellado' },
      { label: 'Respaldo', value: 'Certificaciones de caja' },
    ],
  },
];
