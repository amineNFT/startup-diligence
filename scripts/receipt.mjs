import 'dotenv/config';
import { createClient, createAccount } from 'genlayer-js';
import * as chains from 'genlayer-js/chains';

// Recover a contract address from a deploy tx that timed out client-side but is
// still settling on-chain. Usage: node scripts/receipt.mjs 0x<txHash>
const txHash = process.argv[2];
if (!txHash || !/^0x[0-9a-fA-F]+$/.test(txHash)) {
  console.error('Usage: node scripts/receipt.mjs 0x<txHash>');
  process.exit(1);
}

const NETWORK = process.env.GENLAYER_NETWORK || 'testnetBradbury';
const chain = chains[NETWORK];
if (!chain) {
  console.error(`Unknown network "${NETWORK}".`);
  process.exit(1);
}

const pk = process.env.DEPLOYER_PRIVATE_KEY;
const account = pk && /^0x[0-9a-fA-F]{64}$/.test(pk) ? createAccount(pk) : undefined;
const client = createClient({ chain, account });

console.log(`Polling ${txHash} on ${NETWORK} ...`);

for (let i = 0; i < 90; i++) {
  let tx;
  try {
    tx = await client.getTransaction({ hash: txHash });
  } catch {
    /* not indexed yet */
  }

  const address =
    tx?.data?.contractAddress ?? tx?.contractAddress ?? tx?.recipient;
  const status = tx?.statusName ?? tx?.status;

  if (address) {
    console.log('\n Contract address:', address);
    console.log('   Put this in web/.env.local as NEXT_PUBLIC_CONTRACT_ADDRESS');
    process.exit(0);
  }

  process.stdout.write(`  status: ${status ?? 'pending'}\r`);
  await new Promise((r) => setTimeout(r, 5000));
}

console.error('\nStill undecided after ~7.5 min. Re-run this script later with the same hash.');
process.exit(1);
