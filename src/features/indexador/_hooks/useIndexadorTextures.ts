import { MAX_PRELOADED_TEXTURES } from '@Constants/indexador';
import { INDICES_NAMES } from '@Constants/indices';
import { getMostUsedGraphicFileNames } from '@Helpers/grh';
import type { ParsedIndice } from '@Helpers/indices';
import { useMountEffect } from '@Hooks/useMountEffect';
import { useGraphicsFiles } from '@Stores/graphicsStore';
import { useIndices } from '@Stores/indicesStore';
import type { FileMeta } from '@Types/database';
import { log } from '@Utils/logger';
import { runOnIdle } from '@Utils/prefetcher';
import { clearTextureCache, preloadTexture } from '@Utils/textureCache';

/**
 * Loads the atlases that most Grhs point at, so most first clicks draw
 * without waiting. If one fails to load, a warning is logged and the
 * sprite that needs it later tries again.
 */
const preloadMostUsedTextures = (
	graficos: ParsedIndice | undefined,
	files: ReadonlyArray<FileMeta>,
): void => {
	if (graficos?.name !== INDICES_NAMES.GRAFICOS) {
		return;
	}
	getMostUsedGraphicFileNames(
		graficos.entries,
		files,
		MAX_PRELOADED_TEXTURES,
	).forEach((fileName) => {
		preloadTexture(fileName).catch((error: unknown) => {
			const detail =
				error instanceof Error ? error.message : String(error);
			log.warn(
				`Indexador: could not preload ${fileName} (${detail})`,
			);
		});
	});
};

/**
 * Ties the decoded texture cache to the Indexador page: preloads the
 * most used atlases once the page is idle, and releases every texture
 * when the page unmounts.
 */
export const useIndexadorTextures = (): void => {
	const indices = useIndices();
	const files = useGraphicsFiles();

	useMountEffect(() => {
		const cancelPreload = runOnIdle(() => {
			preloadMostUsedTextures(
				indices.get(INDICES_NAMES.GRAFICOS),
				files,
			);
		}, 0);
		return () => {
			cancelPreload();
			clearTextureCache();
		};
	});
};
