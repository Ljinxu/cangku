import api from './index';
import type { OutboundOrder, PaginatedResult } from '../types';

export interface CreateOutboundData {
  productCode: string;
  quantity: number;
  operator: string;
}

export async function createOutbound(payload: CreateOutboundData): Promise<OutboundOrder> {
  const { data } = await api.post<OutboundOrder>('/outbound-orders', payload);
  return data;
}

export async function listOutboundOrders(
  page = 1,
  size = 10,
): Promise<PaginatedResult<OutboundOrder>> {
  const { data } = await api.get<PaginatedResult<OutboundOrder>>('/outbound-orders', {
    params: { page, size },
  });
  return data;
}
