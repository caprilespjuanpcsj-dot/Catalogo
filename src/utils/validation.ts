import { z } from 'zod';

// Synced verbatim with firebase-blueprint.json & firestore.rules
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const EMAIL_PATTERN = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
export const PHONE_PATTERN = /^[0-9+()\-\s]{7,25}$/;
export const IMAGE_URL_PATTERN = /^(\/assets\/[a-zA-Z0-9_./%-]+|https:\/\/[^\s<>"']+)$/;
export const BG_CLASS_PATTERN = /^bg-\[[#a-zA-Z0-9]+\]$|^bg-[a-zA-Z0-9\-/]+$/;
export const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

export const ORDER_STATUSES = ['pendiente', 'confirmado', 'entregado', 'cancelado'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/**
 * Strips control characters, HTML tags, angle brackets, and dangerous whitespace
 * before validation and storage. React also escapes all text nodes on render.
 */
export function sanitizeText(value: string, maxLength = 1000): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Allows only relative local /assets/ paths or strict https:// URLs.
 * Blocks javascript:, data:, vbscript:, blob:, and http: schemes.
 */
export function sanitizeImageUrl(raw: string): string {
  const cleaned = raw.trim().slice(0, 500);
  if (!IMAGE_URL_PATTERN.test(cleaned)) {
    return '/assets/aistudio/photo_2026-12-18_12-12-23_1eafc340.jpg';
  }
  const lower = cleaned.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return '/assets/aistudio/photo_2026-12-18_12-12-23_1eafc340.jpg';
  }
  return cleaned;
}

export function isSafeImageUrl(raw: string): boolean {
  const cleaned = raw.trim();
  if (!IMAGE_URL_PATTERN.test(cleaned)) return false;
  const lower = cleaned.toLowerCase();
  return (
    !lower.startsWith('javascript:') &&
    !lower.startsWith('data:') &&
    !lower.startsWith('vbscript:')
  );
}

export function slugifyProductId(title: string): string {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base.length >= 2 ? base : `producto-${Date.now().toString(36)}`;
}

export const ProductOptionSchema = z.object({
  id: z.string().trim().min(1).max(40).regex(ID_PATTERN, 'ID de opción inválido'),
  label: z
    .string()
    .transform((v) => sanitizeText(v, 40))
    .pipe(z.string().min(1, 'Etiqueta requerida').max(40)),
  swatchHex: z
    .string()
    .trim()
    .regex(HEX_COLOR_PATTERN, 'Color hexadecimal inválido')
    .optional(),
});

export const ProductHighlightSchema = z.object({
  label: z
    .string()
    .transform((v) => sanitizeText(v, 40))
    .pipe(z.string().min(1).max(40)),
  value: z
    .string()
    .transform((v) => sanitizeText(v, 100))
    .pipe(z.string().min(1).max(100)),
});

export const ProductFormSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2, 'El ID debe tener al menos 2 caracteres')
    .max(80, 'El ID es demasiado largo')
    .regex(ID_PATTERN, 'Solo letras, números, guiones y guion bajo'),
  title: z
    .string()
    .transform((v) => sanitizeText(v, 80))
    .pipe(z.string().min(2, 'El nombre debe tener al menos 2 caracteres').max(80)),
  navLabel: z
    .string()
    .transform((v) => sanitizeText(v, 32))
    .pipe(z.string().min(2, 'Etiqueta corta requerida').max(32)),
  price: z
    .number()
    .finite('Precio inválido')
    .gt(0, 'El precio debe ser mayor que 0')
    .max(100000, 'El precio supera el límite permitido'),
  subtitleMeta: z
    .string()
    .transform((v) => sanitizeText(v, 120))
    .pipe(z.string().min(2, 'Subtítulo requerido').max(120)),
  summary: z
    .string()
    .transform((v) => sanitizeText(v, 220))
    .pipe(z.string().min(4, 'Resumen muy corto').max(220)),
  description: z
    .string()
    .transform((v) => sanitizeText(v, 1000))
    .pipe(z.string().min(4, 'Descripción muy corta').max(1000)),
  primaryImage: z
    .string()
    .trim()
    .min(4, 'Imagen requerida')
    .max(500, 'URL demasiado larga')
    .refine(isSafeImageUrl, 'Usa una ruta /assets/... o una URL https:// segura'),
  primaryFit: z.enum(['contain', 'cover']),
  primaryBgClass: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(BG_CLASS_PATTERN, 'Clase de fondo inválida'),
  checklist: z
    .array(
      z
        .string()
        .transform((v) => sanitizeText(v, 120))
        .pipe(z.string().min(1).max(120))
    )
    .max(12, 'Máximo 12 puntos'),
  options: z.array(ProductOptionSchema).min(1, 'Añade al menos 1 opción').max(10),
  highlights: z.array(ProductHighlightSchema).max(8),
  sortOrder: z.number().int().min(0).max(1000),
  active: z.boolean(),
});

export type ValidatedProductInput = z.infer<typeof ProductFormSchema>;

export const OrderLineItemSchema = z.object({
  productId: z.string().trim().min(1).max(80).regex(ID_PATTERN),
  title: z
    .string()
    .transform((v) => sanitizeText(v, 80))
    .pipe(z.string().min(1).max(80)),
  optionLabel: z
    .string()
    .transform((v) => sanitizeText(v, 40))
    .pipe(z.string().min(1).max(40)),
  price: z.number().finite().gt(0).max(100000),
  quantity: z.number().int().min(1).max(50),
});

export const OrderFormSchema = z.object({
  customerName: z
    .string()
    .transform((v) => sanitizeText(v, 100))
    .pipe(z.string().min(2, 'Ingresa tu nombre completo').max(100)),
  customerEmail: z
    .string()
    .trim()
    .toLowerCase()
    .min(5, 'Ingresa un correo válido')
    .max(120, 'Correo demasiado largo')
    .regex(EMAIL_PATTERN, 'Formato de correo inválido'),
  customerPhone: z
    .string()
    .transform((v) => v.replace(/[^\d+()\-\s]/g, '').trim())
    .pipe(
      z
        .string()
        .min(7, 'Ingresa un teléfono válido')
        .max(25, 'Teléfono demasiado largo')
        .regex(PHONE_PATTERN, 'Solo números, +, guiones y espacios')
    ),
  customerAddress: z
    .string()
    .transform((v) => sanitizeText(v, 240))
    .pipe(z.string().min(5, 'Indica dirección o punto de entrega').max(240)),
  notes: z
    .string()
    .transform((v) => sanitizeText(v, 400))
    .pipe(z.string().max(400)),
});

export type ValidatedOrderForm = z.infer<typeof OrderFormSchema>;
