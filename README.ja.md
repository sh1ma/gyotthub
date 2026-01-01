# Gyotthub

[English README](./README.md)

GitHubのメール通知を受信してDiscordに転送するCloudflare Workerです。

## 機能

- Cloudflare Email WorkerでGitHubの通知メールを受信
- メール内容をパースして通知の詳細（アバター、タイトル、メッセージ、URL、著者）を抽出
- Discord Webhookで整形された通知を送信
- メール認証メール（`[GitHub] Please verify your email address.`）は指定アドレスに転送（リンクをクリックする必要があるため）
- SGMailからのメールは指定アドレスに転送
- GitHub以外からのメールは拒否

## 前提条件

- [Cloudflare](https://www.cloudflare.com/) アカウント
- Cloudflare Email Routingが設定されたドメイン
- Discord Webhook URL

## セットアップ

### 1. 依存関係のインストール

```bash
pnpm install
```

### 2. シークレットの設定

Wranglerを使用して以下のシークレットを設定します：

```bash
wrangler secret put DISCORD_GITHUB_EMAIL_NOTIFICATION_WEBHOOK_URL
wrangler secret put REDIRECT_EMAIL_ADDRESS
```

| シークレット | 説明 |
|-------------|------|
| `DISCORD_GITHUB_EMAIL_NOTIFICATION_WEBHOOK_URL` | 通知用のDiscord Webhook URL |
| `REDIRECT_EMAIL_ADDRESS` | SGMailの転送先メールアドレス |

### 3. Email Routingの設定

1. Cloudflareダッシュボード > Email > Email Routing に移動
2. このWorkerにルーティングするカスタムアドレスを作成

### 4. デプロイ

```bash
pnpm deploy
```

## 開発

```bash
# ローカル開発サーバーを起動
pnpm dev

# テストを実行
pnpm test

# Cloudflareの型を生成
pnpm cf-typegen
```

## 仕組み

1. GitHubがCloudflareでルーティングされたメールアドレスに通知メールを送信
2. Workerがメールを受信し、送信者を検証
3. `mailparser`と`HTMLRewriter`を使用してメール内容をパース
4. 整形されたEmbedをDiscord Webhookで送信

## ライセンス

MIT
