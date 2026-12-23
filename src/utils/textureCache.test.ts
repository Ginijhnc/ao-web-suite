import type {
	GetResult,
	GraphicFileName,
	StoredGraphic,
	StoreName,
} from '@Types/database';
import {
	describe,
	it,
	expect,
	vi,
	afterAll,
	beforeAll,
	beforeEach,
} from 'vitest';
import type * as TextureCache from './textureCache';

const { getRecordMock } = vi.hoisted(() => {
	return {
		getRecordMock:
			vi.fn<
				(
					storeName: StoreName,
					name: string,
				) => Promise<GetResult<StoredGraphic>>
			>(),
	};
});

/* isolate: false shares the module cache between test files, so another
file may have already loaded the cache with the real database. A hoisted
vi.mock can also lose a race with the previous file's mock cleanup, so
the mock is registered after the reset and right before a fresh import. */
let textureCache: typeof TextureCache;

beforeAll(async () => {
	vi.resetModules();
	vi.doMock('@Utils/database', () => {
		return {
			getRecord: getRecordMock,
		};
	});
	textureCache = await import('./textureCache');
});

afterAll(() => {
	vi.unstubAllGlobals();
});

const ATLAS_SIZE = 4096;

/** Brands a plain name, which `getGraphicFileName` does in the app. */
const asFileName = (name: string): GraphicFileName => {
	return name as GraphicFileName;
};

/** A successful graphic read. Fake bytes: decoding is stubbed. */
const storedGraphic = (name: string): GetResult<StoredGraphic> => {
	return {
		success: true,
		value: {
			name,
			size: 8,
			type: 'image/png',
			lastModified: 0,
			data: new ArrayBuffer(8),
		},
	};
};

/**
 * Reads of one file from the graphics store, which is how many times
 * the cache read it from IndexedDB: the way tests see cache hits and
 * misses.
 */
const readsOf = (name: string): number => {
	return getRecordMock.mock.calls.filter(([, fileName]) => {
		return fileName === name;
	}).length;
};

/** Requests a sprite's textures from plain names, so tests stay short. */
const load = (
	key: string,
	names: ReadonlyArray<string>,
): Promise<ReadonlyMap<GraphicFileName, ImageBitmap>> => {
	return textureCache.loadSpriteTextures(key, names.map(asFileName));
};

/**
 * Starts each load only after the previous one finished, so the eviction
 * tests know which file the cache considers least recently used.
 */
const loadInSequence = (
	names: ReadonlyArray<string>,
): Promise<unknown> => {
	return names.reduce<Promise<unknown>>((previous, name) => {
		return previous.then(() => {
			return load(`grh-${name}`, [name]);
		});
	}, Promise.resolve());
};

beforeEach(() => {
	vi.clearAllMocks();
	textureCache.clearTextureCache();
	getRecordMock.mockImplementation((_storeName, name) => {
		return Promise.resolve(storedGraphic(name));
	});
	vi.stubGlobal(
		'createImageBitmap',
		vi.fn(() => {
			return Promise.resolve({
				width: ATLAS_SIZE,
				height: ATLAS_SIZE,
			});
		}),
	);
});

describe('loadSpriteTextures', () => {
	it('reads and decodes a shared texture once for concurrent sprites', async () => {
		await Promise.all([
			load('grh-1', ['a0.png']),
			load('grh-2', ['a0.png']),
		]);
		expect(readsOf('a0.png')).toBe(1);
	});

	it('returns the same request on every render of a sprite, as use() requires', () => {
		expect(load('grh-1', ['a0.png'])).toBe(load('grh-1', ['a0.png']));
	});

	it('gives a sprite spanning two atlases a bitmap for each of them', async () => {
		const textures = await load('grh-1', ['a0.png', 'a1.png']);
		expect(textures.get(asFileName('a0.png'))).toBeDefined();
		expect(textures.get(asFileName('a1.png'))).toBeDefined();
	});

	it('keeps a decoded texture for later sprites on the same atlas', async () => {
		await load('grh-1', ['a0.png']);
		await load('grh-2', ['a0.png']);
		expect(readsOf('a0.png')).toBe(1);
	});

	it('names the file when the IDB read fails and retries on the next request', async () => {
		getRecordMock.mockResolvedValueOnce({
			success: false,
			error: new Error('not found'),
		});
		await expect(load('grh-1', ['a0.png'])).rejects.toThrow('a0.png');

		await load('grh-1', ['a0.png']);
		expect(readsOf('a0.png')).toBe(2);
	});

	it('names the file when the image cannot be decoded', async () => {
		vi.stubGlobal(
			'createImageBitmap',
			vi.fn(() => {
				return Promise.reject(new Error('corrupt'));
			}),
		);
		await expect(load('grh-1', ['a0.png'])).rejects.toThrow(
			/a0\.png.*corrupt/,
		);
	});

	it('evicts the least recently used texture once the budget is exceeded', async () => {
		await loadInSequence([
			'a.png',
			'b.png',
			'c.png',
			'd.png',
			'e.png',
		]);
		await load('grh-a-again', ['a.png']);
		expect(readsOf('a.png')).toBe(2);
	});

	it('treats a cache hit as recent use', async () => {
		await loadInSequence(['a.png', 'b.png', 'c.png', 'd.png']);
		await load('grh-a-touch', ['a.png']);
		await load('grh-e.png', ['e.png']);

		await load('grh-a-again', ['a.png']);
		await load('grh-b-again', ['b.png']);
		expect(readsOf('a.png')).toBe(1);
		expect(readsOf('b.png')).toBe(2);
	});
});

