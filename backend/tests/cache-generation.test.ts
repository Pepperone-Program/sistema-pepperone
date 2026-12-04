import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const redis = vi.hoisted(() => ({ sendCommand: vi.fn(), connect: vi.fn(), on: vi.fn(), isOpen: true }));
vi.mock('redis', () => ({ createClient: () => redis }));
import { CacheService } from '../src/services/CacheService';

const values = new Map<string, string>();
const calls: string[][] = [];
let failIncr = false;
let failIncrOnce = false;

beforeEach(() => {
  values.clear();
  calls.length = 0;
  failIncr = false;
  failIncrOnce = false;
  vi.stubEnv('REDIS_URL', 'redis://localhost:6379');
  redis.connect.mockResolvedValue(redis);
  redis.sendCommand.mockImplementation(async (command: string[]) => {
    calls.push(command);
    const [operation, key] = command;
    if (operation === 'INCR' && (failIncr || failIncrOnce)) {
      failIncrOnce = false;
      throw new Error('unavailable');
    }
    let result: string | number | null = null;
    if (operation === 'GET') result = values.get(key) ?? null;
    if (operation === 'SET') { values.set(key, command[2]); result = 'OK'; }
    if (operation === 'INCR') {
      result = Number(values.get(key) || 0) + 1;
      values.set(key, String(result));
    }
    return result;
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe('generation based cache', () => {
  it('reads current data after invalidation without scanning keys', async () => {
    const key = CacheService.buildKey('categorias', '7:/api/v1/categorias');
    const loader = vi.fn().mockResolvedValueOnce('old').mockResolvedValueOnce('new');
    expect(await CacheService.getOrSet(key, loader)).toBe('old');
    expect(await CacheService.getOrSet(key, loader)).toBe('old');
    await CacheService.invalidateNamespace('categorias');
    expect(calls.some(([operation, key]) => operation === 'INCR' && key === 'site-pep:v2:generation:tipos-produtos')).toBe(true);
    expect(await CacheService.getOrSet(key, loader)).toBe('new');
    expect(loader).toHaveBeenCalledTimes(2);
    expect(calls.some(([operation]) => operation === 'SCAN' || operation === 'DEL')).toBe(false);
    expect(calls.some(([operation, , , expiry, ttl]) => operation === 'SET' && expiry === 'EX' && ttl === '30')).toBe(true);
  });

  it('does not repopulate the current generation from an older read', async () => {
    const key = CacheService.buildKey('produtos', '7:/api/v1/produtos');
    let resolveOld!: (value: string) => void;
    const old = CacheService.getOrSet(key, () => new Promise<string>((resolve) => { resolveOld = resolve; }));
    await vi.waitFor(() => expect(typeof resolveOld).toBe('function'));
    await CacheService.invalidateNamespace('produtos');
    resolveOld('old');
    expect(await old).toBe('old');
    expect(await CacheService.getOrSet(key, async () => 'new')).toBe('new');
    expect(calls.filter(([operation]) => operation === 'SET')).toHaveLength(1);
  });

  it('reports invalidation failure after a write', async () => {
    failIncr = true;
    await expect(CacheService.invalidateNamespace('banners')).rejects.toMatchObject({
      code: 'CACHE_INVALIDATION_FAILED', statusCode: 503,
    });
  });

  it('retries a transient Redis invalidation failure', async () => {
    failIncrOnce = true;
    await expect(CacheService.invalidateNamespace('banners')).resolves.toBeUndefined();
    expect(calls.filter(([operation]) => operation === 'INCR')).toHaveLength(2);
  });

  it('acknowledges a committed write and bypasses stale Redis data when invalidation fails', async () => {
    const key = CacheService.buildKey('produtos', '7:/api/v1/produtos');
    await CacheService.getOrSet(key, async () => 'old');
    failIncr = true;
    await expect(CacheService.invalidateAfterWrite(['produtos'])).resolves.toBeUndefined();
    expect(await CacheService.getOrSet(key, async () => 'new')).toBe('new');
    expect(calls.filter(([operation, cacheKey]) => operation === 'GET' && cacheKey === 'site-pep:v2:generation:produtos')).toHaveLength(2);
  });
});
