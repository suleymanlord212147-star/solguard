# SolGuard — Plain-English Solana Token Safety, Wallet Health & DCA Companion

**SolGuard** is a beginner-friendly consumer web application built for everyday Solana users. Instead of raw hex dumps or trading-only charts, SolGuard translates live Solana on-chain authority checks and CoinGecko / GeckoTerminal market data into clear, plain-English safety insights, read-only wallet health diagnostics, and historical DCA simulations.

> **Track:** Consumer Apps with CoinGecko Data (Long Tail Hackathon on Solana)

---

## Key Features

1. **Plain-English Token Safety Check**
   - Inspect any Solana SPL or Token-2022 mint address (or test presets like `JUP`, `BONK`, `WIF`, `PYTH`, `USDC`).
   - Checks **Mint Authority**, **Freeze Authority**, **DEX liquidity depth**, **24h trading volume**, **top pool age**, and **CoinGecko listing status**.
   - Produces a `0–100` safety score with a plain-English *"What This Means For You"* breakdown and a 7-day CoinGecko price trend sparkline.

2. **Read-Only Wallet Health & Spam Detector**
   - Paste any Solana wallet address (or connect Phantom in read-only mode—zero transaction signing required).
   - Fetches native SOL and all SPL / Token-2022 holdings via Solana RPC, values verified assets in USD, and isolates unpriced or potential dust/spam tokens so newcomers do not interact with malicious airdrops.

3. **Real-Data DCA Simulator**
   - Answers *"What if I bought $25 of SOL, JUP, or BONK every week?"* using real CoinGecko historical market charts (`30`, `90`, `180`, or `365` days) with an interactive portfolio value vs. invested capital chart.

---

## Screenshots

### 1. Token Safety Check
![SolGuard Token Check](docs/screenshots/token-check.png)

### 2. Read-Only Wallet Health & Dust Detector
![SolGuard Wallet Health](docs/screenshots/wallet-health.png)

### 3. Beginner DCA Simulator
![SolGuard DCA Simulator](docs/screenshots/dca-simulator.png)

---

## How CoinGecko API Is Used

SolGuard routes all market and on-chain DEX queries through cached Next.js server routes (`src/lib/coingecko.ts`, `60s` TTL) so API keys stay private on the server:

- **GeckoTerminal On-Chain Token & Top Pool Endpoint** (`/api/v2/networks/solana/tokens/{address}?include=top_pools`): Retrieves live token price, 24h price change, 24h trading volume, FDV/Market Cap, pool liquidity (`reserve_in_usd`), DEX identifier, and pool creation age.
- **GeckoTerminal Batch Token Prices** (`/api/v2/simple/networks/solana/token_prices/{addresses}`): Values SPL and Token-2022 holdings inside a user's wallet and separates priced tokens from unpriced/dust tokens.
- **CoinGecko Simple Price & Historical Market Chart** (`/api/v3/simple/price` and `/api/v3/coins/{id}/market_chart`): Powers live SOL valuation, 7-day token trend sparklines, and the historical DCA simulator.

Supports both CoinGecko **Analyst/Pro** keys (`x-cg-pro-api-key`), **Demo** keys (`x-cg-demo-api-key`), and public fallback endpoints.

---

## How Solana Is Used

SolGuard connects directly to Solana Mainnet via `@solana/web3.js` (`src/lib/solana.ts`):

- **On-Chain Mint Inspection (`getParsedAccountInfo`):** Reads the live mint account to verify whether the address is a valid `SPL Token` or `Token-2022` mint and checks whether `mintAuthority` or `freezeAuthority` is still active or revoked.
- **Wallet Holdings Snapshot (`getBalance` + `getParsedTokenAccountsByOwner`):** Queries native SOL balance and all `SPL Token` and `Token-2022` accounts for any public wallet address in read-only mode (plus optional Phantom `window.solana.connect()` read-only address import).

---

## Local Setup

### Prerequisites
- Node.js `20+` and `npm`

### Installation

```bash
git clone https://github.com/suleymanlord212147-star/solguard.git
cd solguard
npm install
cp .env.example .env.local
```

Configure `.env.local` (optional — works out of the box with public endpoints, or add your CoinGecko Analyst/Demo API key for higher rate limits):

```env
COINGECKO_API_KEY=your_key_here
COINGECKO_API_TYPE=pro
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

Run in development or production:

```bash
npm run dev
# or
npm run build && npm run start
```

Open [http://localhost:3000](http://localhost:3000).

---

## Data Attribution

- Market & historical data: [Powered by CoinGecko API](https://www.coingecko.com/en/api)
- On-chain DEX pool data: [On-chain data provided by GeckoTerminal](https://www.geckoterminal.com)


---

## Latest Suite Upgrades (CoinGecko × Solana Intelligence Suite)
- **5-Axis SVG Safety Radar & Score Breakdown:** Interactive SVG radar visualization across Authority, Liquidity, Volume, Stability, and Overall Health, paired with animated circular safety gauges.
- **Trade Impact Guard:** Real-time AMM slippage & price impact estimator for `$500`, `$5,000`, and `$50,000` trade sizes against live DEX pool reserves.
- **Head-to-Head Compare Mode (`Compare` tab):** Side-by-side live comparison of two Solana tokens across on-chain authorities, liquidity, volume, and safety score.
- **Persistent Watchlist & Security Exports:** Browser-persisted watchlist (`localStorage`), one-click `.txt` Safety Certificate download, and copyable Markdown security badge.
- **Cross-App Suite Links:** Seamless 1-click navigation to [SolPulse](https://solpulse-beta.vercel.app/) and [GeckoScout AI](https://geckoscout.vercel.app/).
