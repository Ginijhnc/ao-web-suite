import type { ResolvedGrh } from '@Helpers/grh';
import type { GraphicFileName } from '@Types/database';
import type { GrhId } from '@Types/indices';

export type GrhSpriteProps = {
	grhId: GrhId;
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
