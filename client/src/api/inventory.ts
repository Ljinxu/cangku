import api from './index';
import type { Inventory, InventoryOverviewItem, PaginatedResult } from '../types';

export async function listInventory(
  category?: string,
  sortBy = 'quantity',
  order: 'asc' | 'desc' = 'desc',
  page = 1,
  size = 20,
): Promise<PaginatedResult<InventoryOverviewItem>> {
  const params: Record<string, string | number> = { sortBy, order, page, size };
  if (category) params.category = category;
  const { data } = await api.get<PaginatedResult<InventoryOverviewItem>>('/inventory', { params });
  return data;
}

export async function getInventoryByCode(code: string): Promise<Inventory> {
  const { data } = await api.get<Inventory>(`/inventory/${encodeURIComponent(code)}`);
  return data;
}
