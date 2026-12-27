import {
	DIRECTION_ORDER,
	DIRECTIONAL_INDICES,
	EMPTY_GRH_ID,
	type DirectionalIndiceName,
} from '@Constants/indexador';
import { INDICES_NAMES, type IndiceName } from '@Constants/indices';
import type { IndiceEntry, ParsedIndice } from '@Helpers/indices';
import type { FileMeta, GraphicFileName } from '@Types/database';
import type {
	FxsEntry,
	GraficosAnimationEntry,
	GraficosEntry,
	GraficosIndice,
	GraficosStaticEntry,
	GrhId,
} from '@Types/indices';

export type ResolvedGrh = {
	id: GrhId;
	frames: ReadonlyArray<GraficosStaticEntry>;
	/** Null for static Grhs. */
	frameDurationMs: number | null;
};

type PreviewIssue =
	| { reason: 'grh-not-found'; grhId: GrhId }
	| { reason: 'invalid-velocity'; grhId: GrhId; velocidad: number }
	| { reason: 'invalid-frame'; grhId: GrhId; frameId: GrhId }
	| {
			reason: 'missing-graphic';
			grhId: GrhId;
			grafico: string | number;
	  };

const entriesByIdCache = new WeakMap<
	ReadonlyArray<{ id: number }>,
	ReadonlyMap<number, { id: number }>
>();

/**
 * Builds an id lookup once per entries array so selecting in a 23k
 * índice is O(1). Keyed by array identity, so re-uploads and cross-tab
 * hydration invalidate it without extra bookkeeping.
 */
export const getEntriesById = <T extends { id: number }>(
	entries: ReadonlyArray<T>,
): ReadonlyMap<T['id'], T> => {
	const cached = entriesByIdCache.get(entries);
	if (cached) {
		return cached as ReadonlyMap<T['id'], T>;
	}
	const map = new Map<T['id'], T>(
		entries.map((entry) => {
			return [entry.id, entry] as const;
		}),
	);
	entriesByIdCache.set(entries, map);
	return map;
};

/**
 * Narrows an entry to a graficos animation. Animations list frame ids
 * instead of a texture region, so every renderer branches on this.
 */
export const isAnimationEntry = (
	entry: IndiceEntry,
): entry is GraficosAnimationEntry => {
	return 'frames' in entry;
};

/**
 * Narrows an entry to a static Grh, the only kind that crops a region
 * out of an image.
 */
export const isGraficosStaticEntry = (
	entry: IndiceEntry,
): entry is GraficosStaticEntry => {
	return 'grafico' in entry;
};

/** Narrows any índice entry to a graficos one, static or animated. */
const isGraficosEntry = (entry: IndiceEntry): entry is GraficosEntry => {
	return isGraficosStaticEntry(entry) || isAnimationEntry(entry);
};

/** Narrows any índice entry to an fx, the only kind with an animacion field. */
const isFxEntry = (entry: IndiceEntry): entry is FxsEntry => {
	return 'animacion' in entry;
};

/**
 * Flattens a Grh into drawable frames plus per-frame duration. Returns
 * null for Grh 0 (an entry field meaning "no graphic", which survives
 * upload validation) and for ids missing from graficos.
 */
export const resolveGrh = (
	graficos: GraficosIndice,
	grhId: GrhId,
): ResolvedGrh | null => {
	if (grhId === EMPTY_GRH_ID) {
		return null;
	}
	const byId = getEntriesById(graficos);
	const entry = byId.get(grhId);
	if (!entry) {
		return null;
	}
	if (!isAnimationEntry(entry)) {
		return { id: grhId, frames: [entry], frameDurationMs: null };
	}
	const frames = entry.frames.flatMap((frameId) => {
		const frame = byId.get(frameId);
		return frame && !isAnimationEntry(frame) ? [frame] : [];
	});
	if (frames.length === 0) {
		return null;
	}
	return {
		id: grhId,
		frames,
		frameDurationMs: entry.velocidad / entry.frames.length,
	};
};

/**
 * Maps elapsed time to a frame index. `velocidad` is the full loop in
 * ms, so each frame lasts velocidad / frames.length. Negative elapsed
 * time maps to the first frame: a rAF timestamp marks the start of the
 * frame, so the first tick can come slightly before the start time.
 */
export const getFrameIndex = (
	elapsedMs: number,
	grh: ResolvedGrh,
): number => {
	if (
		grh.frameDurationMs === null ||
		grh.frameDurationMs <= 0 ||
		elapsedMs <= 0
	) {
		return 0;
	}
	return Math.floor(elapsedMs / grh.frameDurationMs) % grh.frames.length;
};

/**
 * The part of a frame its image can provide. A crop past the image
 * edge has nothing to draw there, and sizing the canvas from it could
 * go beyond what the browser is able to allocate.
 */
export const getDrawableFrame = (
	frame: GraficosStaticEntry,
	image: Pick<ImageBitmap, 'width' | 'height'> | undefined,
): GraficosStaticEntry => {
	if (!image) {
		return frame;
	}
	const availableWidth = image.width - frame.offX;
	const availableHeight = image.height - frame.offY;
	const width = Math.max(0, Math.min(frame.width, availableWidth));
	const height = Math.max(0, Math.min(frame.height, availableHeight));
	return { ...frame, width, height };
};

