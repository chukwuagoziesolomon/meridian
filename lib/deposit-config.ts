export function getCryptoDepositAddress(): string | null {
  const address =
    process.env.CRYPTO_WALLET_ADDRESS ||
    process.env.NEXT_PUBLIC_CRYPTO_WALLET_ADDRESS ||
    process.env.DEPOSIT_WALLET_ADDRESS ||
    process.env.WALLET_ADDRESS;

  return address?.trim() || null;
}
