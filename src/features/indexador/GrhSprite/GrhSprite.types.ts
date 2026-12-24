import type { ResolvedGrh } from '@Helpers/grh';
import type { GraphicFileName } from '@Types/database';
import type { GraficosIndice, GrhId } from '@Types/indices';

export type GrhSpriteProps = {
	grhId: GrhId;
	/**
	 * Graficos entries to draw from instead of the stored ones. The edit
	 * dialog passes the draft's.
	 */
	graficosOverride?: GraficosIndice;
};

export type SpriteMessageProps = {
	text: string;
};

export type GrhCanvasProps = {
	grh: ResolvedGrh;
	/** One file name per frame, aligned by index with `grh.frames`. */
	frameFileNames: ReadonlyArray<GraphicFileName>;
	textures: ReadonlyMap<GraphicFileName, ImageBitmap>;
};

export type SuspendedGrhCanvasProps = Omit<GrhCanvasProps, 'textures'> & {
	request: Promise<GrhCanvasProps['textures']>;
};
