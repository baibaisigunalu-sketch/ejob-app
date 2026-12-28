# ejob-app — 仕入れ台帳、棚卸し資産管理アプリ

## アプリケーションの概要

**ejob-app** は、個人輸出物販事業者（Amazon US / eBay 等向け輸出セラー）のための **仕入れ台帳・棚卸し資産管理 Web アプリケーション** です。  
スプレッドシートでの煩雑な仕入れ記帳・複数在庫の増減管理・販売済み商品の仕分け・月別／年間別の棚卸し集計といった日々の課題を、直感的な 1 クリック操作と自動集計で解決します。

---

## 開発した背景や理由

個人で輸出物販事業を行う現場では、仕入れ日・仕入先・ブランド・商品名・個数・仕入価格・販売予定価格（ドル）・ASIN・SKU・日米商品ページ URL・メモといった多項目を日々管理する必要があります。  
しかし、表計算ソフトによる手作業管理では「複数在庫の増減ミス」「販売済み商品の視認性低下」「月別・年間別の棚卸し集計や為替レート変動を踏まえた粗利把握の手間」が発生しがちでした。  
そこで、**物販事業者に向けて仕入れ台帳の記載や棚卸し資産の管理を容易にできたら便利だろう**という想いから、本アプリケーションの開発に至りました。

---

## 工夫した点や苦労した点

- **生成 AI を活用し、実務目線で使いやすさを追求して細かく仕様をブラッシュアップした点**
  - 生成 AI と対話しながら試作と確認を繰り返し、実際にアプリを使う現場の目線で「こうだったらもっと使いやすい」という細かい変更点を適宜指示・反映しました。
  - 具体的には、以下の操作性・業務要件を段階的に改善しています。
    - **月別・年間別・全期間の切替管理**（2025年〜2035年対応・前後ボタンによる素早い移動）
    - **販売済のワンクリック暗転表示**（行全体が暗転し、未販売在庫と一目で区別可能）
    - **複数在庫の 1 クリック増減（`−` / `+`）**（在庫 `0` で自動的に販売済へ移行、`+` で復帰）
    - **想定為替レート（初期値 `160.0` 円）と横付けの `±0.5` 円増減ボタン**による見込粗利の即時シミュレーション
    - 仕入れ台帳のカラムを実際の物販実務（キタムラ他・日米商品ページ・ASIN/SKU 等）に即した 13 項目へ最適化
- **セキュリティと保守性を両立した設計**
  - バックエンドでは Spring Security の CSRF 対策を無効化せず、`csrf.spa()` によって `XSRF-TOKEN` Cookie を発行し、フロントエンドの共通クライアント（`client.js` の `apiPostJson` / `apiPostForm` 等）が自動的に `X-XSRF-TOKEN` ヘッダーを付与して送信する安全な構成を実装しました。
  - フロントエンドは JavaScript（`.js` / `.jsx`）＋ React Router で `App.jsx`（ルーティング）・`pages/`（画面）・`components/`（共通部品）に分離し、バックエンドも `config / controller / service / repository / entity / dto` の責務ごとに整理しました。
  - H2 データベース側で主キー・一意制約（SKU）・NOT NULL・CHECK 制約（数量/価格 0 以上、ASIN 英数字 10 桁）を定義し、さらに API の Bean Validation と統一エラーハンドリング（`ApiExceptionHandler`）でデータ整合性を担保しています。

---

## アプリケーションのデモ画像

> ※ 本アプリケーションはローカル環境での動作を前提としており、本番環境 URL は公開していません。以下の画面スクリーンショットはすべて実際のローカル起動環境（React + Spring Boot + H2）で撮影した全画面です。

### 1. ログイン画面（`/login`）
ユーザー名（またはメールアドレス）とパスワードによるログイン認証画面です。動作確認用の管理者（`admin`）・一般（`demo`）アカウントをワンクリックで入力できる補助ボタンも備えています。

![ログイン画面](docs/images/01-login.png)

