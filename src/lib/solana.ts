import { Connection, PublicKey, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getCached, setCached } from "./cache";

const DEFAULT_SOLANA_RPC = "https://api.mainnet-beta.solana.com";
const TOKEN_PROGRAM_ID = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const TOKEN_2022_PROGRAM_ID = new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");

function getConnection(): Connection {
  const rpcUrl = process.env.SOLANA_RPC_URL?.trim() || DEFAULT_SOLANA_RPC;
  return new Connection(rpcUrl, "confirmed");
}

export function isValidSolanaAddress(address: string): boolean {
  try {
    new PublicKey(address.trim());
    return true;
  } catch {
    return false;
  }
}

export interface OnchainMintSecurity {
  mintAddress: string;
  isValidMint: boolean;
  program: "SPL Token" | "Token-2022" | "Native SOL" | "Unknown";
  mintAuthority: string | null;
  freezeAuthority: string | null;
  supplyFormatted: number | null;
  decimals: number | null;
  isInitialized: boolean;
}

const WRAPPED_SOL_MINT = "So11111111111111111111111111111111111111112";

export async function getOnchainMintSecurity(mintAddress: string): Promise<OnchainMintSecurity> {
  const clean = mintAddress.trim();
  if (clean === WRAPPED_SOL_MINT) {
    return {
      mintAddress: clean,
      isValidMint: true,
      program: "Native SOL",
      mintAuthority: null,
      freezeAuthority: null,
      supplyFormatted: null,
      decimals: 9,
      isInitialized: true,
    };
  }

  const cacheKey = `sol:mint:${clean}`;
  const cached = getCached<OnchainMintSecurity>(cacheKey);
  if (cached) return cached;

  const conn = getConnection();
  const pubkey = new PublicKey(clean);
  const info = await conn.getParsedAccountInfo(pubkey);

  if (!info.value || typeof info.value.data !== "object" || !("parsed" in info.value.data)) {
    return {
      mintAddress: clean,
      isValidMint: false,
      program: "Unknown",
      mintAuthority: null,
      freezeAuthority: null,
      supplyFormatted: null,
      decimals: null,
      isInitialized: false,
    };
  }

  const parsedData = info.value.data as {
    program?: string;
    parsed?: {
      type?: string;
      info?: {
        decimals?: number;
        supply?: string;
        mintAuthority?: string | null;
        freezeAuthority?: string | null;
        isInitialized?: boolean;
      };
    };
  };

  const mintInfo = parsedData.parsed?.info;
  const isMint = parsedData.parsed?.type === "mint" && Boolean(mintInfo);
  const decimals = typeof mintInfo?.decimals === "number" ? mintInfo.decimals : null;
  const rawSupply = mintInfo?.supply ? Number(mintInfo.supply) : null;
  const supplyFormatted =
    rawSupply !== null && decimals !== null ? rawSupply / Math.pow(10, decimals) : null;

  const programOwner = info.value.owner.toBase58();
  const program =
    programOwner === TOKEN_2022_PROGRAM_ID.toBase58()
      ? "Token-2022"
      : programOwner === TOKEN_PROGRAM_ID.toBase58()
      ? "SPL Token"
      : "Unknown";

  const result: OnchainMintSecurity = {
    mintAddress: clean,
    isValidMint: isMint,
    program,
    mintAuthority: mintInfo?.mintAuthority ?? null,
    freezeAuthority: mintInfo?.freezeAuthority ?? null,
    supplyFormatted,
    decimals,
    isInitialized: Boolean(mintInfo?.isInitialized),
  };

  setCached(cacheKey, result, 120_000);
  return result;
}

export interface WalletTokenHolding {
  mint: string;
  amount: number;
  decimals: number;
  program: "SPL Token" | "Token-2022";
}

export interface WalletOnchainSnapshot {
  address: string;
  solBalance: number;
  holdings: WalletTokenHolding[];
}

export async function getWalletOnchainSnapshot(walletAddress: string): Promise<WalletOnchainSnapshot> {
  const clean = walletAddress.trim();
  const cacheKey = `sol:wallet:${clean}`;
  const cached = getCached<WalletOnchainSnapshot>(cacheKey);
  if (cached) return cached;

  const conn = getConnection();
  const pubkey = new PublicKey(clean);

  const [lamports, splAccounts, token22Accounts] = await Promise.all([
    conn.getBalance(pubkey),
    conn.getParsedTokenAccountsByOwner(pubkey, { programId: TOKEN_PROGRAM_ID }),
    conn.getParsedTokenAccountsByOwner(pubkey, { programId: TOKEN_2022_PROGRAM_ID }),
  ]);

  const holdingsMap = new Map<string, WalletTokenHolding>();

  const collect = (
    accounts: typeof splAccounts.value,
    program: "SPL Token" | "Token-2022"
  ) => {
    for (const acc of accounts) {
      const info = acc.account.data.parsed?.info as
        | {
            mint?: string;
            tokenAmount?: { uiAmount?: number | null; decimals?: number };
          }
        | undefined;
      const mint = info?.mint;
      const amount = info?.tokenAmount?.uiAmount ?? 0;
      const decimals = info?.tokenAmount?.decimals ?? 0;
      if (!mint || amount <= 0) continue;

      const existing = holdingsMap.get(mint);
      if (existing) {
        existing.amount += amount;
      } else {
        holdingsMap.set(mint, { mint, amount, decimals, program });
      }
    }
  };

  collect(splAccounts.value, "SPL Token");
  collect(token22Accounts.value, "Token-2022");

  const snapshot: WalletOnchainSnapshot = {
    address: clean,
    solBalance: Number(lamports) / LAMPORTS_PER_SOL,
    holdings: Array.from(holdingsMap.values()),
  };

  setCached(cacheKey, snapshot, 45_000);
  return snapshot;
}
