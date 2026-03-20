import { useState, useEffect } from 'react';
import type { Product } from '../types';

export interface ProductFormData {
  code: string;
  name: string;
  category: string;
  unit: string;
  remark: string;
}

interface ProductFormProps {
  /** When provided the form is in edit mode */
  product?: Product;
  onSave: (data: ProductFormData) => Promise<void>;
  onCancel: () => void;
  /** Server-side error message to display */
  error?: string;
}

function ProductForm({ product, onSave, onCancel, error }: ProductFormProps) {
  const isEdit = !!product;

  const [form, setForm] = useState<ProductFormData>({
    code: '',
    name: '',
    category: '',
    unit: '',
    remark: '',
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setForm({
        code: product.code,
        name: product.name,
        category: product.category,
        unit: product.unit,
        remark: product.remark ?? '',
      });
    }
  }, [product]);

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!form.code.trim()) errors.code = '货物编码不能为空';
    if (!form.name.trim()) errors.name = '货物名称不能为空';
    if (!form.category.trim()) errors.category = '货物类别不能为空';
    if (!form.unit.trim()) errors.unit = '计量单位不能为空';
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  }

  function handleChange(field: keyof ProductFormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setValidationErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 480 }}>
      <h3>{isEdit ? '编辑货物' : '新增货物'}</h3>

      {error && (
        <div className="alert alert-error">{error}</div>
      )}

      <div className="form-field">
        <label>货物编码</label>
        <input
          value={form.code}
          onChange={(e) => handleChange('code', e.target.value)}
          disabled={isEdit}
          placeholder="请输入货物编码"
        />
        {validationErrors.code && (
          <span className="field-error">{validationErrors.code}</span>
        )}
      </div>

      <div className="form-field">
        <label>货物名称</label>
        <input
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="请输入货物名称"
        />
        {validationErrors.name && (
          <span className="field-error">{validationErrors.name}</span>
        )}
      </div>

      <div className="form-field">
        <label>货物类别</label>
        <input
          value={form.category}
          onChange={(e) => handleChange('category', e.target.value)}
          placeholder="请输入货物类别"
        />
        {validationErrors.category && (
          <span className="field-error">{validationErrors.category}</span>
        )}
      </div>

      <div className="form-field">
        <label>计量单位</label>
        <input
          value={form.unit}
          onChange={(e) => handleChange('unit', e.target.value)}
          placeholder="请输入计量单位"
        />
        {validationErrors.unit && (
          <span className="field-error">{validationErrors.unit}</span>
        )}
      </div>

      <div className="form-field">
        <label>备注</label>
        <textarea
          value={form.remark}
          onChange={(e) => handleChange('remark', e.target.value)}
          placeholder="可选备注"
          rows={3}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? '保存中...' : '保存'}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          取消
        </button>
      </div>
    </form>
  );
}

export default ProductForm;