### 2. 仕入れ台帳一覧画面（月別表示・KPI サマリー・販売済暗転・在庫増減・為替シミュレーション）
月別（例：2026年12月）の仕入れデータ一覧、KPI サマリー（在庫点数・仕入総額・販売予定総額 USD・見込粗利）、想定為替（`160.0` 円＋`−`/`+` ボタン）、1 クリックでの販売済暗転表示および複数在庫の `−`/`+` 増減操作を行えるメイン画面です。

![仕入れ台帳一覧画面](docs/images/02-ledger-list.png)

### 3. 年間別集計＆キーワード検索画面
「年間別」タブへの切り替えとヘッダー検索バー（例：`Nikon` で絞り込み）により、2026 年年間の該当商品だけを抽出し、集計サマリーをリアルタイムに再計算した画面です。

![年間別集計とキーワード検索画面](docs/images/06-yearly-search.png)

### 4. 新規仕入れ登録・編集フォーム（モーダル）
「+ 新規仕入れ登録」または各行の「編集」から開くネイティブ `<dialog>` モーダルフォームです。全 13 項目と販売済フラグを入力でき、必須項目・ASIN 形式（英数字 10 桁）・SKU 重複チェックのバリデーションに対応しています。

![新規仕入れ登録・編集フォーム](docs/images/03-purchase-form.png)

### 5. 仕入れ詳細画面（`/purchases/:id`）
一覧の商品名または「詳細」リンクから遷移する詳細画面です。仕入合計・見込粗利・日米商品ページリンク・メモを確認でき、この画面からも販売済暗転・在庫増減・編集・削除を実行できます。

![仕入れ詳細画面](docs/images/04-purchase-detail.png)

### 6. マイページ画面（`/member`・セッション認証連携）
ログイン認証済みユーザーのプロフィール（表示名・ユーザー名・メールアドレス・ロール）を表示する会員ページです。未ログイン状態（`GET /api/auth/me` が `401 Unauthorized`）でアクセスした場合は自動的にログイン画面（`/login`）へリダイレクトされます。

![マイページ画面](docs/images/05-member-page.png)

---

## 主な使用技術

| カテゴリ | 技術・ライブラリ | バージョン / 用途 |
|---|---|---|
| **フロントエンド** | **React** | `19.3.1`（UI 構築・コンポーネント設計） |
| | **JavaScript** (ES Modules / JSX) | `.js` / `.jsx` 構成（`client.js` による CSRF トークン自動付与） |
| | **React Router** (`react-router-dom`) | `7.18.8`（`/login`, `/`, `/purchases/:id`, `/member` の画面遷移） |
| | **Vite** | `8.4.5`（開発サーバー・`/api` プロキシ・本番ビルド） |
| | **oxlint** | `1.98.0`（静的解析・Lint） |
| **バックエンド** | **Java** (OpenJDK) | `21` |
| | **Spring Boot** | `4.2.1` |
| | **Spring Web MVC** | REST API（CRUD・期間/キーワード検索・認証・CSRF エンドポイント） |
| | **Spring Security** | `csrf.spa()` による Cookie ベース CSRF 対策（`XSRF-TOKEN` / `X-XSRF-TOKEN`） |
| | **Spring Data JPA / Hibernate** | ORM・JPQL 検索クエリ・スキーマ整合性検証（`ddl-auto=validate`） |
| | **Bean Validation** | リクエスト DTO の入力検証 |
| | **Apache Maven** | ビルド・依存関係管理・テスト実行（`./mvnw` 同梱） |
| **データベース** | **H2 Database** | インメモリ RDB（`schema.sql` による制約付き DDL・`data.sql` による初期データ投入・H2 コンソール対応） |
| **バージョン管理** | **Git / GitHub** | ソースコード管理 |

---

## ER 図

データベースには、認証用の `users` テーブルと仕入れ台帳用の `purchases` テーブルを定義し、**1 対多（`users 1 : 多 purchases`）の外部キーリレーション**（`purchases.user_id → users.id`）を実装しています。ログイン中のユーザーが仕入れデータを登録すると、自動的にそのユーザーへ紐付けられます。

