import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EMBEDDING_CONFIG } from '@/config/embeddings.config';
import type { IEmbedder } from '@/infra/embeddings/types';

describe('getEmbedder singleton', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it('creates a new Embedder instance on first call', async () => {
    const mockLogger = { info: vi.fn(), error: vi.fn() };

    vi.doMock('@/infra/logger/createLogger', () => ({
      createLogger: vi.fn().mockReturnValue(mockLogger),
    }));

    const EmbedderMock = vi.fn(
      () => ({ embed: vi.fn() }) as unknown as IEmbedder,
    );
    vi.doMock('@/infra/embeddings/Embedder', () => ({
      Embedder: EmbedderMock,
    }));

    const { getEmbedder } = await import('@/infra/embeddings/EmbedderFactory');

    const instance = getEmbedder();
    expect(EmbedderMock).toHaveBeenCalledWith(EMBEDDING_CONFIG, mockLogger);
    expect(instance).toHaveProperty('embed');
  });

  it('returns same instance on subsequent calls', async () => {
    const EmbedderMock = vi.fn(() => ({ embed: vi.fn() }));
    vi.doMock('@/infra/embeddings/Embedder', () => ({
      Embedder: EmbedderMock,
    }));
    vi.doMock('@/infra/logger/createLogger', () => ({
      createLogger: vi.fn(() => ({ info: vi.fn(), error: vi.fn() })),
    }));

    const { getEmbedder } = await import('@/infra/embeddings/EmbedderFactory');
    const first = getEmbedder();
    const second = getEmbedder();

    expect(first).toBe(second);
    expect(EmbedderMock).toHaveBeenCalledTimes(1);
  });

  it('recreates instance if module cache is cleared', async () => {
    // 1️⃣ Primeira carga
    const EmbedderMock1 = vi.fn(() => ({ embed: vi.fn() }));
    vi.doMock('@/infra/embeddings/Embedder', () => ({
      Embedder: EmbedderMock1,
    }));
    vi.doMock('@/infra/logger/createLogger', () => ({
      createLogger: vi.fn(() => ({ info: vi.fn(), error: vi.fn() })),
    }));

    const mod1 = await import('@/infra/embeddings/EmbedderFactory');
    const first = mod1.getEmbedder();

    // 2️⃣ Reset e segunda carga (novo mock)
    vi.resetModules();
    const EmbedderMock2 = vi.fn(() => ({ embed: vi.fn() }));
    vi.doMock('@/infra/embeddings/Embedder', () => ({
      Embedder: EmbedderMock2,
    }));
    vi.doMock('@/infra/logger/createLogger', () => ({
      createLogger: vi.fn(() => ({ info: vi.fn(), error: vi.fn() })),
    }));

    const mod2 = await import('@/infra/embeddings/EmbedderFactory');
    const second = mod2.getEmbedder();

    expect(second).not.toBe(first);
    expect(EmbedderMock1).toHaveBeenCalledTimes(1);
    expect(EmbedderMock2).toHaveBeenCalledTimes(1);
  });
});
