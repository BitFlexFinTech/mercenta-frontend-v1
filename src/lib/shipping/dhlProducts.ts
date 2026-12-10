/**
 * §P3-fix (2026-12-10) — DHL PRODUCT CODES, MEASURED NOT ASSUMED.
 *
 * Measured live from GET /products on the DHL TEST environment. The account is read
 * from src/config/dhlAccounts.ts and is never repeated here (single source of truth).
 *   domestic GB->GB      -> N, 1, C, 7
 *   international GB->DE -> E, Q, Y, P, 8, H
 *
 * WHY: the booking path defaulted to productCode P on EVERY lane. P is EXPRESS
 * WORLDWIDE and is not offered domestically, so a domestic booking could never succeed.
 */
export const DHL_BOOKABLE_PRODUCTS = {
  domestic: ["N", "1", "C", "7"],
  international: ["E", "Q", "Y", "P", "8", "H"],
} as const;

export function dhlProductsForDirection(direction: "domestic" | "import"): readonly string[] {
  return direction === "domestic" ? DHL_BOOKABLE_PRODUCTS.domestic : DHL_BOOKABLE_PRODUCTS.international;
}

export function isDhlProductAllowed(direction: "domestic" | "import", productCode: string): boolean {
  return dhlProductsForDirection(direction).includes(productCode);
}
