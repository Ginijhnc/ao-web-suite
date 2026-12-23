import { DB_STORE_NAMES } from '@Constants/database';
import { TEXTURE_CACHE_MAX_BYTES } from '@Constants/indexador';
import type { GraphicFileName, StoredGraphic } from '@Types/database';
import { getRecord } from '@Utils/database';

type CachedTexture = {
	promise: Promise<ImageBitmap>;
	bytes: number;
	bitmap: ImageBitmap | null;
};

type SpriteTextures = ReadonlyMap<GraphicFileName, ImageBitmap>;

type SpriteRequest = {
	promise: Promise<SpriteTextures>;
	fileNames: ReadonlyArray<GraphicFileName>;
	textures: SpriteTextures | null;
};

const textures = new Map<GraphicFileName, CachedTexture>();
const spriteRequests = new Map<string, SpriteRequest>();
let totalBytes = 0;

/**
 * Reads a texture from IDB and decodes it off the main thread. Errors
 * name the file so the ErrorBoundary log says which texture failed.
 */
const decodeTexture = async (
	fileName: GraphicFileName,
): Promise<ImageBitmap> => {
	const result = await getRecord<StoredGraphic>(
		DB_STORE_NAMES.GRAPHICS,
		fileName,
	);
	if (!result.success) {
		throw new Error(
			`loadTexture(${fileName}): ${result.error.message}`,
		);
	}
	const blob = new Blob([result.value.data], {
		type: result.value.type,
	});
	try {
		return await createImageBitmap(blob);
	} catch (error) {
		const detail =
			error instanceof Error ? error.message : String(error);
		throw new Error(
			`loadTexture(${fileName}): could not decode (${detail})`,
		);
	}
};

/**
 * Drops least recently used textures until the cache fits the budget.
 * Only references are dropped, so canvases still drawing keep working.
 */
const evict = (): void => {
	for (const [name, entry] of textures) {
		if (totalBytes <= TEXTURE_CACHE_MAX_BYTES) {
			return;
		}
		// in-flight decodes have no size yet
		if (entry.bytes === 0) {
			continue;
		}
		textures.delete(name);
		totalBytes -= entry.bytes;
		for (const [key, request] of spriteRequests) {
			if (request.fileNames.includes(name)) {
				spriteRequests.delete(key);
			}
		}
	}
};

const markRecentlyUsed = (
	fileName: GraphicFileName,
): CachedTexture | undefined => {
	const cached = textures.get(fileName);
	if (cached) {
		textures.delete(fileName);
		textures.set(fileName, cached);
	}
	return cached;
};

/**
 * Returns the cached decode for a file, starting it on first use and
 * marking it as most recently used on every hit.
 */
const loadTexture = (fileName: GraphicFileName): Promise<ImageBitmap> => {
	const cached = markRecentlyUsed(fileName);
	if (cached) {
		return cached.promise;
	}
	const entry: CachedTexture = {
		promise: decodeTexture(fileName),
		bytes: 0,
		bitmap: null,
	};
	textures.set(fileName, entry);
	entry.promise.then(
		(bitmap) => {
			// cleared while decoding, so it no longer counts toward the budget
			if (textures.get(fileName) !== entry) {
				return;
			}
			entry.bytes = bitmap.width * bitmap.height * 4;
			entry.bitmap = bitmap;
			totalBytes += entry.bytes;
			evict();
		},
		() => {
			/* not swallowed: the rejection reaches use() and the
			ErrorBoundary, which logs it */
			if (textures.get(fileName) === entry) {
				textures.delete(fileName);
			}
		},
	);
	return entry.promise;
};

/**
 * Returns a stable promise per key so it can be passed to React's
 * `use()`. Rejected requests are dropped so a retry reads IDB again.
 */
export const loadSpriteTextures = (
	key: string,
	fileNames: ReadonlyArray<GraphicFileName>,
): Promise<SpriteTextures> => {
	const cached = spriteRequests.get(key);
	if (cached) {
		return cached.promise;
	}
	const request: SpriteRequest = {
		promise: Promise.all(
			fileNames.map(async (name) => {
				const bitmap = await loadTexture(name);
				return [name, bitmap] as const;
			}),
		).then((pairs) => {
			const resolved = new Map(pairs);
			request.textures = resolved;
			return resolved;
		}),
		fileNames,
		textures: null,
	};
	const { promise } = request;
	spriteRequests.set(key, request);
	void promise.catch(() => {
		/* not swallowed: same rejection is thrown by use() */
		if (spriteRequests.get(key) === request) {
			spriteRequests.delete(key);
		}
	});
	return promise;
};

export const getDecodedSpriteTextures = (
	key: string,
	fileNames: ReadonlyArray<GraphicFileName>,
): SpriteTextures | null => {
	const cached = spriteRequests.get(key);
	if (cached?.textures) {
		cached.fileNames.forEach(markRecentlyUsed);
		return cached.textures;
	}
	const decoded = fileNames.flatMap((name) => {
		const bitmap = textures.get(name)?.bitmap;
		return bitmap ? [[name, bitmap] as const] : [];
	});
	if (decoded.length !== fileNames.length) {
		return null;
	}
	fileNames.forEach(markRecentlyUsed);
	const resolved = new Map(decoded);
	spriteRequests.set(key, {
		promise: Promise.resolve(resolved),
		fileNames,
		textures: resolved,
	});
	return resolved;
};

/**
 * One line on purpose: it calls `loadTexture` but returns no bitmap, so
 * no caller keeps a texture in memory after this cache evicts it.
 */
export const preloadTexture = async (
	fileName: GraphicFileName,
): Promise<void> => {
	await loadTexture(fileName);
};

/**
 * Releases every cached texture. Called when the Indexador unmounts and
 * when graphics change, so no stale or unused bitmap stays in memory.
 */
export const clearTextureCache = (): void => {
	textures.clear();
	spriteRequests.clear();
	totalBytes = 0;
};