/**
 * Tells whether an entry points to no graphic at all: every direction,
 * or the fx animacion, is Grh 0. These are free slots of the índice,
 * so the list tags them instead of hiding them.
 */
export const isEmptyEntry = (entry: IndiceEntry): boolean => {
	if (isGraficosEntry(entry)) {
		return false;
	}
	if (isFxEntry(entry)) {
		return entry.animacion === EMPTY_GRH_ID;
	}
	return DIRECTION_ORDER.every((direction) => {
		return entry[direction] === EMPTY_GRH_ID;
	});
};

/**
 * Tells whether an índice stores one Grh per direction, which decides
 * between the 2x2 preview grid and a single cell.
 */
export const isDirectionalIndice = (
	name: IndiceName,
): name is DirectionalIndiceName => {
	return (DIRECTIONAL_INDICES as ReadonlyArray<IndiceName>).includes(
		name,
	);
};

/**
 * Maps a selected entry to the Grh ids to preview: one for graficos
 * and fxs, four in DIRECTION_ORDER for directional índices.
 */
export const getPreviewGrhIds = (
	indice: ParsedIndice,
	id: number,
): ReadonlyArray<GrhId> => {
	if (indice.name === INDICES_NAMES.GRAFICOS) {
		// graficos is the only índice whose entry ids are Grh ids
		return [id as GrhId];
	}
	const entry = getEntriesById<IndiceEntry>(indice.entries).get(id);
	return entry ? getEntryGrhIds(entry) : [];
};

/**
 * Same as getPreviewGrhIds, for an entry already in hand. The edit
 * dialog passes its draft here, so the preview follows the inputs.
 */
export const getEntryGrhIds = (
	entry: IndiceEntry,
): ReadonlyArray<GrhId> => {
	if (isGraficosEntry(entry)) {
		// graficos is the only índice whose entry ids are Grh ids
		return [entry.id];
	}
	if (isFxEntry(entry)) {
		return [entry.animacion];
	}
	return DIRECTION_ORDER.map((direction) => {
		return entry[direction];
	});
};

const fileNameByBasenameCache = new WeakMap<
	ReadonlyArray<FileMeta>,
	ReadonlyMap<string, GraphicFileName>
>();

const basenamesCache = new WeakMap<
	ReadonlyArray<FileMeta>,
	ReadonlyArray<string>
>();

// orders "a2" before "a10" and "999" before "1000"
const naturalCollator = new Intl.Collator(undefined, { numeric: true });

const getBasename = (fileName: string): string => {
	const dot = fileName.lastIndexOf('.');
	return dot === -1 ? fileName : fileName.slice(0, dot);
};

/**
 * Resolves the extension-less `grafico` field ("a0", 4006) to its IDB
 * key ("a0.png"). Basenames are unique thanks to the graphics
 * validator's duplicate-extension check.
 */
export const getGraphicFileName = (
	files: ReadonlyArray<FileMeta>,
	grafico: string | number,
): GraphicFileName | undefined => {
	let map = fileNameByBasenameCache.get(files);
	if (!map) {
		map = new Map(
			files.map((file) => {
				// FileMeta names come from IDB, so they are real keys
				return [
					getBasename(file.name).toLowerCase(),
					file.name as GraphicFileName,
				] as const;
			}),
		);
		fileNameByBasenameCache.set(files, map);
	}
	return map.get(String(grafico).toLowerCase());
};

const DIGITS_PATTERN = /^\d+$/;

/**
 * Sorts graphic names with atlases ("a0", "x22") before standalone
 * images ("4006"). Within each group, the numbers inside a name are
 * compared by value, so "a2" comes before "a10" and "999" before
 * "1000", where a plain alphabetical sort would put them the other
 * way around.
 */
const compareBasenames = (first: string, second: string): number => {
	const numericOrder =
		Number(DIGITS_PATTERN.test(first)) -
		Number(DIGITS_PATTERN.test(second));
	return numericOrder || naturalCollator.compare(first, second);
};

/**
 * The names of the uploaded graphics without their extension, which
 * are the values a `grafico` field can take, sorted with
 * compareBasenames.
 */
export const getUploadedGraphicNames = (
	files: ReadonlyArray<FileMeta>,
): ReadonlyArray<string> => {
	const cached = basenamesCache.get(files);
	if (cached) {
		return cached;
	}
	const basenames = files
		.map((file) => {
			return getBasename(file.name);
		})
		.sort(compareBasenames);
	basenamesCache.set(files, basenames);
	return basenames;
};

export type SpriteImages =
	| { status: 'no-grh' }
	| { status: 'missing-graphic'; grafico: string | number }
	| {
			status: 'ready';
			grh: ResolvedGrh;
			frameFileNames: ReadonlyArray<GraphicFileName>;
			uniqueFileNames: ReadonlyArray<GraphicFileName>;
	  };

