/**
 * Unified error handling for the warehouse inventory management system.
 *
 * ApiError response interface and custom error classes that map to
 * specific HTTP status codes and error codes.
 */

/** Standard API error response shape */
export interface ApiError {
  code: string;
  message: string;
  field?: string;
  details?: unknown;
}

/** Base application error with HTTP status and error code */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly field?: string;
  public readonly details?: unknown;

  constructor(
    statusCode: number,
    errorCode: string,
    message: string,
    field?: string,
    details?: unknown,
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.field = field;
    this.details = details;
  }

  toApiError(): ApiError {
    const error: ApiError = {
      code: this.errorCode,
      message: this.message,
    };
    if (this.field !== undefined) error.field = this.field;
    if (this.details !== undefined) error.details = this.details;
    return error;
  }
}

/** 409 – Product code already exists */
export class DuplicateProductCodeError extends AppError {
  constructor(code: string) {
    super(409, 'DUPLICATE_PRODUCT_CODE', `货物编码已存在: ${code}`, 'code');
  }
}

/** 404 – Product not found */
export class ProductNotFoundError extends AppError {
  constructor(code: string) {
    super(404, 'PRODUCT_NOT_FOUND', `货物编码未找到: ${code}`, 'code');
  }
}

/** 409 – Insufficient stock for outbound operation */
export class InsufficientStockError extends AppError {
  constructor(productCode: string, currentStock: number) {
    super(
      409,
      'INSUFFICIENT_STOCK',
      `库存不足，当前库存为 ${currentStock}`,
      'quantity',
      { currentStock, productCode },
    );
  }
}

/** 400 – Quantity must be a positive integer */
export class InvalidQuantityError extends AppError {
  constructor(field: string = 'quantity') {
    super(400, 'INVALID_QUANTITY', '数量必须为正整数', field);
  }
}
