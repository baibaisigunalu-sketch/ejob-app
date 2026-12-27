-- 初期サンプルデータ（月別・年間別・複数在庫・販売済トグルの動作確認用）
INSERT INTO purchases (
    purchase_date, supplier, brand, item_name, quantity, purchase_price_jpy,
    expected_sale_price_usd, asin, sku, product_url_us, product_url_jp, kitamura_other, memo, sold
) VALUES
    ('2026-12-22', 'カメラのキタムラ', 'Nikon', 'Nikon FM2 Black Body (後期型)', 1, 48500, 520.00, 'B0001869T0', 'NK-FM2-BK-032', 'https://www.amazon.com/dp/B0001869T0', 'https://www.amazon.co.jp/dp/B0001869T0', 'https://shop.kitamura.jp/', '外観美品、モルト劣化なし、動作確認済', FALSE),
    ('2026-12-18', 'ハードオフ 渋谷店', 'Canon', 'Canon EF 50mm f/1.4 USM', 3, 22000, 260.00, 'B00009XVCZ', 'CA-EF5014-084', 'https://www.amazon.com/dp/B00009XVCZ', 'https://www.amazon.co.jp/dp/B00009XVCZ', '店舗仕入れ', '複数在庫あり・元箱なし・光学系クリア', FALSE),
    ('2026-12-10', 'カメラのキタムラ', 'Olympus', 'Olympus OM-1 Black + 50mm f/1.8', 1, 24000, 280.00, 'B00B2L6C5Q', 'OL-OM1-50-12', 'https://www.amazon.com/dp/B00B2L6C5Q', 'https://www.amazon.co.jp/dp/B00B2L6C5Q', 'https://shop.kitamura.jp/', 'プリズム腐食なし、シャッター各速OK', TRUE),
    ('2026-11-25', 'ハードオフ', 'Fujifilm', 'Fujifilm X100V Silver', 2, 168000, 1580.00, 'B084B46V3Y', 'FJ-X100V-SL-04', 'https://www.amazon.com/dp/B084B46V3Y', 'https://www.amazon.co.jp/dp/B084B46V3Y', '店舗仕入れ', 'ショット数1200回、液晶保護フィルム付', FALSE),
    ('2026-11-12', 'ヤフオク（個人）', 'Nikon', 'Nikon AI-S Nikkor 50mm f/1.4', 4, 15800, 185.00, 'B00005LEN4', 'NK-5014-AIS-09', 'https://www.amazon.com/dp/B00005LEN4', 'https://www.amazon.co.jp/dp/B00005LEN4', 'ヤフオク', 'ヘリコイド適正、レンズ内微チリのみ', FALSE),
    ('2025-12-15', 'カメラのキタムラ', 'Pentax', 'Pentax 67 TTL Body (後期)', 1, 98000, 920.00, 'B002D3A1R4', 'PX-67-TTL-011', 'https://www.amazon.com/dp/B002D3A1R4', 'https://www.amazon.co.jp/dp/B002D3A1R4', 'https://shop.kitamura.jp/', 'チェーン切れなし、露出計動作良好', TRUE);
