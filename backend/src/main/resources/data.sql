-- 初期データ（ログイン確認用アカウント + 仕入れ台帳の動作確認用データ）
-- 再実行しても重複エラーにならない冪等な記述（H2）

-- 1. ログイン確認用ユーザー（開発・検証用）
-- admin / admin1234 (SHA-256)
-- demo  / demo1234  (SHA-256)
MERGE INTO users (username, email, password_hash, display_name, role, enabled) KEY (username) VALUES
    ('admin', 'admin@ejob-app.local', 'ac9689e2272427085e35b9d3e3e8bed88cb3434828b43b86fc0596cad4c6e270', '管理者ユーザー', 'ADMIN', TRUE),
    ('demo',  'demo@ejob-app.local',  '0ead2060b65992dca4769af601a1b3a35ef38cfad2c2c465bb160ea764157c5d', '動作確認ユーザー', 'USER',  TRUE);

-- 2. 仕入れ台帳 初期データ（users 1 : 多 purchases のリレーションを紐付け）
MERGE INTO purchases (
    user_id, purchase_date, supplier, brand, item_name, quantity, purchase_price_jpy,
    expected_sale_price_usd, asin, sku, product_url_us, product_url_jp, kitamura_other, memo, sold
) KEY (sku) VALUES
    -- 2026年12月
    ((SELECT id FROM users WHERE username = 'admin'), '2026-12-22', 'カメラのキタムラ', 'Nikon', 'Nikon FM2 Black Body (後期型)', 1, 48500, 520.00, 'B0001869T0', 'NK-FM2-BK-032', 'https://www.amazon.com/dp/B0001869T0', 'https://www.amazon.co.jp/dp/B0001869T0', 'https://shop.kitamura.jp/', '外観美品、モルト劣化なし、動作確認済', FALSE),
    ((SELECT id FROM users WHERE username = 'admin'), '2026-12-18', 'ハードオフ 渋谷店', 'Canon', 'Canon EF 50mm f/1.4 USM', 3, 22000, 260.00, 'B00009XVCZ', 'CA-EF5014-084', 'https://www.amazon.com/dp/B00009XVCZ', 'https://www.amazon.co.jp/dp/B00009XVCZ', '店舗仕入れ', '複数在庫あり・元箱なし・光学系クリア', FALSE),
    ((SELECT id FROM users WHERE username = 'demo'),  '2026-12-10', 'カメラのキタムラ', 'Olympus', 'Olympus OM-1 Black + 50mm f/1.8', 1, 24000, 280.00, 'B00B2L6C5Q', 'OL-OM1-50-12', 'https://www.amazon.com/dp/B00B2L6C5Q', 'https://www.amazon.co.jp/dp/B00B2L6C5Q', 'https://shop.kitamura.jp/', 'プリズム腐食なし、シャッター各速OK', TRUE),

    -- 2026年11月
    ((SELECT id FROM users WHERE username = 'admin'), '2026-11-25', 'ハードオフ', 'Fujifilm', 'Fujifilm X100V Silver', 2, 168000, 1580.00, 'B084B46V3Y', 'FJ-X100V-SL-04', 'https://www.amazon.com/dp/B084B46V3Y', 'https://www.amazon.co.jp/dp/B084B46V3Y', '店舗仕入れ', 'ショット数1200回、液晶保護フィルム付', FALSE),
    ((SELECT id FROM users WHERE username = 'admin'), '2026-11-12', 'ヤフオク（個人）', 'Nikon', 'Nikon AI-S Nikkor 50mm f/1.4', 4, 15800, 185.00, 'B00005LEN4', 'NK-5014-AIS-09', 'https://www.amazon.com/dp/B00005LEN4', 'https://www.amazon.co.jp/dp/B00005LEN4', 'ヤフオク', 'ヘリコイド適正、レンズ内微チリのみ', FALSE),
    ((SELECT id FROM users WHERE username = 'demo'),  '2026-11-03', 'カメラのキタムラ', 'Contax', 'Contax T2 Titanium Black', 1, 132000, 1290.00, 'B00005QFE1', 'CX-T2-TB-007', 'https://www.amazon.com/dp/B00005QFE1', 'https://www.amazon.co.jp/dp/B00005QFE1', 'https://shop.kitamura.jp/', 'AF・フラッシュOK、ケース付', TRUE),

    -- 2026年10月
    ((SELECT id FROM users WHERE username = 'admin'), '2026-10-19', 'メルカリ', 'Sony', 'Sony Walkman WM-DD9', 1, 68000, 740.00, 'B00005QDD9', 'SN-WMDD9-002', 'https://www.amazon.com/dp/B00005QDD9', 'https://www.amazon.co.jp/dp/B00005QDD9', 'メルカリ個人', 'ゴムベルト交換済・再生確認OK', FALSE),

    -- 2025年（年間別切替・前年比較の確認用）
    ((SELECT id FROM users WHERE username = 'admin'), '2025-12-15', 'カメラのキタムラ', 'Pentax', 'Pentax 67 TTL Body (後期)', 1, 98000, 920.00, 'B002D3A1R4', 'PX-67-TTL-011', 'https://www.amazon.com/dp/B002D3A1R4', 'https://www.amazon.co.jp/dp/B002D3A1R4', 'https://shop.kitamura.jp/', 'チェーン切れなし、露出計動作良好', TRUE),
    ((SELECT id FROM users WHERE username = 'demo'),  '2025-08-21', 'フジヤカメラ', 'Mamiya', 'Mamiya 7 II + 80mm f/4', 2, 290000, 2850.00, 'B00005M702', 'MM-7II-80-003', 'https://www.amazon.com/dp/B00005M702', 'https://www.amazon.co.jp/dp/B00005M702', 'フジヤカメラ中野', '二重像くっきり・モルト良好', FALSE);

-- SKU 未採番（NULL 許容確認用）レコードの冪等投入
INSERT INTO purchases (
    user_id, purchase_date, supplier, brand, item_name, quantity, purchase_price_jpy,
    expected_sale_price_usd, asin, sku, product_url_us, product_url_jp, kitamura_other, memo, sold
)
SELECT
    (SELECT id FROM users WHERE username = 'admin'),
    DATE '2026-12-05', 'マップカメラ', 'Leica', 'Leica M6 TTL 0.72 Silver', 1, 345000,
    3200.00, 'B00004ZC9V', NULL, 'https://www.amazon.com/dp/B00004ZC9V', 'https://www.amazon.co.jp/dp/B00004ZC9V',
    'マップカメラ通販', 'SKU未採番（出品準備中）・露出計良好', FALSE
WHERE NOT EXISTS (
    SELECT 1 FROM purchases WHERE asin = 'B00004ZC9V' AND sku IS NULL
);
