import { InboundOrder, OutboundOrder } from '@prisma/client';
import ExcelJS from 'exceljs';
import prisma from '../lib/prisma';

export type Granularity = 'day' | 'week' | 'month';

export interface SummaryRow {
  period: string;
  totalInbound: number;
  totalOutbound: number;
  netChange: number;
}

/**
 * Format a date into a period string based on granularity.
 * - day:   YYYY-MM-DD
 * - week:  YYYY-WXX  (ISO week)
 * - month: YYYY-MM
 */
export function formatPeriod(date: Date, granularity: Granularity): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');

  switch (granularity) {
    case 'day':
      return `${y}-${m}-${d}`;
    case 'week':
      return `${y}-W${String(getISOWeek(date)).padStart(2, '0')}`;
    case 'month':
      return `${y}-${m}`;
  }
}

/**
 * Calculate ISO 8601 week number for a given date.
 */
function getISOWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export class StatisticsService {
  /**
   * Get summary statistics grouped by day/week/month.
   * Returns totalInbound, totalOutbound, and netChange per period.
   */
  async getSummary(
    startDate: Date,
    endDate: Date,
    granularity: Granularity,
  ): Promise<SummaryRow[]> {
    const dateFilter = { gte: startDate, lte: endDate };

    const [inboundOrders, outboundOrders] = await Promise.all([
      prisma.inboundOrder.findMany({
        where: { createdAt: dateFilter },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.outboundOrder.findMany({
        where: { createdAt: dateFilter },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    // Aggregate by period
    const periodMap = new Map<string, { totalInbound: number; totalOutbound: number }>();

    for (const order of inboundOrders) {
      const period = formatPeriod(order.createdAt, granularity);
      const entry = periodMap.get(period) ?? { totalInbound: 0, totalOutbound: 0 };
      entry.totalInbound += order.quantity;
      periodMap.set(period, entry);
    }

    for (const order of outboundOrders) {
      const period = formatPeriod(order.createdAt, granularity);
      const entry = periodMap.get(period) ?? { totalInbound: 0, totalOutbound: 0 };
      entry.totalOutbound += order.quantity;
      periodMap.set(period, entry);
    }

    // Sort by period string and build result
    const sortedPeriods = Array.from(periodMap.keys()).sort();
    return sortedPeriods.map((period) => {
      const { totalInbound, totalOutbound } = periodMap.get(period)!;
      return {
        period,
        totalInbound,
        totalOutbound,
        netChange: totalInbound - totalOutbound,
      };
    });
  }

  /**
   * Get inbound and outbound order details for a specific product within a date range.
   */
  async getProductDetail(
    productCode: string,
    startDate: Date,
    endDate: Date,
  ): Promise<{ inboundOrders: InboundOrder[]; outboundOrders: OutboundOrder[] }> {
    const where = {
      productCode,
      createdAt: { gte: startDate, lte: endDate },
    };

    const [inboundOrders, outboundOrders] = await Promise.all([
      prisma.inboundOrder.findMany({ where, orderBy: { createdAt: 'asc' } }),
      prisma.outboundOrder.findMany({ where, orderBy: { createdAt: 'asc' } }),
    ]);

    return { inboundOrders, outboundOrders };
  }

  /**
   * Export summary statistics as an Excel file buffer.
   * Columns: 时间段, 入库总量, 出库总量, 净变化量
   */
  async exportExcel(
    startDate: Date,
    endDate: Date,
    granularity: Granularity,
  ): Promise<Buffer> {
    const summaryData = await this.getSummary(startDate, endDate, granularity);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('进出货统计');

    sheet.columns = [
      { header: '时间段', key: 'period', width: 20 },
      { header: '入库总量', key: 'totalInbound', width: 15 },
      { header: '出库总量', key: 'totalOutbound', width: 15 },
      { header: '净变化量', key: 'netChange', width: 15 },
    ];

    for (const row of summaryData) {
      sheet.addRow(row);
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }
}

export const statisticsService = new StatisticsService();