describe('preloadTexture', () => {
	it('lets a later sprite on the preloaded atlas draw without reading IDB again', async () => {
		await textureCache.preloadTexture(asFileName('a0.png'));
		await load('grh-1', ['a0.png']);
		expect(readsOf('a0.png')).toBe(1);
	});

	it('rejects with the file name so the failure can be logged, and a sprite retries it', async () => {
		getRecordMock.mockResolvedValueOnce({
			success: false,
			error: new Error('not found'),
		});
		await expect(
			textureCache.preloadTexture(asFileName('a0.png')),
		).rejects.toThrow('a0.png');

		await load('grh-1', ['a0.png']);
		expect(readsOf('a0.png')).toBe(2);
	});
});

describe('getDecodedSpriteTextures', () => {
	const getDecoded = (
		key: string,
		names: ReadonlyArray<string>,
	): ReadonlyMap<GraphicFileName, ImageBitmap> | null => {
		return textureCache.getDecodedSpriteTextures(
			key,
			names.map(asFileName),
		);
	};

	it('gives a sprite on a preloaded atlas its texture without waiting or reading IDB again', async () => {
		await textureCache.preloadTexture(asFileName('a0.png'));
		const textures = getDecoded('grh-1204', ['a0.png']);
		expect(textures?.get(asFileName('a0.png'))).toBeDefined();
		expect(readsOf('a0.png')).toBe(1);
	});

	it('returns nothing while the texture is still decoding', () => {
		void textureCache.preloadTexture(asFileName('a0.png'));
		expect(getDecoded('grh-1204', ['a0.png'])).toBeNull();
	});

	it('returns nothing when only one of the atlases of a sprite is decoded', async () => {
		await textureCache.preloadTexture(asFileName('a0.png'));
		expect(getDecoded('grh-1', ['a0.png', 'a1.png'])).toBeNull();
	});

	it('returns the same textures on every render, so the animation is not restarted', async () => {
		await textureCache.preloadTexture(asFileName('a0.png'));
		expect(getDecoded('grh-1204', ['a0.png'])).toBe(
			getDecoded('grh-1204', ['a0.png']),
		);
	});

	it('returns the textures of a sprite that finished loading', async () => {
		const loaded = await load('grh-1204', ['a0.png']);
		expect(getDecoded('grh-1204', ['a0.png'])).toBe(loaded);
	});

	it('returns nothing after the cache is cleared', async () => {
		await load('grh-1204', ['a0.png']);
		textureCache.clearTextureCache();
		expect(getDecoded('grh-1204', ['a0.png'])).toBeNull();
	});

	it('treats a decoded hit as recent use', async () => {
		await loadInSequence(['a.png', 'b.png', 'c.png', 'd.png']);
		getDecoded('grh-a-touch', ['a.png']);
		await load('grh-e.png', ['e.png']);

		await load('grh-a-again', ['a.png']);
		await load('grh-b-again', ['b.png']);
		expect(readsOf('a.png')).toBe(1);
		expect(readsOf('b.png')).toBe(2);
	});
});

describe('clearTextureCache', () => {
	it('makes the next request read IDB again', async () => {
		await load('grh-1', ['a0.png']);
		textureCache.clearTextureCache();
		await load('grh-1', ['a0.png']);
		expect(readsOf('a0.png')).toBe(2);
	});

	it('does not count a texture that finishes decoding after the clear', async () => {
		const stale = load('grh-stale', ['a.png']);
		textureCache.clearTextureCache();
		await stale;

		await loadInSequence(['b.png', 'c.png', 'd.png', 'e.png']);
		await load('grh-b-again', ['b.png']);
		expect(readsOf('b.png')).toBe(1);
	});
});
