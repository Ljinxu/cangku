import api from './index';
import type { Product, PaginatedResult } from '../types';

export interface CreateProductData {
  code: string;
  name: string;
  category: string;
  unit: string;
  remark?: string;
}

export interface UpdateProductData {
  name?: string;
  category?: string;
  unit?: string;
  remark?: string;
}

export async function listProducts(
  keyword?: string,
  page = 1,
  size = 20,
): Promise<PaginatedResult<Product>> {
  const params: Record<string, string | number> = { page, size };
  if (keyword) params.keyword = keyword;
  const { data } = await api.get<PaginatedResult<Product>>('/products', { params });
  return data;
}

export async function getProductByCode(code: string): Promise<Product> {
  const { data } = await api.get<Product>(`/products/${encodeURIComponent(code)}`);
  return data;
}

export async function createProduct(payload: CreateProductData): Promise<Product> {
  const { data } = await api.post<Product>('/products', payload);
  return data;
}

export async function updateProduct(
  code: string,
  payload: UpdateProductData,
): Promise<Product> {
  const { data } = await api.put<Product>(
    `/products/${encodeURIComponent(code)}`,
    payload,
  );
  return data;
}

export async function deleteProduct(code: string): Promise<Product> {
  const { data } = await api.delete<Product>(
    `/products/${encodeURIComponent(code)}`,
  );
  return data;
}
