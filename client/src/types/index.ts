export interface Product {
  code: string;
  name: string;
  category: string;
  unit: string;
  remark?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  size: number;
}

export interface InboundOrder {
  orderNo: string;
  productCode: string;
  productName: string;
  quantity: number;
  operator: string;
  createdAt: string;
}

export interface OutboundOrder {
  orderNo: string;
  productCode: string;
  productName: string;
  quantity: number;
  operator: string;
  createdAt: string;
}

export interface Inventory {
  productCode: string;
  quantity: number;
  updatedAt: string;
}

export interface InventoryOverviewItem {
  productCode: string;
  productName: string;
  category: string;
  unit: string;
  quantity: number;
  updatedAt: string;
}

export interface SummaryRow {
  period: string;
  totalInbound: number;
  totalOutbound: number;
  netChange: number;
}

export interface ApiError {
  code: string;
  message: string;
  field?: string;
  details?: unknown;
}
