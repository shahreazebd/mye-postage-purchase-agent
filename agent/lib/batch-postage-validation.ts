export const DEMO_CARRIERS = [
  "EVRI",
  "ROYAL_MAIL",
  "AMAZON",
  "DHL",
  "FEDEX",
] as const;

export type DemoCarrier = (typeof DEMO_CARRIERS)[number];

export interface BatchOrderFields {
  id: string;
  marketplaceOrderId: string;
  purchaseDate: string;
  buyerName: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  postCode: string;
  countryCode: string;
  phone: string;
  originalSku: string;
  modifiedSku: string;
  totalItems: number;
  totalWeightGrams: number;
  currency: string;
  totalPrice: number;
}

export interface ValidatedBatchOrder extends BatchOrderFields {
  isValid: boolean;
  validationErrors: string[];
  isInternational: boolean;
  estimatedCost: number;
}

const CARRIER_BASE_RATE_GBP: Record<DemoCarrier, number> = {
  EVRI: 3.15,
  ROYAL_MAIL: 3.45,
  AMAZON: 3.3,
  DHL: 6.95,
  FEDEX: 7.25,
};

const INTERNATIONAL_SURCHARGE_GBP: Record<DemoCarrier, number> = {
  EVRI: 6.5,
  ROYAL_MAIL: 5.8,
  AMAZON: 7.1,
  DHL: 9.4,
  FEDEX: 9.9,
};

/**
 * Estimates per-order postage cost based on carrier, weight, and domestic vs international.
 */
export function estimateOrderPostageCost(
  order: Pick<BatchOrderFields, "totalWeightGrams" | "countryCode">,
  carrier: DemoCarrier,
  originCountryCode = "GB",
): number {
  const base = CARRIER_BASE_RATE_GBP[carrier] ?? 3.45;
  const isIntl =
    order.countryCode.trim().toUpperCase() !== originCountryCode.trim().toUpperCase();
  const intlFee = isIntl ? (INTERNATIONAL_SURCHARGE_GBP[carrier] ?? 6.5) : 0;
  const weightKg = Math.max(0, order.totalWeightGrams) / 1000;
  const weightFee = weightKg > 1 ? (weightKg - 1) * 1.15 : 0;
  return Number((base + intlFee + weightFee).toFixed(2));
}

/**
 * Validates an order for batch postage purchase and detects international destinations.
 * Shared identically by agent tools and the interactive BatchReview React UI.
 */
export function validateBatchOrder(
  order: BatchOrderFields,
  originCountryCode = "GB",
  carrier: DemoCarrier = "EVRI",
): ValidatedBatchOrder {
  const errors: string[] = [];

  if (!order.buyerName.trim()) {
    errors.push("Missing buyer name");
  }
  if (!order.addressLine1.trim()) {
    errors.push("Missing street address");
  }
  if (!order.city.trim()) {
    errors.push("Missing city");
  }
  if (!order.postCode.trim()) {
    errors.push("Missing postcode");
  } else if (order.postCode.trim().length < 3) {
    errors.push("Invalid postcode");
  }

  const country = order.countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) {
    errors.push("Country code must be 2 letters (e.g. GB, DE, US)");
  }

  if (!order.phone.trim()) {
    errors.push("Missing recipient phone");
  }
  if (!order.modifiedSku.trim()) {
    errors.push("Missing mapped SKU");
  }
  if (!Number.isFinite(order.totalWeightGrams) || order.totalWeightGrams <= 0) {
    errors.push("Weight must be greater than 0g");
  }

  const isInternational =
    /^[A-Z]{2}$/.test(country) && country !== originCountryCode.trim().toUpperCase();

  return {
    ...order,
    countryCode: country || order.countryCode,
    isValid: errors.length === 0,
    validationErrors: errors,
    isInternational,
    estimatedCost: estimateOrderPostageCost(order, carrier, originCountryCode),
  };
}