```mermaid
erDiagram
    USERS ||--o{ PURCHASES : "登録・管理 (1対多)"

    USERS {
        BIGINT id PK "主キー (IDENTITY)"
        VARCHAR_50 username UK "ログインID (NOT NULL, UNIQUE)"
        VARCHAR_255 email UK "メールアドレス (NOT NULL, UNIQUE)"
        VARCHAR_255 password_hash "SHA-256ハッシュ (NOT NULL)"
        VARCHAR_100 display_name "表示名 (NOT NULL)"
        VARCHAR_20 role "権限 ADMIN/USER (NOT NULL, CHECK)"
        BOOLEAN enabled "有効フラグ (NOT NULL, DEFAULT TRUE)"
        TIMESTAMP created_at "作成日時 (NOT NULL)"
        TIMESTAMP updated_at "更新日時 (NOT NULL)"
    }

    PURCHASES {
        BIGINT id PK "主キー (IDENTITY)"
        BIGINT user_id FK "登録ユーザーID (NOT NULL, FK → users.id, INDEX)"
        DATE purchase_date "日付 (NOT NULL, INDEX)"
        VARCHAR_100 supplier "仕入先"
        VARCHAR_100 brand "ブランド"
        VARCHAR_255 item_name "商品名 (NOT NULL, CHECK: 非空白)"
        INT quantity "個数 (NOT NULL, DEFAULT 1, CHECK >= 0)"
        INT purchase_price_jpy "仕入価格・円 (NOT NULL, CHECK >= 0)"
        DECIMAL_12_2 expected_sale_price_usd "販売予定価格・ドル (CHECK >= 0)"
        VARCHAR_20 asin "ASIN 英数字10桁 (CHECK, INDEX)"
        VARCHAR_64 sku UK "SKU (UNIQUE, NULL許容)"
        VARCHAR_1000 product_url_us "商品ページ（アメリカ）"
        VARCHAR_1000 product_url_jp "商品ページ（日本）"
        VARCHAR_1000 kitamura_other "キタムラ他"
        VARCHAR_2000 memo "メモ"
        BOOLEAN sold "販売済フラグ (NOT NULL, DEFAULT FALSE, INDEX)"
        TIMESTAMP created_at "作成日時 (NOT NULL)"
        TIMESTAMP updated_at "更新日時 (NOT NULL)"
    }
```

### 主な制約定義（`backend/src/main/resources/schema.sql`）
- **主キー（PK）**: `pk_users (id)`, `pk_purchases (id)`
- **外部キー制約（FK・1 対多）**: `fk_purchases_user (purchases.user_id → users.id)`（JPA: `User @OneToMany` ↔ `Purchase @ManyToOne`）
- **一意制約（UNIQUE）**: `uq_users_username (username)`, `uq_users_email (email)`, `uq_purchases_sku (sku)`（`sku` は未入力 `NULL` を複数許容）
- **CHECK 制約**: 商品名の空白禁止、個数・仕入価格・販売予定価格の 0 以上制約、ASIN の英数字 10 桁フォーマット制約、ロールの `ADMIN` / `USER` 制約

---

## インフラ・アーキテクチャ構成図

開発環境ではフロントエンド（Vite）のプロキシを経由して同一オリジンとしてバックエンド（Spring Boot）と通信し、Spring Security の SPA 向け CSRF 保護（Cookie ＋ カスタムヘッダー）とセッション管理をシームレスに連携させています。

```mermaid
flowchart LR
    subgraph Browser["クライアント (ブラウザ)"]
        React["React SPA (JavaScript)<br/>App.jsx / pages / components"]
        Client["client.js<br/>apiPostJson / apiPostForm<br/>XSRF-TOKEN 読取 → X-XSRF-TOKEN 付与"]
        React --> Client
    end

    subgraph FrontendServer["フロントエンド (Vite :5173)"]
        Proxy["Vite Dev Server & Proxy<br/>/api/** → :8080"]
    end

    subgraph BackendServer["バックエンド (Spring Boot :8080)"]
        Sec["SecurityConfig<br/>Spring Security csrf.spa()<br/>XSRF-TOKEN Cookie 配布 & 検証"]
        Ctrl["Controller 層<br/>AuthController / PurchaseController / CsrfController"]
        Svc["Service 層<br/>AuthService / PurchaseService"]
        Repo["Repository 層<br/>UserRepository / PurchaseRepository"]
        Sec --> Ctrl --> Svc --> Repo
    end

    subgraph DB["データベース"]
        H2[("H2 Database (In-Memory)<br/>users / purchases<br/>schema.sql + data.sql")]
    end

    Client -- "HTTP + Cookie (JSESSIONID / XSRF-TOKEN)<br/>+ X-XSRF-TOKEN Header" --> Proxy
    Proxy -- "Proxy Forward (/api/**)" --> Sec
    Repo -- "Spring Data JPA / Hibernate" --> H2
```

