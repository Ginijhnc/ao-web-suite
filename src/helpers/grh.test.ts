import type { ParsedIndice } from '@Helpers/indices';
import type { FileMeta } from '@Types/database';
import type {
	GraficosIndice,
	GraficosStaticEntry,
	GrhId,
} from '@Types/indices';
import { describe, it, expect } from 'vitest';
import {
	formatPreviewIssue,
	getEntriesById,
	getDrawableFrame,
	getFrameIndex,
	getUploadedGraphicNames,
	getGraphicFileName,
	getMostUsedGraphicFileNames,
	getPreviewGrhIds,
	getPreviewIssues,
	getSpriteImages,
	isEmptyEntry,
	resolveGrh,
} from './grh';

const asGrhId = (id: number): GrhId => {
	return id as GrhId;
};

const graficos: GraficosIndice = [
	{
		id: asGrhId(15),
		grafico: 'a0',
		offX: 0,
		offY: 0,
		width: 32,
		height: 32,
	},
	{
		id: asGrhId(16),
		grafico: 'a0',
		offX: 32,
		offY: 0,
		width: 32,
		height: 32,
	},
	{
		id: asGrhId(17),
		grafico: 4006,
		offX: 0,
		offY: 0,
		width: 51,
		height: 81,
	},
	{
		id: asGrhId(30),
		frames: [15, 16, 17, 16].map(asGrhId),
		velocidad: 222.2222,
	},
	{ id: asGrhId(31), frames: [15, 99].map(asGrhId), velocidad: 0 },
];

const files: ReadonlyArray<FileMeta> = [
	{ name: 'a0.png', size: 1, type: 'image/png' },
	{ name: 'x22.PNG', size: 1, type: 'image/png' },
];

const cabezas: ParsedIndice = {
	name: 'cabezas',
	entries: [
		{
			id: 1,
			up: asGrhId(3003),
			right: asGrhId(3001),
			down: asGrhId(3000),
			left: asGrhId(3002),
		},
	],
};

describe('getEntriesById', () => {
	it('looks entries up by their id, not by their array position', () => {
		expect(getEntriesById(graficos).get(asGrhId(30))).toEqual(
			graficos[3],
		);
	});

	it('returns undefined for an id that is not in the índice', () => {
		expect(getEntriesById(graficos).get(asGrhId(999))).toBeUndefined();
	});

	it('builds a fresh lookup when the entries array is replaced', () => {
		const reuploaded: GraficosIndice = [
			{
				id: asGrhId(30),
				grafico: 'a1',
				offX: 0,
				offY: 0,
				width: 32,
				height: 32,
			},
		];
		expect(getEntriesById(reuploaded).get(asGrhId(30))).toEqual(
			reuploaded[0],
		);
	});
});

describe('resolveGrh', () => {
	it('returns a single frame and no duration for a static Grh', () => {
		expect(resolveGrh(graficos, asGrhId(15))).toEqual({
			id: 15,
			frames: [graficos[0]],
			frameDurationMs: null,
		});
	});

	it('returns the frames in order and velocidad split per frame for an animation', () => {
		const grh = resolveGrh(graficos, asGrhId(30));
		expect(
			grh?.frames.map((frame) => {
				return frame.id;
			}),
		).toEqual([15, 16, 17, 16]);
		expect(grh?.frameDurationMs).toBeCloseTo(55.5555, 3);
	});

	it('skips animation frames that do not exist', () => {
		const grh = resolveGrh(graficos, asGrhId(31));
		expect(
			grh?.frames.map((frame) => {
				return frame.id;
			}),
		).toEqual([15]);
	});

	it('returns null for Grh 0', () => {
		expect(resolveGrh(graficos, asGrhId(0))).toBeNull();
	});

	it('returns null for an id missing from graficos', () => {
		expect(resolveGrh(graficos, asGrhId(999))).toBeNull();
	});
});

describe('getDrawableFrame', () => {
	const a1Image = { width: 3916, height: 2633 };
	const grh1 = {
		id: 1,
		grafico: 'a1',
		offX: 1273,
		offY: 1664,
		width: 32,
		height: 32,
	} as GraficosStaticEntry;

	it('keeps a crop that fits inside its image', () => {
		expect(getDrawableFrame(grh1, a1Image)).toEqual(grh1);
	});

	it('trims a crop that goes past the right edge of its image', () => {
		const frame = { ...grh1, offX: 1530, width: 32424 };
		expect(getDrawableFrame(frame, a1Image).width).toBe(2386);
	});

	it('trims a crop that goes past the bottom edge of its image', () => {
		const frame = { ...grh1, height: 2000 };
		expect(getDrawableFrame(frame, a1Image).height).toBe(969);
	});

	it('draws nothing when the offset starts outside its image', () => {
		const frame = { ...grh1, offX: 4000, offY: 3000 };
		expect(getDrawableFrame(frame, a1Image)).toMatchObject({
			width: 0,
			height: 0,
		});
	});

	it('keeps the frame as is while its image is not loaded', () => {
		const frame = { ...grh1, width: 32424 };
		expect(getDrawableFrame(frame, undefined)).toEqual(frame);
	});
});

