import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const redis = vi.hoisted(() => ({ sendCommand: vi.fn(), connect: vi.fn(), on: vi.fn(), isOpen: true }));
vi.mock('redis', () => ({ createClient: () => redis }));
vi.mock('../src/services/ProdutoService', () => ({ ProdutoService: { updateProduto: vi.fn() } }));
import { ProdutoController } from '../src/controllers/ProdutoController';
import { ProdutoService } from '../src/services/ProdutoService';

beforeEach(() => {
  vi.stubEnv('REDIS_URL', 'redis://localhost:6379');
  redis.connect.mockResolvedValue(redis);
  redis.sendCommand.mockRejectedValue(new Error('unavailable'));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('product update with Redis unavailable', () => {
  it('returns the persisted product as success without asking the user to save twice', async () => {
    const persisted = { id_produto: 12, produto: 'Mochila atualizada' };
    vi.mocked(ProdutoService.updateProduto).mockResolvedValue(persisted as never);
    const res: any = { status: vi.fn(), json: vi.fn() };
    res.status.mockReturnValue(res);
    await ProdutoController.update({ user: { id_empresa: 7 }, params: { id: '12' }, body: { produto: persisted.produto } } as any, res);
    expect(ProdutoService.updateProduto).toHaveBeenCalledOnce();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, data: persisted }));
    expect(redis.sendCommand).toHaveBeenCalled();
  });
});