/**
 * Finds the uploaded image each frame of a Grh is cut from, or the
 * reason the Grh cannot be drawn. Returns one image name per frame in
 * frame order, and a second list without repeats so an image shared
 * by several frames is only loaded once.
 */
export const getSpriteImages = (
	graficos: GraficosIndice,
	files: ReadonlyArray<FileMeta>,
	grhId: GrhId,
): SpriteImages => {
	const grh = resolveGrh(graficos, grhId);
	if (!grh) {
		return { status: 'no-grh' };
	}
	const frameFileNames: Array<GraphicFileName> = [];
	for (const frame of grh.frames) {
		const fileName = getGraphicFileName(files, frame.grafico);
		if (!fileName) {
			return { status: 'missing-graphic', grafico: frame.grafico };
		}
		frameFileNames.push(fileName);
	}
	return {
		status: 'ready',
		grh,
		frameFileNames,
		uniqueFileNames: Array.from(new Set(frameFileNames)),
	};
};

/**
 * Ranks uploaded images by how many static Grhs point at them and
 * returns the top `count`. A couple of atlases hold most Grhs, so
 * decoding them ahead makes most first clicks instant.
 */
export const getMostUsedGraphicFileNames = (
	graficos: GraficosIndice,
	files: ReadonlyArray<FileMeta>,
	count: number,
): ReadonlyArray<GraphicFileName> => {
	const usage = new Map<GraphicFileName, number>();
	for (const entry of graficos) {
		if (isAnimationEntry(entry)) {
			continue;
		}
		const fileName = getGraphicFileName(files, entry.grafico);
		if (!fileName) {
			continue;
		}
		usage.set(fileName, (usage.get(fileName) ?? 0) + 1);
	}
	return Array.from(usage)
		.sort(([, firstCount], [, secondCount]) => {
			return secondCount - firstCount;
		})
		.slice(0, count)
		.map(([fileName]) => {
			return fileName;
		});
};

type GraficosById = ReadonlyMap<GrhId, GraficosEntry>;

/**
 * Checks one frame of a Grh: it must be a static Grh whose texture
 * was uploaded. Returns null when the frame can be drawn.
 */
const getFrameIssue = (
	byId: GraficosById,
	files: ReadonlyArray<FileMeta>,
	grhId: GrhId,
	frameId: GrhId,
): PreviewIssue | null => {
	const frame = byId.get(frameId);
	if (!frame || isAnimationEntry(frame)) {
		return { reason: 'invalid-frame', grhId, frameId };
	}
	if (!getGraphicFileName(files, frame.grafico)) {
		return {
			reason: 'missing-graphic',
			grhId,
			grafico: frame.grafico,
		};
	}
	return null;
};

/**
 * Lists the problems of a single Grh, in the order they are logged:
 * a missing Grh, an invalid velocidad, then each broken frame.
 */
const getGrhIssues = (
	byId: GraficosById,
	files: ReadonlyArray<FileMeta>,
	grhId: GrhId,
): ReadonlyArray<PreviewIssue> => {
	if (grhId === EMPTY_GRH_ID) {
		return [];
	}
	const entry = byId.get(grhId);
	if (!entry) {
		return [{ reason: 'grh-not-found', grhId }];
	}
	const velocidadIssues: ReadonlyArray<PreviewIssue> =
		isAnimationEntry(entry) && entry.velocidad <= 0
			? [
					{
						reason: 'invalid-velocity',
						grhId,
						velocidad: entry.velocidad,
					},
				]
			: [];
	const frameIds = isAnimationEntry(entry) ? entry.frames : [grhId];
	const frameIssues = frameIds.flatMap((frameId) => {
		const issue = getFrameIssue(byId, files, grhId, frameId);
		return issue ? [issue] : [];
	});
	return [...velocidadIssues, ...frameIssues];
};

/**
 * Lists data problems behind a preview (missing Grhs, frames or
 * texture files). Kept pure so the select handler can log them once
 * instead of logging during render.
 */
export const getPreviewIssues = (
	graficos: GraficosIndice,
	files: ReadonlyArray<FileMeta>,
	grhIds: ReadonlyArray<GrhId>,
): ReadonlyArray<PreviewIssue> => {
	const byId = getEntriesById(graficos);
	const issues = new Map<string, PreviewIssue>();
	for (const grhId of grhIds) {
		for (const issue of getGrhIssues(byId, files, grhId)) {
			issues.set(JSON.stringify(issue), issue);
		}
	}
	return Array.from(issues.values());
};

/**
 * Turns a preview issue into a log line. Kept apart from detection so
 * tests check data and only this function owns the wording.
 */
export const formatPreviewIssue = (issue: PreviewIssue): string => {
	switch (issue.reason) {
		case 'grh-not-found':
			return `Grh ${issue.grhId} does not exist in graficos`;
		case 'invalid-velocity':
			return `Grh ${issue.grhId} has an invalid velocidad (${issue.velocidad})`;
		case 'invalid-frame':
			return `frame ${issue.frameId} of Grh ${issue.grhId} is not a valid static Grh`;
		case 'missing-graphic':
			return `graphic ${issue.grafico} used by Grh ${issue.grhId} is not uploaded`;
	}
};