describe('getFrameIndex', () => {
	const animation = resolveGrh(graficos, asGrhId(30));
	const still = resolveGrh(graficos, asGrhId(15));

	it('starts on the first frame', () => {
		expect(animation && getFrameIndex(0, animation)).toBe(0);
	});

	it('stays on the first frame when elapsed time is negative', () => {
		expect(animation && getFrameIndex(-3, animation)).toBe(0);
	});

	it('advances one frame per frame duration', () => {
		expect(animation && getFrameIndex(60, animation)).toBe(1);
	});

	it('wraps back to the first frame after a full loop', () => {
		expect(animation && getFrameIndex(222.3, animation)).toBe(0);
	});

	it('always returns 0 for a static Grh', () => {
		expect(still && getFrameIndex(10_000, still)).toBe(0);
	});
});

describe('isEmptyEntry', () => {
	it('is true when every direction is Grh 0', () => {
		expect(
			isEmptyEntry({
				id: 2,
				up: asGrhId(0),
				right: asGrhId(0),
				down: asGrhId(0),
				left: asGrhId(0),
			}),
		).toBe(true);
	});

	it('is false when only one direction has a Grh', () => {
		expect(
			isEmptyEntry({
				id: 3,
				up: asGrhId(0),
				right: asGrhId(0),
				down: asGrhId(3000),
				left: asGrhId(0),
			}),
		).toBe(false);
	});

	it('is true for an fx whose animacion is Grh 0', () => {
		expect(
			isEmptyEntry({
				id: 1,
				animacion: asGrhId(0),
				offX: 0,
				offY: 0,
			}),
		).toBe(true);
	});

	it('is false for a graficos entry', () => {
		expect(
			isEmptyEntry({
				id: asGrhId(15),
				grafico: 'a0',
				offX: 0,
				offY: 0,
				width: 32,
				height: 32,
			}),
		).toBe(false);
	});
});

describe('getPreviewGrhIds', () => {
	it('returns the id itself for graficos', () => {
		const indice: ParsedIndice = {
			name: 'graficos',
			entries: graficos,
		};
		expect(getPreviewGrhIds(indice, 30)).toEqual([30]);
	});

	it('returns the animacion Grh for fxs', () => {
		const indice: ParsedIndice = {
			name: 'fxs',
			entries: [
				{ id: 1, animacion: asGrhId(115), offX: 0, offY: 32 },
			],
		};
		expect(getPreviewGrhIds(indice, 1)).toEqual([115]);
	});

	it('returns right, up, down and left for a directional índice', () => {
		expect(getPreviewGrhIds(cabezas, 1)).toEqual([
			3001, 3003, 3000, 3002,
		]);
	});

	it('returns no ids for an entry that does not exist', () => {
		expect(getPreviewGrhIds(cabezas, 99)).toEqual([]);
	});
});

describe('getGraphicFileName', () => {
	it('finds the stored file for an extension-less name', () => {
		expect(getGraphicFileName(files, 'a0')).toBe('a0.png');
	});

	it('ignores case on both sides', () => {
		expect(getGraphicFileName(files, 'A0')).toBe('a0.png');
		expect(getGraphicFileName(files, 'x22')).toBe('x22.PNG');
	});

	it('accepts a numeric grafico', () => {
		const numericFiles: ReadonlyArray<FileMeta> = [
			{ name: '4006.png', size: 1, type: 'image/png' },
		];
		expect(getGraphicFileName(numericFiles, 4006)).toBe('4006.png');
	});

	it('returns undefined when the graphic was not uploaded', () => {
		expect(getGraphicFileName(files, 'a1')).toBeUndefined();
	});
});

describe('getUploadedGraphicNames', () => {
	it('puts atlases first and sorts a2 before a10 and 999 before 1000', () => {
		const uploaded: ReadonlyArray<FileMeta> = [
			{ name: 'a10.png', size: 1, type: 'image/png' },
			{ name: '1000.png', size: 1, type: 'image/png' },
			{ name: 'a2.png', size: 1, type: 'image/png' },
			{ name: '999.png', size: 1, type: 'image/png' },
		];
		expect(getUploadedGraphicNames(uploaded)).toEqual([
			'a2',
			'a10',
			'999',
			'1000',
		]);
	});
});

