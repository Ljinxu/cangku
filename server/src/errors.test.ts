import { describe, it, expect } from 'vitest';
import {
  AppError,
  DuplicateProductCodeError,
  ProductNotFoundError,
  InsufficientStockError,
  InvalidQuantityError,
} from './errors';

describe('AppError', () => {
  it('stores statusCode, errorCode, message, field, and details', () => {
    const err = new AppError(400, 'TEST_ERROR', 'test message', 'testField', { extra: 1 });
    expect(err.statusCode).toBe(400);
    expect(err.errorCode).toBe('TEST_ERROR');
    expect(err.message).toBe('test message');
    expect(err.field).toBe('testField');
    expect(err.details).toEqual({ extra: 1 });
    expect(err).toBeInstanceOf(Error);
  });

  it('toApiError includes all present fields', () => {
    const err = new AppError(400, 'CODE', 'msg', 'f', { d: 1 });
    expect(err.toApiError()).toEqual({
      code: 'CODE',
      message: 'msg',
      field: 'f',
      details: { d: 1 },
    });
  });

  it('toApiError omits field and details when undefined', () => {
    const err = new AppError(500, 'CODE', 'msg');
    const apiErr = err.toApiError();
    expect(apiErr).toEqual({ code: 'CODE', message: 'msg' });
    expect('field' in apiErr).toBe(false);
    expect('details' in apiErr).toBe(false);
  });
});

describe('DuplicateProductCodeError', () => {
  it('has 409 status and DUPLICATE_PRODUCT_CODE error code', () => {
    const err = new DuplicateProductCodeError('ABC-001');
    expect(err.statusCode).toBe(409);
    expect(err.errorCode).toBe('DUPLICATE_PRODUCT_CODE');
    expect(err.message).toContain('ABC-001');
    expect(err.field).toBe('code');
    expect(err).toBeInstanceOf(AppError);
  });
});

describe('ProductNotFoundError', () => {
  it('has 404 status and PRODUCT_NOT_FOUND error code', () => {
    const err = new ProductNotFoundError('XYZ-999');
    expect(err.statusCode).toBe(404);
    expect(err.errorCode).toBe('PRODUCT_NOT_FOUND');
    expect(err.message).toContain('XYZ-999');
    expect(err.field).toBe('code');
    expect(err).toBeInstanceOf(AppError);
  });
});

describe('InsufficientStockError', () => {
  it('has 409 status, INSUFFICIENT_STOCK code, and includes current stock in details', () => {
    const err = new InsufficientStockError('PROD-01', 5);
    expect(err.statusCode).toBe(409);
    expect(err.errorCode).toBe('INSUFFICIENT_STOCK');
    expect(err.message).toContain('5');
    expect(err.field).toBe('quantity');
    expect(err.details).toEqual({ currentStock: 5, productCode: 'PROD-01' });
    expect(err).toBeInstanceOf(AppError);
  });
});

describe('InvalidQuantityError', () => {
  it('has 400 status and INVALID_QUANTITY code', () => {
    const err = new InvalidQuantityError();
    expect(err.statusCode).toBe(400);
    expect(err.errorCode).toBe('INVALID_QUANTITY');
    expect(err.field).toBe('quantity');
    expect(err).toBeInstanceOf(AppError);
  });

  it('accepts a custom field name', () => {
    const err = new InvalidQuantityError('amount');
    expect(err.field).toBe('amount');
  });
});
