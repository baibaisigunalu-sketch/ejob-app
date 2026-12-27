export interface AuthUser {
  id: number;
  username: string;
  email: string;
  displayName: string;
  role: string;
}

export interface Purchase {
  id: number;
  purchaseDate: string; // YYYY-MM-DD
  supplier: string | null;
  brand: string | null;
  itemName: string;
  quantity: number;
  purchasePriceJpy: number;
  expectedSalePriceUsd: number | null;
  asin: string | null;
  sku: string | null;
  productUrlUs: string | null;
  productUrlJp: string | null;
  kitamuraOther: string | null;
  memo: string | null;
  sold: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PurchasePayload {
  purchaseDate: string;
  supplier: string;
  brand: string;
  itemName: string;
  quantity: number;
  purchasePriceJpy: number;
  expectedSalePriceUsd: number | null;
  asin: string;
  sku: string;
  productUrlUs: string;
  productUrlJp: string;
  kitamuraOther: string;
  memo: string;
  sold: boolean;
}

export type PeriodMode = 'month' | 'year' | 'all';
export type SoldFilter = 'all' | 'active' | 'sold';
