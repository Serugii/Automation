export const orderSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', minLength: 1 },
    tier: { type: 'string', enum: ['basic', 'silver', 'gold'] },
    subtotal: { type: 'number', minimum: 0 },
    total: { type: 'number', minimum: 0 },
    createdAt: { type: 'string', format: 'date-time' },
    items: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: {
          sku: { type: 'string' },
          price: { type: 'number' },
          qty: { type: 'integer' },
        },
        required: ['sku', 'price', 'qty'],
        additionalProperties: false,
      },
    },
  },
  required: ['id', 'tier', 'subtotal', 'total', 'createdAt', 'items'],
  additionalProperties: false,
} as const;

// Відповідь GET /orders (в тому числі з фільтром): масив замовлень
export const orderListSchema = {
  type: 'array',
  items: orderSchema,
} as const;

// Тіло помилки: лише код, без зайвих полів
export const errorSchema = {
  type: 'object',
  properties: { code: { type: 'string', minLength: 1 } },
  required: ['code'],
  additionalProperties: false,
} as const;
