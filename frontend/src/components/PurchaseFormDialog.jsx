import { useRef } from 'react';

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error">
      <span aria-hidden="true">! </span>
      {message}
    </p>
  );
}

export function PurchaseFormDialog({
  dialogRef,
  editingId,
  form,
  saving,
  formError,
  fieldErrors = {},
  onChange,
  onClearFieldError,
  onClose,
  onSubmit,
}) {
  const formElRef = useRef(null);

  const updateField = (key, value) => {
    onChange({ ...form, [key]: value });
    if (onClearFieldError && fieldErrors[key]) {
      onClearFieldError(key);
    }
  };

  const handleFormSubmit = async (e) => {
    const ok = await onSubmit(e);
    if (ok === false) {
      window.requestAnimationFrame(() => {
        const firstInvalid = formElRef.current?.querySelector('[aria-invalid="true"]');
        firstInvalid?.focus();
      });
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="purchase-dialog"
      aria-labelledby="purchase-dialog-title"
    >
      <div className="dialog-header">
        <h1 id="purchase-dialog-title">
          {editingId === null ? '新規仕入れ登録' : '仕入れデータの編集'}
        </h1>
        <button
          type="button"
          className="dialog-close"
          onClick={onClose}
          aria-label="閉じる"
        >
          ✕
        </button>
      </div>

      <form ref={formElRef} onSubmit={handleFormSubmit} noValidate>
        <div className="dialog-body">
          <p className="form-required-note form-field full">
            <span aria-hidden="true">*</span> は必須項目です
          </p>

          {formError && (
            <div className="error-banner form-field full" role="alert">
              {formError}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="f-date">
              日付 <span aria-hidden="true">*</span>
            </label>
            <input
              id="f-date"
              type="date"
              required
              aria-invalid={Boolean(fieldErrors.purchaseDate)}
              aria-describedby={fieldErrors.purchaseDate ? 'f-date-error' : undefined}
              value={form.purchaseDate}
              onChange={(e) => updateField('purchaseDate', e.target.value)}
            />
            <FieldError id="f-date-error" message={fieldErrors.purchaseDate} />
          </div>

          <div className="form-field">
            <label htmlFor="f-supplier">仕入先</label>
            <input
              id="f-supplier"
              type="text"
              maxLength={100}
              placeholder="例: カメラのキタムラ、ハードオフ"
              aria-invalid={Boolean(fieldErrors.supplier)}
              aria-describedby={fieldErrors.supplier ? 'f-supplier-error' : undefined}
              value={form.supplier}
              onChange={(e) => updateField('supplier', e.target.value)}
            />
            <FieldError id="f-supplier-error" message={fieldErrors.supplier} />
          </div>

          <div className="form-field">
            <label htmlFor="f-brand">ブランド</label>
            <input
              id="f-brand"
              type="text"
              maxLength={100}
              placeholder="例: Nikon, Canon, Sony"
              aria-invalid={Boolean(fieldErrors.brand)}
              aria-describedby={fieldErrors.brand ? 'f-brand-error' : undefined}
              value={form.brand}
              onChange={(e) => updateField('brand', e.target.value)}
            />
            <FieldError id="f-brand-error" message={fieldErrors.brand} />
          </div>

          <div className="form-field">
            <label htmlFor="f-qty">
              個数 <span aria-hidden="true">*</span>
            </label>
            <input
              id="f-qty"
              type="number"
              min={0}
              required
              aria-invalid={Boolean(fieldErrors.quantity)}
              aria-describedby={fieldErrors.quantity ? 'f-qty-error' : undefined}
              value={form.quantity}
              onChange={(e) =>
                updateField(
                  'quantity',
                  e.target.value === '' ? '' : Number(e.target.value),
                )
              }
            />
            <FieldError id="f-qty-error" message={fieldErrors.quantity} />
          </div>

          <div className="form-field full">
            <label htmlFor="f-item">
              商品名 <span aria-hidden="true">*</span>
            </label>
            <input
              id="f-item"
              type="text"
              required
              maxLength={255}
              placeholder="例: Nikon FM2 Black Body (後期型)"
              aria-invalid={Boolean(fieldErrors.itemName)}
              aria-describedby={fieldErrors.itemName ? 'f-item-error' : undefined}
              value={form.itemName}
              onChange={(e) => updateField('itemName', e.target.value)}
            />
            <FieldError id="f-item-error" message={fieldErrors.itemName} />
          </div>

          <div className="form-field">
            <label htmlFor="f-price-jpy">
              仕入価格 (円) <span aria-hidden="true">*</span>
            </label>
            <input
              id="f-price-jpy"
              type="number"
              min={0}
              required
              aria-invalid={Boolean(fieldErrors.purchasePriceJpy)}
              aria-describedby={fieldErrors.purchasePriceJpy ? 'f-price-jpy-error' : undefined}
              value={form.purchasePriceJpy}
              onChange={(e) =>
                updateField(
                  'purchasePriceJpy',
                  e.target.value === '' ? '' : Number(e.target.value),
                )
              }
            />
            <FieldError id="f-price-jpy-error" message={fieldErrors.purchasePriceJpy} />
          </div>

          <div className="form-field">
            <label htmlFor="f-price-usd">販売予定価格 (ドル)</label>
            <input
              id="f-price-usd"
              type="number"
              min={0}
              step="0.01"
              placeholder="例: 320.00"
              aria-invalid={Boolean(fieldErrors.expectedSalePriceUsd)}
              aria-describedby={
                fieldErrors.expectedSalePriceUsd ? 'f-price-usd-error' : undefined
              }
              value={form.expectedSalePriceUsd ?? ''}
              onChange={(e) =>
                updateField(
                  'expectedSalePriceUsd',
                  e.target.value === '' ? null : Number(e.target.value),
                )
              }
            />
            <FieldError id="f-price-usd-error" message={fieldErrors.expectedSalePriceUsd} />
          </div>

          <div className="form-field">
            <label htmlFor="f-asin">ASIN（英数字10桁）</label>
            <input
              id="f-asin"
              type="text"
              maxLength={10}
              pattern="[A-Za-z0-9]{10}"
              title="英数字10桁で入力してください（空欄可）"
              placeholder="例: B0001869T0"
              aria-invalid={Boolean(fieldErrors.asin)}
              aria-describedby={fieldErrors.asin ? 'f-asin-error' : undefined}
              value={form.asin}
              onChange={(e) => updateField('asin', e.target.value)}
            />
            <FieldError id="f-asin-error" message={fieldErrors.asin} />
          </div>

          <div className="form-field">
            <label htmlFor="f-sku">SKU（重複不可）</label>
            <input
              id="f-sku"
              type="text"
              maxLength={64}
              placeholder="例: NK-FM2-BK-032"
              aria-invalid={Boolean(fieldErrors.sku)}
              aria-describedby={fieldErrors.sku ? 'f-sku-error' : undefined}
              value={form.sku}
              onChange={(e) => updateField('sku', e.target.value)}
            />
            <FieldError id="f-sku-error" message={fieldErrors.sku} />
          </div>

          <div className="form-field full">
            <label htmlFor="f-url-us">商品ページ（アメリカ）</label>
            <input
              id="f-url-us"
              type="text"
              maxLength={1000}
              placeholder="https://www.amazon.com/dp/..."
              aria-invalid={Boolean(fieldErrors.productUrlUs)}
              aria-describedby={fieldErrors.productUrlUs ? 'f-url-us-error' : undefined}
              value={form.productUrlUs}
              onChange={(e) => updateField('productUrlUs', e.target.value)}
            />
            <FieldError id="f-url-us-error" message={fieldErrors.productUrlUs} />
          </div>

          <div className="form-field full">
            <label htmlFor="f-url-jp">商品ページ（日本）</label>
            <input
              id="f-url-jp"
              type="text"
              maxLength={1000}
              placeholder="https://www.amazon.co.jp/dp/..."
              aria-invalid={Boolean(fieldErrors.productUrlJp)}
              aria-describedby={fieldErrors.productUrlJp ? 'f-url-jp-error' : undefined}
              value={form.productUrlJp}
              onChange={(e) => updateField('productUrlJp', e.target.value)}
            />
            <FieldError id="f-url-jp-error" message={fieldErrors.productUrlJp} />
          </div>

          <div className="form-field full">
            <label htmlFor="f-kitamura">キタムラ他</label>
            <input
              id="f-kitamura"
              type="text"
              maxLength={1000}
              placeholder="URLまたは仕入元メモ"
              aria-invalid={Boolean(fieldErrors.kitamuraOther)}
              aria-describedby={fieldErrors.kitamuraOther ? 'f-kitamura-error' : undefined}
              value={form.kitamuraOther}
              onChange={(e) => updateField('kitamuraOther', e.target.value)}
            />
            <FieldError id="f-kitamura-error" message={fieldErrors.kitamuraOther} />
          </div>

          <div className="form-field full">
            <label htmlFor="f-memo">メモ</label>
            <textarea
              id="f-memo"
              rows={2}
              maxLength={2000}
              placeholder="外観・付属品・検品結果など"
              aria-invalid={Boolean(fieldErrors.memo)}
              aria-describedby={fieldErrors.memo ? 'f-memo-error' : undefined}
              value={form.memo}
              onChange={(e) => updateField('memo', e.target.value)}
            />
            <FieldError id="f-memo-error" message={fieldErrors.memo} />
          </div>

          <div className="form-field full">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.sold}
                onChange={(e) => updateField('sold', e.target.checked)}
              />
              販売済として暗転表示する
            </label>
          </div>
        </div>

        <div className="dialog-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            キャンセル
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? '保存中...' : editingId === null ? '登録する' : '更新する'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
