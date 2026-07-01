import { createClient } from 'genlayer-js';
import { testnetBradbury } from 'genlayer-js/chains';
import { TransactionStatus } from 'genlayer-js/types';

export const CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ??
  '') as `0x${string}`;

export const HAS_CONTRACT = /^0x[0-9a-fA-F]{40}$/.test(CONTRACT_ADDRESS);

export { TransactionStatus };

// Read-only client (no wallet). Safe to use anywhere.
export const readClient = createClient({ chain: testnetBradbury });

// Wallet client (browser only). Call inside a click handler after connecting.
export function getWriteClient(address: `0x${string}`) {
  const eth = (window as unknown as { ethereum?: unknown }).ethereum;
  return createClient({
    chain: testnetBradbury,
    account: address,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...(eth ? { provider: eth as any } : {}),
  });
}

export async function requestAccount(): Promise<`0x${string}`> {
  const eth = (window as unknown as {
    ethereum?: { request: (a: { method: string }) => Promise<string[]> };
  }).ethereum;
  if (!eth) {
    throw new Error(
      'No wallet detected. Install MetaMask (or a compatible wallet) to submit due diligence.',
    );
  }
  const accounts = await eth.request({ method: 'eth_requestAccounts' });
  return accounts[0] as `0x${string}`;
}
