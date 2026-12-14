import fs from 'node:fs';
import path from 'node:path';
import {
	DIRECTION_ORDER,
	GRAFICOS_LIST_TITLE,
	MAX_PRELOADED_TEXTURES,
} from '@Constants/indexador';
import { INDICE_LABELS, INDICES_NAMES } from '@Constants/indices';
import {
	getGraphicFileName,
	getMostUsedGraphicFileNames,
	resolveGrh,
} from '@Helpers/grh';
import { parseIndiceFile } from '@Helpers/indices';
import type { ParsedIndice } from '@Helpers/indices';
import type { FileMeta } from '@Types/database';
import type { ArmasIndice, GraficosIndice, GrhId } from '@Types/indices';
import type { BenchTarget, BenchTargetEntry } from '../benchmark.types';

export const GAME_ASSETS_DIR = path.join(
	process.cwd(),
	'public',
	'game_assets',
);

const GRAPHICS_DIR = path.join(GAME_ASSETS_DIR, 'graphics');

const MAX_NEIGHBOUR_DISTANCE = 10;

type Drawable = {
	labels: ReadonlyArray<string>;
	atlases: ReadonlyArray<string>;
};

type IndiceData = {
	graficos: GraficosIndice;
	armas: ArmasIndice;
	files: ReadonlyArray<FileMeta>;
};

type ListSpec = {
	listTitle: string;
	ids: ReadonlyArray<number>;
	resolve: (id: number) => Drawable | null;
};

const readIndice = (fileName: string): ParsedIndice => {
	const result = parseIndiceFile(
		fileName,
		fs.readFileSync(
			path.join(GAME_ASSETS_DIR, 'indices', fileName),
			'utf8',
		),
	);
	if (!result.success) {
		throw new Error(
			`public/game_assets/indices/${fileName}: ${result.reason} ${result.detail}`,
		);
	}
	return result.parsed;
};

const readIndiceData = (): IndiceData => {
	const graficos = readIndice('graficos.json');
	const armas = readIndice('armas.json');
	if (
		graficos.name !== INDICES_NAMES.GRAFICOS ||
		armas.name !== INDICES_NAMES.ARMAS
	) {
		throw new Error(
			'graficos.json or armas.json parsed as another índice',
		);
	}
	const files = fs.readdirSync(GRAPHICS_DIR).map((name) => {
		return {
			name,
			size: fs.statSync(path.join(GRAPHICS_DIR, name)).size,
			type: 'image/png',
		};
	});
	return { graficos: graficos.entries, armas: armas.entries, files };
};

const resolveGrhIds = (
	data: IndiceData,
	grhIds: ReadonlyArray<GrhId>,
): Drawable | null => {
	const grhs = grhIds.map((grhId) => {
		return resolveGrh(data.graficos, grhId);
	});
	const atlases = grhs.flatMap((grh) => {
		return (grh?.frames ?? []).map((frame) => {
			return getGraphicFileName(data.files, frame.grafico);
		});
	});
	if (grhs.includes(null) || atlases.includes(undefined)) {
		return null;
	}
	return {
		labels: grhIds.map((grhId) => {
			return `Grh ${grhId}`;
		}),
		atlases: [...new Set(atlases)].filter((atlas) => {
			return atlas !== undefined;
		}),
	};
};

const makeGraficosSpec = (data: IndiceData): ListSpec => {
	return {
		listTitle: GRAFICOS_LIST_TITLE,
		ids: data.graficos.map((entry) => {
			return entry.id;
		}),
		resolve: (id) => {
			const entry = data.graficos.find((candidate) => {
				return candidate.id === id;
			});
			return entry ? resolveGrhIds(data, [entry.id]) : null;
		},
	};
};

const makeArmasSpec = (data: IndiceData): ListSpec => {
	return {
		listTitle: INDICE_LABELS[INDICES_NAMES.ARMAS],
		ids: data.armas.map((entry) => {
			return entry.id;
		}),
		resolve: (id) => {
			const entry = data.armas.find((candidate) => {
				return candidate.id === id;
			});
			if (!entry) {
				return null;
			}
			return resolveGrhIds(
				data,
				DIRECTION_ORDER.map((direction) => {
					return entry[direction];
				}),
			);
		},
	};
};

const makeEntry = (
	spec: ListSpec,
	rowIndex: number,
	drawable: Drawable,
): BenchTargetEntry => {
	const id = spec.ids[rowIndex] ?? -1;
	return {
		id,
		rowIndex,
		rowName: new RegExp(`^${id}( - .+)?$`),
		labels: drawable.labels,
	};
};

const isPreloadedOnly = (
	drawable: Drawable | null,
	preloaded: ReadonlyArray<string>,
): drawable is Drawable => {
	return (
		drawable?.atlases.every((atlas) => {
			return preloaded.includes(atlas);
		}) ?? false
	);
};

const findNeighbour = (
	spec: ListSpec,
	rowIndex: number,
	preloaded: ReadonlyArray<string>,
): BenchTargetEntry => {
	const offsets = Array.from(
		{ length: MAX_NEIGHBOUR_DISTANCE * 2 },
		(_, index) => {
			const distance = Math.floor(index / 2) + 1;
			return index % 2 === 0 ? distance : -distance;
		},
	);
	for (const offset of offsets) {
		const id = spec.ids[rowIndex + offset];
		const drawable = id === undefined ? null : spec.resolve(id);
		if (isPreloadedOnly(drawable, preloaded)) {
			return makeEntry(spec, rowIndex + offset, drawable);
		}
	}
	throw new Error(
		`No drawable neighbour on a preloaded atlas near row ${rowIndex} of ${spec.listTitle}`,
	);
};

const makeTarget = (
	name: string,
	spec: ListSpec,
	id: number,
	preloaded: ReadonlyArray<string>,
): BenchTarget => {
	const rowIndex = spec.ids.indexOf(id);
	const drawable = spec.resolve(id);
	if (rowIndex === -1 || !drawable) {
		throw new Error(`${name} is missing or cannot be drawn`);
	}
	return {
		...makeEntry(spec, rowIndex, drawable),
		name,
		listTitle: spec.listTitle,
		atlases: drawable.atlases,
		neighbour: findNeighbour(spec, rowIndex, preloaded),
	};
};

export type ResolvedTargets = {
	targets: ReadonlyArray<BenchTarget>;
	preloadedAtlases: ReadonlyArray<string>;
	graphicsFileCount: number;
};

export const resolveTargets = (): ResolvedTargets => {
	const data = readIndiceData();
	const preloadedAtlases = getMostUsedGraphicFileNames(
		data.graficos,
		data.files,
		MAX_PRELOADED_TEXTURES,
	);
	const graficos = makeGraficosSpec(data);
	const armas = makeArmasSpec(data);
	return {
		targets: [
			makeTarget('Grh 14', graficos, 14, preloadedAtlases),
			makeTarget('Grh 1204', graficos, 1204, preloadedAtlases),
			makeTarget('Arma 10', armas, 10, preloadedAtlases),
		],
		preloadedAtlases,
		graphicsFileCount: data.files.length,
	};
};
