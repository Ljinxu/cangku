import api from './index';
import type { InboundOrder, PaginatedResult } from '../types';

export interface CreateInboundData {
  productCode: string;
  quantity: number;
  operator: string;
}

export async function createInbound(payload: CreateInboundData): Promise<InboundOrder> {
  const { data } = await api.post<InboundOrder>('/inbound-orders', payload);
  return data;
}

export async function listInboundOrders(
  page = 1,
  size = 10,
): Promise<PaginatedResult<InboundOrder>> {
  const { data } = await api.get<PaginatedResult<InboundOrder>>('/inbound-orders', {
    params: { page, size },
  });
  return data;
}
