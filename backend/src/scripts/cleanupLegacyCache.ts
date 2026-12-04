import 'dotenv/config';
import { createClient } from 'redis';

const url = process.env.REDIS_URL;
const apply = process.argv.includes('--apply');
if (!url) throw new Error('Configure REDIS_URL');
const client = createClient({ url, socket: { connectTimeout: 3000, reconnectStrategy: false } });
client.on('error', (error) => console.error('[Redis]', error.message));

async function command<T>(args: string[]): Promise<T> {
  return await client.sendCommand(args) as T;
}

async function main(): Promise<void> {
  await client.connect();
  try {
  let cursor = '0';
  let found = 0;
  let removed = 0;
  do {
    const [next, keys] = await command<[string, string[]]>(['SCAN', cursor, 'MATCH', 'site-pep:*', 'COUNT', '100']);
    cursor = next;
    const legacy = keys.filter((key) => key.startsWith('site-pep:') && !key.startsWith('site-pep:v2:'));
    found += legacy.length;
    if (apply) {
      for (let i = 0; i < legacy.length; i += 100) {
        removed += await command<number>(['UNLINK', ...legacy.slice(i, i + 100)]);
      }
    }
  } while (cursor !== '0');
  console.info({ legacyKeysFound: found, legacyKeysRemoved: removed, dryRun: !apply });
  } finally {
    await client.quit();
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
