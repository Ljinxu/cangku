import { InboundOrder } from '@prisma/client';
import prisma from '../lib/prisma';
import { InvalidQuantityError, ProductNotFoundError } from '../errors';

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  size: number;
}

export class InboundService {
  /**
   * Confirm an inbound order within a transaction:
   * 1. Validate quantity > 0
   * 2. Verify product exists
   * 3. Create inbound order
   * 4. Upsert inventory (increment or create)
   */
  async confirmInbound(
    productCode: string,
    quantity: number,
    operator: string,
  ): Promise<InboundOrder> {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new InvalidQuantityError('quantity');
    }

    return prisma.$transaction(async (tx) => {
      // 1. 验证货物存在
      const product = await tx.product.findUnique({ where: { code: productCode } });
      if (!product) {
        throw new ProductNotFoundError(productCode);
      }

      // 2. 创建入库单
      const order = await tx.inboundOrder.create({
        data: { productCode, productName: product.name, quantity, operator },
      });

      // 3. 累加库存（upsert 处理首次入库）
      await tx.inventory.upsert({
        where: { productCode },
        update: { quantity: { increment: quantity } },
        create: { productCode, quantity },
      });

      return order;
    });
  }

  /**
   * List inbound orders with optional filters and pagination.
   * Supports filtering by productCode, date range (startDate/endDate).
   * Page starts at 1, default size is 20.
   */
  async listOrders(
    productCode?: string,
    startDate?: Date,
    endDate?: Date,
    page: number = 1,
    size: number = 20,
  ): Promise<PaginatedResult<InboundOrder>> {
    const where: Record<string, unknown> = {};

    if (productCode) {
      where.productCode = productCode;
    }

    if (startDate || endDate) {
      const createdAt: Record<string, Date> = {};
      if (startDate) {
        createdAt.gte = startDate;
      }
      if (endDate) {
        createdAt.lte = endDate;
      }
      where.createdAt = createdAt;
    }

    const [data, total] = await Promise.all([
      prisma.inboundOrder.findMany({
        where,
        skip: (page - 1) * size,
        take: size,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.inboundOrder.count({ where }),
    ]);

    return { data, total, page, size };
  }
}

export const inboundService = new InboundService();
