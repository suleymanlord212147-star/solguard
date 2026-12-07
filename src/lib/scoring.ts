import type { GeckoTokenMarket } from "./coingecko";
import type { OnchainMintSecurity } from "./solana";

export type RiskLevel = "low" | "caution" | "high";

export interface SafetyCheckItem {
  id: string;
  label: string;
  status: "pass" | "warn" | "fail";
  plainEnglish: string;
}

export interface TokenSafetyReport {
  score: number;
  riskLevel: RiskLevel;
  verdictTitle: string;
  verdictSummary: string;
  checks: SafetyCheckItem[];
}

export function evaluateTokenSafety(
  onchain: OnchainMintSecurity,
  market: GeckoTokenMarket | null
): TokenSafetyReport {
  let score = 100;
  const checks: SafetyCheckItem[] = [];

  if (!onchain.isValidMint) {
    return {
      score: 0,
      riskLevel: "high",
      verdictTitle: "Not a Valid Solana Token Mint",
      verdictSummary:
        "This address does not match an active SPL or Token-2022 mint on Solana Mainnet. Double-check the address before sending funds.",
      checks: [
        {
          id: "valid-mint",
          label: "Solana Mint Verification",
          status: "fail",
          plainEnglish: "No initialized token mint was found at this address on Solana.",
        },
      ],
    };
  }

  // 1. Mint Authority
  if (onchain.mintAuthority) {
    score -= 25;
    checks.push({
      id: "mint-authority",
      label: "Mint Authority",
      status: "warn",
      plainEnglish:
        "The creator can still mint new tokens. Note: established stablecoins (like USDC) keep this for compliance, while meme tokens with active mint authority carry dilution risk.",
    });
  } else {
    checks.push({
      id: "mint-authority",
      label: "Mint Authority",
      status: "pass",
      plainEnglish: "Mint authority is disabled (revoked). Nobody can print extra supply out of thin air.",
    });
  }

  // 2. Freeze Authority
  if (onchain.freezeAuthority) {
    score -= 20;
    checks.push({
      id: "freeze-authority",
      label: "Freeze Authority",
      status: "warn",
      plainEnglish:
        "An admin address has permission to freeze token transfers in user wallets. Common for regulated stablecoins, risky for unknown community tokens.",
    });
  } else {
    checks.push({
      id: "freeze-authority",
      label: "Freeze Authority",
      status: "pass",
      plainEnglish: "Freeze authority is disabled. No external wallet can lock your tokens.",
    });
  }

  // 3. Liquidity Pool Depth
  const liquidity = market?.reserveUsd ?? 0;
  if (!market || liquidity <= 0) {
    score -= 35;
    checks.push({
      id: "liquidity",
      label: "DEX Liquidity Depth",
      status: "fail",
      plainEnglish:
        "No active liquidity pool was found on GeckoTerminal. You may not be able to sell this token easily.",
    });
  } else if (liquidity < 25_000) {
    score -= 20;
    checks.push({
      id: "liquidity",
      label: "DEX Liquidity Depth",
      status: "warn",
      plainEnglish: `Pool liquidity is thin ($${Math.round(liquidity).toLocaleString("en-US")}). Larger orders may suffer heavy price slippage.`,
    });
  } else {
    checks.push({
      id: "liquidity",
      label: "DEX Liquidity Depth",
      status: "pass",
      plainEnglish: `Healthy DEX liquidity ($${Math.round(liquidity).toLocaleString("en-US")}) supports smoother swaps with lower slippage.`,
    });
  }

  // 4. 24h Trading Activity
  const vol24h = market?.volume24hUsd ?? 0;
  if (vol24h < 1_000) {
    score -= 15;
    checks.push({
      id: "volume",
      label: "24h Trading Activity",
      status: "warn",
      plainEnglish: "Very low 24-hour trading volume. Entering or exiting quickly could be difficult.",
    });
  } else {
    checks.push({
      id: "volume",
      label: "24h Trading Activity",
      status: "pass",
      plainEnglish: `Active 24h trading volume ($${Math.round(vol24h).toLocaleString("en-US")}) confirms real market demand.`,
    });
  }

  // 5. Pool Age
  if (market?.poolCreatedAt) {
    const ageDays = (Date.now() - new Date(market.poolCreatedAt).getTime()) / (1000 * 60 * 60 * 24);
    if (ageDays < 7) {
      score -= 10;
      checks.push({
        id: "pool-age",
        label: "Pool Age",
        status: "warn",
        plainEnglish: `Top DEX pool is only ${Math.max(1, Math.floor(ageDays))} day(s) old. Very new pools carry higher volatility.`,
      });
    } else {
      checks.push({
        id: "pool-age",
        label: "Pool Age",
        status: "pass",
        plainEnglish: `Top liquidity pool has been live for ${Math.floor(ageDays)} days.`,
      });
    }
  }

  // 6. CoinGecko Listing Recognition
  if (market?.coingeckoCoinId) {
    checks.push({
      id: "cg-verified",
      label: "CoinGecko Index",
      status: "pass",
      plainEnglish: `Indexed on CoinGecko (${market.coingeckoCoinId}) with verified market metadata.`,
    });
  } else {
    score -= 5;
    checks.push({
      id: "cg-verified",
      label: "CoinGecko Index",
      status: "warn",
      plainEnglish: "Not yet listed as a primary CoinGecko asset; tracked via on-chain GeckoTerminal pools.",
    });
  }

  const clamped = Math.max(0, Math.min(100, score));
  const riskLevel: RiskLevel = clamped >= 75 ? "low" : clamped >= 45 ? "caution" : "high";

  const verdictTitle =
    riskLevel === "low"
      ? "Strong On-Chain & Market Health"
      : riskLevel === "caution"
      ? "Review Caution Flags Before Swapping"
      : "High Risk — Proceed With Extreme Care";

  const verdictSummary =
    riskLevel === "low"
      ? "This token passes key Solana authority and liquidity checks for everyday users."
      : riskLevel === "caution"
      ? "Some authority or liquidity warnings were detected. Read each plain-English note below before trading."
      : "Critical liquidity or authority risks detected. Beginners should avoid interacting unless fully verified.";

  return { score: clamped, riskLevel, verdictTitle, verdictSummary, checks };
}