---

## ディレクトリ構成

```text
ejob-app/
├── backend/
│   └── src/main/
│       ├── java/com/example/backend/
│       │   ├── config/       # SecurityConfig（Spring Security csrf.spa() 設定）
│       │   ├── controller/   # AuthController, PurchaseController, CsrfController, ApiExceptionHandler
│       │   ├── service/      # AuthService, PurchaseService（業務ロジック・トランザクション）
│       │   ├── repository/   # UserRepository, PurchaseRepository（DB 読み書き・JPQL 検索）
│       │   ├── entity/       # User, Purchase（テーブル対応クラス）
│       │   └── dto/          # LoginRequest/Response, PurchaseRequest, QuantityRequest, SoldRequest, ErrorResponse
│       └── resources/
│           ├── application.properties  # H2 接続・JPA 検証設定
│           ├── schema.sql              # テーブル・制約・インデックス定義
│           └── data.sql                # 初期ユーザー・仕入れ台帳サンプルデータ
├── frontend/
│   └── src/
│       ├── main.jsx          # 全体を <BrowserRouter> でラップ
│       ├── App.jsx           # <Routes> / <Route> による URL と画面の対応
│       ├── client.js         # CSRF 対応 HTTP クライアント（apiPostForm / apiPostJson 等）
│       ├── api.js            # バックエンド API 呼び出し関数
│       ├── pages/            # LoginPage, LedgerPage, PurchaseDetailPage, MemberPage
│       └── components/       # HeaderBar, PeriodBar, KpiSummary, PurchaseTable, PurchaseFormDialog
└── docs/images/              # README 掲載用スクリーンショット
```

---

## ローカル環境での起動方法

### 前提環境
- **Java**: 21 以上
- **Node.js**: 20 以上（推奨 22 LTS） / npm

### 1. リポジトリのクローン

```bash
git clone https://github.com/baibaisigunalu-sketch/ejob-app.git
cd ejob-app
```

### 2. バックエンドの起動（Spring Boot / ポート `8080`）

```bash
cd backend
./mvnw spring-boot:run
```

> Windows の場合は `mvnw.cmd spring-boot:run`、Maven がインストール済みの場合は `mvn spring-boot:run` でも起動できます。  
> 起動時に `schema.sql` と `data.sql` が自動実行され、H2 データベースにテーブルと初期データが用意されます（インメモリ DB のため、バックエンド再起動時は初期データに戻ります）。

### 3. フロントエンドの起動（React + Vite / ポート `5173`）

別のターミナルを開き、プロジェクトルートから以下を実行します。

```bash
cd frontend
npm install
npm run dev
```

### 4. ブラウザでアクセス・動作確認

- **アプリケーション URL**: http://localhost:5173
- **動作確認用テストアカウント**（ログイン画面のボタンでワンクリック入力も可能）:
  - 管理者アカウント: ユーザー名 `admin` / パスワード `admin1234`
  - 一般アカウント: ユーザー名 `demo` / パスワード `demo1234`
- **H2 データベースコンソール**（任意）: http://localhost:8080/h2-console
  - JDBC URL: `jdbc:h2:mem:appdb`
  - User Name: `sa`
  - Password: （空欄）

### 5. テスト・ビルドコマンド

```bash
# バックエンド テスト実行（制約・Repository・Service・Controller・CSRF 統合テスト全21件）
cd backend
./mvnw test

# フロントエンド Lint & 本番ビルド確認
cd frontend
npm run lint
npm run build
```
