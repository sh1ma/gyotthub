# Gyotthub

[日本語版 README](./README.ja.md)

A Cloudflare Worker that receives GitHub email notifications and forwards them to Discord.

## Features

- Receives GitHub notification emails via Cloudflare Email Workers
- Parses email content and extracts notification details (avatar, title, message, URL, author)
- Sends formatted notifications to Discord via Webhook
- Forwards email verification emails (`[GitHub] Please verify your email address.`) to a specified address (requires clicking the link)
- Forwards SGMail emails to a specified address
- Rejects emails from non-GitHub sources

## Prerequisites

- [Cloudflare](https://www.cloudflare.com/) account
- Domain configured with Cloudflare Email Routing
- Discord Webhook URL

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure secrets

Set the following secrets using Wrangler:

```bash
wrangler secret put DISCORD_GITHUB_EMAIL_NOTIFICATION_WEBHOOK_URL
wrangler secret put REDIRECT_EMAIL_ADDRESS
```

| Secret | Description |
|--------|-------------|
| `DISCORD_GITHUB_EMAIL_NOTIFICATION_WEBHOOK_URL` | Discord Webhook URL for notifications |
| `REDIRECT_EMAIL_ADDRESS` | Email address to forward SGMail emails |

### 3. Configure Email Routing

1. Go to Cloudflare Dashboard > Email > Email Routing
2. Create a custom address that routes to this Worker

### 4. Deploy

```bash
pnpm deploy
```

## Development

```bash
# Start local development server
pnpm dev

# Run tests
pnpm test

# Generate Cloudflare types
pnpm cf-typegen
```

## How it works

1. GitHub sends notification emails to your Cloudflare-routed email address
2. The Worker receives the email and validates the sender
3. Email content is parsed using `mailparser` and `HTMLRewriter`
4. A formatted embed is sent to Discord via Webhook

## License

MIT
