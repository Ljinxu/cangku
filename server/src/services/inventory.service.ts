import prisma from '../lib/prisma';
import { ProductNotFoundError } from '../errors';
import { PaginatedResult } from './inbound.service';

export interface InventoryOverviewItem {
  productCode: string;
  productName: string;
  category: string;
  unit: string;
  quantity: number;
  updatedAt: Date;
}

export interface InventoryDetail {
  productCode: string;
  productName: string;
  category: string;
  unit: string;
  remark: string | null;
  quantity: number;
  updatedAt: Date;
}

export class InventoryService {
  /**
   * 库存总览：查询库存并关联货物信息。
   * 支持按类别筛选、按数量排序、分页。
   */
  async getOverview(
    category?: string,
    sortBy: string = 'quantity',
    order: 'asc' | 'desc' = 'desc',
    page: number = 1,
    size: number = 20,
  ): Promise<PaginatedResult<InventoryOverviewItem>> {
    const where: Record<string, unknown> = {};

    if (category) {
      where.product = { category };
    }

    const orderBy: Record<string, string> =
      sortBy === 'quantity' ? { quantity: order } : { quantity: order };

    const [rows, total] = await Promise.all([
      prisma.inventory.findMany({
        where,
        include: { product: true },
        skip: (page - 1) * size,
        take: size,
        orderBy,
      }),
      prisma.inventory.count({ where }),
    ]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: InventoryOverviewItem[] = rows.map((row: any) => ({
      productCode: row.productCode,
      productName: row.product.name,
      category: row.product.category,
      unit: row.product.unit,
      quantity: row.quantity,
      updatedAt: row.updatedAt,
    }));

    return { data, total, page, size };
  }

  /**
   * 单品库存详情：按货物编码查询库存及货物信息。
   * 若货物不存在则抛出 ProductNotFoundError。
   */
  async getDetail(productCode: string): Promise<InventoryDetail> {
    const product = await prisma.product.findUnique({
      where: { code: productCode },
      include: { inventory: true },
    });

    if (!product) {
      throw new ProductNotFoundError(productCode);
    }

    return {
      productCode: product.code,
      productName: product.name,
      category: product.category,
      unit: product.unit,
      remark: product.remark,
      quantity: product.inventory?.quantity ?? 0,
      updatedAt: product.inventory?.updatedAt ?? product.updatedAt,
    };
  }
}

export const inventoryService = new InventoryService();
