export type CryptoDepositConfig = {
  address: string;
  coin: string;
  network: string;
};

export function getCryptoDepositConfig(): CryptoDepositConfig | null {
  const address =
    process.env.CRYPTO_DEPOSIT_WALLET_ADDRESS ||
    process.env.CRYPTO_WALLET_ADDRESS ||
    process.env.NEXT_PUBLIC_CRYPTO_WALLET_ADDRESS ||
    process.env.DEPOSIT_WALLET_ADDRESS ||
    process.env.WALLET_ADDRESS;
  const normalizedAddress = address?.trim();

  if (!normalizedAddress) return null;

  return {
    address: normalizedAddress,
    coin: process.env.CRYPTO_DEPOSIT_WALLET_COIN?.trim() || 'USDT',
    network: process.env.CRYPTO_DEPOSIT_WALLET_NETWORK?.trim() || 'TRON',
  };
}

export function getCryptoDepositAddress(): string | null {
  return getCryptoDepositConfig()?.address ?? null;
}
