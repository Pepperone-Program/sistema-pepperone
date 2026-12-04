import { afterEach, describe, expect, it, vi } from 'vitest';
const redis = vi.hoisted(() => ({ connect: vi.fn(), on: vi.fn(), isOpen: false }));
vi.mock('redis', () => ({ createClient: () => redis }));
import { CacheService } from '../../src/services/CacheService';
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
describe('optional Redis cache', () => {
  it('returns loader data when the Redis connection fails', async () => {
    vi.stubEnv('REDIS_URL', 'redis://localhost:6379');
    redis.connect.mockRejectedValue(new Error('timeout'));
    const loader = vi.fn().mockResolvedValue({ items: [{ id_produto: 1 }] });
    expect(await CacheService.getOrSet(CacheService.buildKey('produtos', 'test'), loader)).toEqual({ items: [{ id_produto: 1 }] });
    expect(loader).toHaveBeenCalledOnce();
    expect(redis.connect).toHaveBeenCalledOnce();
  });
});
