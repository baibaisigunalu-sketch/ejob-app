import type { RefObject } from 'react';
import type { PurchasePayload } from '../types';

interface PurchaseFormDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  editingId: number | null;
  form: PurchasePayload;
  saving: boolean;
  formError: string | null;
  onChange: (next: PurchasePayload) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function PurchaseFormDialog({
  dialogRef,
  editingId,
  form,
  saving,
  formError,
  onChange,
  onClose,
  onSubmit,
}: PurchaseFormDialogProps) {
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

      <form onSubmit={onSubmit}>
        <div className="dialog-body">
          {formError && (
            <div className="error-banner form-field full" role="alert">
              {formError}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="f-date">日付 *</label>
            <input
              id="f-date"
              type="date"
              required
              value={form.purchaseDate}
              onChange={(e) => onChange({ ...form, purchaseDate: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="f-supplier">仕入先</label>
            <input
              id="f-supplier"
              type="text"
              maxLength={100}
              placeholder="例: カメラのキタムラ、ハードオフ"
              value={form.supplier}
              onChange={(e) => onChange({ ...form, supplier: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="f-brand">ブランド</label>
            <input
              id="f-brand"
              type="text"
              maxLength={100}
              placeholder="例: Nikon, Canon, Sony"
              value={form.brand}
              onChange={(e) => onChange({ ...form, brand: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="f-qty">個数 *</label>
            <input
              id="f-qty"
              type="number"
              min={0}
              required
              value={form.quantity}
              onChange={(e) => onChange({ ...form, quantity: Number(e.target.value) })}
            />
          </div>

          <div className="form-field full">
            <label htmlFor="f-item">商品名 *</label>
            <input
              id="f-item"
              type="text"
              required
              maxLength={255}
              placeholder="例: Nikon FM2 Black Body (後期型)"
              value={form.itemName}
              onChange={(e) => onChange({ ...form, itemName: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="f-price-jpy">仕入価格 (円) *</label>
            <input
              id="f-price-jpy"
              type="number"
              min={0}
              required
              value={form.purchasePriceJpy}
              onChange={(e) =>
                onChange({ ...form, purchasePriceJpy: Number(e.target.value) })
              }
            />
          </div>

          <div className="form-field">
            <label htmlFor="f-price-usd">販売予定価格 (ドル)</label>
            <input
              id="f-price-usd"
              type="number"
              min={0}
              step="0.01"
              placeholder="例: 320.00"
              value={form.expectedSalePriceUsd ?? ''}
              onChange={(e) =>
                onChange({
                  ...form,
                  expectedSalePriceUsd:
                    e.target.value === '' ? null : Number(e.target.value),
                })
              }
            />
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
              value={form.asin}
              onChange={(e) => onChange({ ...form, asin: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="f-sku">SKU（重複不可）</label>
            <input
              id="f-sku"
              type="text"
              maxLength={64}
              placeholder="例: NK-FM2-BK-032"
              value={form.sku}
              onChange={(e) => onChange({ ...form, sku: e.target.value })}
            />
          </div>

          <div className="form-field full">
            <label htmlFor="f-url-us">商品ページ（アメリカ）</label>
            <input
              id="f-url-us"
              type="text"
              maxLength={1000}
              placeholder="https://www.amazon.com/dp/..."
              value={form.productUrlUs}
              onChange={(e) => onChange({ ...form, productUrlUs: e.target.value })}
            />
          </div>

          <div className="form-field full">
            <label htmlFor="f-url-jp">商品ページ（日本）</label>
            <input
              id="f-url-jp"
              type="text"
              maxLength={1000}
              placeholder="https://www.amazon.co.jp/dp/..."
              value={form.productUrlJp}
              onChange={(e) => onChange({ ...form, productUrlJp: e.target.value })}
            />
          </div>

          <div className="form-field full">
            <label htmlFor="f-kitamura">キタムラ他</label>
            <input
              id="f-kitamura"
              type="text"
              maxLength={1000}
              placeholder="URLまたは仕入元メモ"
              value={form.kitamuraOther}
              onChange={(e) => onChange({ ...form, kitamuraOther: e.target.value })}
            />
          </div>

          <div className="form-field full">
            <label htmlFor="f-memo">メモ</label>
            <textarea
              id="f-memo"
              rows={2}
              maxLength={2000}
              placeholder="外観・付属品・検品結果など"
              value={form.memo}
              onChange={(e) => onChange({ ...form, memo: e.target.value })}
            />
          </div>

          <div className="form-field full">
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.sold}
                onChange={(e) => onChange({ ...form, sold: e.target.checked })}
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
