/**
 * フロントエンド入力バリデーション（仕入れフォーム・ログインフォーム）
 */

const ASIN_PATTERN = /^[A-Za-z0-9]{10}$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 仕入れ登録・編集フォームの入力内容を検証します。
 * @param {Record<string, unknown>} form
 * @returns {{ isValid: boolean, fieldErrors: Record<string, string>, summaryMessage: string | null }}
 */
export function validatePurchaseForm(form) {
  const fieldErrors = {};

  const purchaseDate = String(form.purchaseDate ?? '').trim();
  if (!purchaseDate) {
    fieldErrors.purchaseDate = '日付を入力してください。';
  } else if (!ISO_DATE_PATTERN.test(purchaseDate)) {
    fieldErrors.purchaseDate = '日付は YYYY-MM-DD 形式で入力してください。';
  }

  const itemName = String(form.itemName ?? '').trim();
  if (!itemName) {
    fieldErrors.itemName = '商品名を入力してください。';
  } else if (itemName.length > 255) {
    fieldErrors.itemName = '商品名は255文字以内で入力してください。';
  }

  const supplier = String(form.supplier ?? '');
  if (supplier.length > 100) {
    fieldErrors.supplier = '仕入先は100文字以内で入力してください。';
  }

  const brand = String(form.brand ?? '');
  if (brand.length > 100) {
    fieldErrors.brand = 'ブランドは100文字以内で入力してください。';
  }

  const qtyRaw = form.quantity;
  const quantity = Number(qtyRaw);
  if (qtyRaw === '' || qtyRaw === null || qtyRaw === undefined || !Number.isInteger(quantity) || quantity < 0) {
    fieldErrors.quantity = '個数は0以上の整数で入力してください。';
  }

  const priceRaw = form.purchasePriceJpy;
  const priceJpy = Number(priceRaw);
  if (
    priceRaw === '' ||
    priceRaw === null ||
    priceRaw === undefined ||
    !Number.isInteger(priceJpy) ||
    priceJpy < 0
  ) {
    fieldErrors.purchasePriceJpy = '仕入価格は0以上の整数（円）で入力してください。';
  }

  const usdRaw = form.expectedSalePriceUsd;
  if (usdRaw !== '' && usdRaw !== null && usdRaw !== undefined) {
    const usd = Number(usdRaw);
    if (!Number.isFinite(usd) || usd < 0) {
      fieldErrors.expectedSalePriceUsd = '販売予定価格(ドル)は0以上の数値で入力してください。';
    }
  }

  const asin = String(form.asin ?? '').trim();
  if (asin && !ASIN_PATTERN.test(asin)) {
    fieldErrors.asin = 'ASINは半角英数字10桁で入力してください（空欄可）。';
  }

  const sku = String(form.sku ?? '').trim();
  if (sku.length > 64) {
    fieldErrors.sku = 'SKUは64文字以内で入力してください。';
  }

  const urlUs = String(form.productUrlUs ?? '').trim();
  if (urlUs.length > 1000) {
    fieldErrors.productUrlUs = '商品ページ（アメリカ）は1000文字以内で入力してください。';
  } else if (urlUs && !/^https?:\/\//i.test(urlUs)) {
    fieldErrors.productUrlUs = 'URLは http:// または https:// で始まる形式で入力してください。';
  }

  const urlJp = String(form.productUrlJp ?? '').trim();
  if (urlJp.length > 1000) {
    fieldErrors.productUrlJp = '商品ページ（日本）は1000文字以内で入力してください。';
  } else if (urlJp && !/^https?:\/\//i.test(urlJp)) {
    fieldErrors.productUrlJp = 'URLは http:// または https:// で始まる形式で入力してください。';
  }

  const kitamuraOther = String(form.kitamuraOther ?? '');
  if (kitamuraOther.length > 1000) {
    fieldErrors.kitamuraOther = 'キタムラ他は1000文字以内で入力してください。';
  }

  const memo = String(form.memo ?? '');
  if (memo.length > 2000) {
    fieldErrors.memo = 'メモは2000文字以内で入力してください。';
  }

  const errorCount = Object.keys(fieldErrors).length;
  return {
    isValid: errorCount === 0,
    fieldErrors,
    summaryMessage:
      errorCount > 0
        ? `入力内容に不備が ${errorCount} 件あります。赤枠の項目を確認してください。`
        : null,
  };
}

/**
 * ログインフォームの入力内容を検証します。
 * @param {string} username
 * @param {string} password
 * @returns {{ isValid: boolean, fieldErrors: Record<string, string>, summaryMessage: string | null }}
 */
export function validateLoginForm(username, password) {
  const fieldErrors = {};

  if (!String(username ?? '').trim()) {
    fieldErrors.username = 'ユーザー名またはメールアドレスを入力してください。';
  }

  if (!String(password ?? '')) {
    fieldErrors.password = 'パスワードを入力してください。';
  }

  const errorCount = Object.keys(fieldErrors).length;
  return {
    isValid: errorCount === 0,
    fieldErrors,
    summaryMessage:
      errorCount > 0 ? 'ユーザー名とパスワードを入力してください。' : null,
  };
}
