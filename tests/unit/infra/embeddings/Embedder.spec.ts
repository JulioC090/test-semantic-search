import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { Embedder } from '@/infra/embeddings/Embedder';
import { pipeline, FeatureExtractionPipeline } from '@xenova/transformers';
import { Logger } from 'pino';

vi.mock('@xenova/transformers', () => ({
  pipeline: vi.fn(),
}));

const mockLogger = {
  info: vi.fn(),
  debug: vi.fn(),
  error: vi.fn(),
} as unknown as Logger;

describe('Embedder', () => {
  const mockModelName = 'test-model';
  const mockOutput = { data: Float32Array.from([0.1, 0.2, 0.3]) };

  let mockPipelineFn: FeatureExtractionPipeline;

  beforeEach(() => {
    vi.resetAllMocks();
    mockPipelineFn = vi.fn(
      async () => mockOutput,
    ) as unknown as FeatureExtractionPipeline;
    (pipeline as unknown as Mock).mockResolvedValue(mockPipelineFn);
  });

  const makeEmbedder = () =>
    new Embedder(
      { model: mockModelName, pooling: 'mean', normalize: true, dimensions: 3 },
      mockLogger,
    );

  describe('Initialization', () => {
    it('loads model lazily on first call', async () => {
      const embedder = makeEmbedder();
      const result = await embedder.embed('hello');

      expect(pipeline).toHaveBeenCalledWith(
        'feature-extraction',
        mockModelName,
      );
      expect(mockLogger.info).toHaveBeenCalledWith(
        `Loading embedding model: ${mockModelName}`,
      );
      expect(result.vector[0]).toBeCloseTo(0.1);
      expect(result.vector[1]).toBeCloseTo(0.2);
      expect(result.vector[2]).toBeCloseTo(0.3);
      expect(result.dims).toBe(3);
      expect(embedder['initializing']).toBe(false);
    });

    it('reuses same model instance for subsequent calls', async () => {
      const embedder = makeEmbedder();
      await embedder.embed('first');
      await embedder.embed('second');
      expect(pipeline).toHaveBeenCalledTimes(1);
    });

    it('waits for initialization when called concurrently', async () => {
      const embedder = makeEmbedder();

      let resolver: (v: FeatureExtractionPipeline) => void;
      const modelPromise = new Promise<FeatureExtractionPipeline>(
        (resolve) => (resolver = resolve),
      );
      (pipeline as unknown as Mock).mockReturnValueOnce(modelPromise);

      const firstCall = embedder.embed('blocking call');

      const secondCall = embedder.embed('waiting call');

      resolver!(mockPipelineFn);
      const [r1, r2] = await Promise.all([firstCall, secondCall]);

      expect(r1.vector.length).toBe(3);
      expect(r2.vector.length).toBe(3);
      expect(mockLogger.debug).toHaveBeenCalledWith(
        'Waiting for embedder initialization...',
      );
    });

    it('logs and throws if model loading fails', async () => {
      const embedder = makeEmbedder();
      (pipeline as unknown as Mock).mockRejectedValueOnce(
        new Error('load fail'),
      );

      await expect(embedder.embed('oops')).rejects.toThrow('load fail');
      expect(mockLogger.error).toHaveBeenCalledWith(
        expect.objectContaining({ err: expect.any(Error) }),
        'Failed to load embedding model.',
      );
      expect(embedder['initializing']).toBe(false);
    });
  });

  describe('Embedding', () => {
    it('throws on empty input', async () => {
      const embedder = makeEmbedder();
      await expect(embedder.embed(' ')).rejects.toThrow(
        'Cannot embed an empty string.',
      );
    });

    it('returns expected structure and logs steps', async () => {
      const embedder = makeEmbedder();
      const result = await embedder.embed('ChatGPT rocks!');

      expect(result.vector[0]).toBeCloseTo(0.1);
      expect(result.vector[1]).toBeCloseTo(0.2);
      expect(result.vector[2]).toBeCloseTo(0.3);
      expect(result.dims).toBe(3);

      expect(mockLogger.debug).toHaveBeenCalledWith(
        { textPreview: 'ChatGPT rocks!' },
        'Generating embedding...',
      );
      expect(mockLogger.debug).toHaveBeenCalledWith(
        { dims: 3 },
        'Embedding generated successfully.',
      );
    });
  });
});
