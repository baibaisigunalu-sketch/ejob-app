# ejob-app

React（TypeScript + Vite）フロントエンドと Java 21 + Spring Boot（H2 データベース）バックエンドのフルスタック構成リポジトリです。

## ディレクトリ構成

```text
ejob-app/
├── frontend/   # React + TypeScript + Vite
└── backend/    # Java 21 + Spring Boot 4.2.1 + Spring Data JPA + H2
```

## 起動方法

### フロントエンド（ポート 5173）

```bash
cd frontend
npm install
npm run dev
```

### バックエンド（ポート 8080）

```bash
cd backend
./mvnw spring-boot:run
```

- ヘルスチェック: `GET /actuator/health`
- H2 コンソール: `/h2-console`
  - JDBC URL: `jdbc:h2:mem:appdb`
  - User Name: `sa`
  - Password: （空）

## ビルド・テスト

```bash
# フロントエンド
cd frontend && npm run lint && npm run build

# バックエンド
cd backend && ./mvnw test package
```