describe('getSpriteImages', () => {
	it('reports the graphic a frame needs when it was not uploaded', () => {
		expect(getSpriteImages(graficos, files, asGrhId(30))).toEqual({
			status: 'missing-graphic',
			grafico: 4006,
		});
	});

	it('keeps one file name per frame and loads each texture once', () => {
		const allFiles: ReadonlyArray<FileMeta> = [
			...files,
			{ name: '4006.png', size: 1, type: 'image/png' },
		];
		const sprite = getSpriteImages(graficos, allFiles, asGrhId(30));
		if (sprite.status !== 'ready') {
			throw new Error(
				`Expected a ready sprite, got ${sprite.status}`,
			);
		}
		expect(sprite.frameFileNames).toEqual([
			'a0.png',
			'a0.png',
			'4006.png',
			'a0.png',
		]);
		expect(sprite.uniqueFileNames).toEqual(['a0.png', '4006.png']);
	});
});

describe('getMostUsedGraphicFileNames', () => {
	const staticGrh = (id: number, grafico: string | number) => {
		return {
			id: asGrhId(id),
			grafico,
			offX: 0,
			offY: 0,
			width: 32,
			height: 32,
		};
	};

	// 4006 is the most used but was never uploaded
	const usage: GraficosIndice = [
		staticGrh(1, 4006),
		staticGrh(2, 4006),
		staticGrh(3, 4006),
		staticGrh(4, 4006),
		staticGrh(5, 'a1'),
		staticGrh(6, 'a1'),
		staticGrh(7, 'a1'),
		staticGrh(8, 'a0'),
		staticGrh(9, 'a0'),
		staticGrh(10, 'x37'),
		{ id: asGrhId(11), frames: [5, 6].map(asGrhId), velocidad: 111.1 },
	];

	const uploaded: ReadonlyArray<FileMeta> = [
		{ name: 'a0.png', size: 1, type: 'image/png' },
		{ name: 'a1.png', size: 1, type: 'image/png' },
		{ name: 'x37.png', size: 1, type: 'image/png' },
	];

	it('returns the uploaded images used by the most Grhs, most used first', () => {
		expect(getMostUsedGraphicFileNames(usage, uploaded, 2)).toEqual([
			'a1.png',
			'a0.png',
		]);
	});

	it('returns fewer names when fewer images are uploaded', () => {
		expect(getMostUsedGraphicFileNames(usage, uploaded, 5)).toEqual([
			'a1.png',
			'a0.png',
			'x37.png',
		]);
	});
});

describe('getPreviewIssues', () => {
	it('reports nothing for a Grh whose textures are all uploaded', () => {
		expect(getPreviewIssues(graficos, files, [asGrhId(15)])).toEqual(
			[],
		);
	});

	it('skips Grh 0', () => {
		expect(getPreviewIssues(graficos, files, [asGrhId(0)])).toEqual(
			[],
		);
	});

	it('reports a Grh missing from graficos', () => {
		expect(getPreviewIssues(graficos, files, [asGrhId(999)])).toEqual([
			{ reason: 'grh-not-found', grhId: 999 },
		]);
	});

	it('reports a texture that was not uploaded', () => {
		expect(getPreviewIssues(graficos, files, [asGrhId(17)])).toEqual([
			{ reason: 'missing-graphic', grhId: 17, grafico: 4006 },
		]);
	});

	it('reports an invalid velocidad and a missing frame', () => {
		expect(getPreviewIssues(graficos, files, [asGrhId(31)])).toEqual([
			{ reason: 'invalid-velocity', grhId: 31, velocidad: 0 },
			{ reason: 'invalid-frame', grhId: 31, frameId: 99 },
		]);
	});

	it('reports each problem once even when Grhs repeat', () => {
		expect(
			getPreviewIssues(graficos, files, [asGrhId(30), asGrhId(30)]),
		).toEqual([
			{ reason: 'missing-graphic', grhId: 30, grafico: 4006 },
		]);
	});
});

describe('formatPreviewIssue', () => {
	it('names the Grh and the missing graphic', () => {
		expect(
			formatPreviewIssue({
				reason: 'missing-graphic',
				grhId: asGrhId(17),
				grafico: 4006,
			}),
		).toBe('graphic 4006 used by Grh 17 is not uploaded');
	});
});
