import api from './index';
import type { SummaryRow } from '../types';

export async function getSummary(
  startDate: string,
  endDate: string,
  granularity: 'day' | 'week' | 'month',
): Promise<SummaryRow[]> {
  const { data } = await api.get<SummaryRow[]>('/statistics/summary', {
    params: { startDate, endDate, granularity },
  });
  return data;
}

export async function exportExcel(
  startDate: string,
  endDate: string,
  granularity: 'day' | 'week' | 'month',
): Promise<void> {
  const response = await api.get('/statistics/export', {
    params: { startDate, endDate, granularity },
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'statistics.xlsx';
  link.click();
  window.URL.revokeObjectURL(url);
}
