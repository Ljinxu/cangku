import { Product } from '@prisma/client';
import prisma from '../lib/prisma';
import { DuplicateProductCodeError, ProductNotFoundError } from '../errors';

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

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  size: number;
}

export class ProductService {
  /**
   * Create a new product and initialize its inventory (quantity=0) in a transaction.
   * Throws DuplicateProductCodeError if the code already exists.
   */
  async create(data: CreateProductData): Promise<Product> {
    const existing = await prisma.product.findUnique({ where: { code: data.code } });
    if (existing) {
      throw new DuplicateProductCodeError(data.code);
    }

    return prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          code: data.code,
          name: data.name,
          category: data.category,
          unit: data.unit,
          remark: data.remark,
        },
      });

      await tx.inventory.create({
        data: {
          productCode: product.code,
          quantity: 0,
        },
      });

      return product;
    });
  }

  /**
   * Update product info by code.
   * Throws ProductNotFoundError if the product does not exist.
   */
  async update(code: string, data: UpdateProductData): Promise<Product> {
    const existing = await prisma.product.findUnique({ where: { code } });
    if (!existing) {
      throw new ProductNotFoundError(code);
    }

    return prisma.product.update({
      where: { code },
      data,
    });
  }

  /**
   * Find a product by its exact code.
   * Throws ProductNotFoundError if not found.
   */
  async findByCode(code: string): Promise<Product> {
    const product = await prisma.product.findUnique({ where: { code } });
    if (!product) {
      throw new ProductNotFoundError(code);
    }
    return product;
  }

  /**
   * Search products by keyword (fuzzy match on code, name, category)
   * with optional category filter and pagination.
   * Page starts at 1, default size is 20.
   */
  async search(
    keyword?: string,
    category?: string,
    page: number = 1,
    size: number = 20,
  ): Promise<PaginatedResult<Product>> {
    const where: Record<string, unknown> = {};
    const conditions: Record<string, unknown>[] = [];

    if (keyword) {
      conditions.push(
        { code: { contains: keyword, mode: 'insensitive' } },
        { name: { contains: keyword, mode: 'insensitive' } },
        { category: { contains: keyword, mode: 'insensitive' } },
      );
      where.OR = conditions;
    }

    if (category) {
      where.category = category;
    }

    const [data, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip: (page - 1) * size,
        take: size,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.count({ where }),
    ]);

    return { data, total, page, size };
  }

  /**
   * Delete a product by code.
   * Throws ProductNotFoundError if the product does not exist.
   */
  async delete(code: string): Promise<Product> {
    const existing = await prisma.product.findUnique({ where: { code } });
    if (!existing) {
      throw new ProductNotFoundError(code);
    }

    return prisma.product.delete({ where: { code } });
  }
}

export const productService = new ProductService();
