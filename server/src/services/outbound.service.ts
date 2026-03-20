import { OutboundOrder } from '@prisma/client';
import prisma from '../lib/prisma';
import {
  InsufficientStockError,
  InvalidQuantityError,
  ProductNotFoundError,
} from '../errors';
import { PaginatedResult } from './inbound.service';

export class OutboundService {
  /**
   * Confirm an outbound order within a transaction:
   * 1. Validate quantity > 0
   * 2. Verify product exists
   * 3. Verify inventory exists and is sufficient
   * 4. Create outbound order
   * 5. Decrement inventory
   */
  async confirmOutbound(
    productCode: string,
    quantity: number,
    operator: string,
  ): Promise<OutboundOrder> {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new InvalidQuantityError('quantity');
    }

    return prisma.$transaction(async (tx) => {
      // 1. 验证货物存在
      const product = await tx.product.findUnique({ where: { code: productCode } });
      if (!product) {
        throw new ProductNotFoundError(productCode);
      }

      // 2. 获取当前库存并校验充足
      const inventory = await tx.inventory.findUnique({ where: { productCode } });
      if (!inventory || inventory.quantity < quantity) {
        throw new InsufficientStockError(productCode, inventory?.quantity ?? 0);
      }

      // 3. 创建出库单
      const order = await tx.outboundOrder.create({
        data: { productCode, productName: product.name, quantity, operator },
      });

      // 4. 扣减库存
      await tx.inventory.update({
        where: { productCode },
        data: { quantity: { decrement: quantity } },
      });

      return order;
    });
  }

  /**
   * List outbound orders with optional filters and pagination.
   * Supports filtering by productCode, date range (startDate/endDate).
   * Page starts at 1, default size is 20.
   */
  async listOrders(
    productCode?: string,
    startDate?: Date,
    endDate?: Date,
    page: number = 1,
    size: number = 20,
  ): Promise<PaginatedResult<OutboundOrder>> {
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
      prisma.outboundOrder.findMany({
        where,
        skip: (page - 1) * size,
        take: size,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.outboundOrder.count({ where }),
    ]);

    return { data, total, page, size };
  }
}

export const outboundService = new OutboundService();
