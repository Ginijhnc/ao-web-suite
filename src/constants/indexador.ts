import {
	INDICE_LABELS,
	INDICES_NAMES,
	type IndiceName,
} from '@Constants/indices';
import type { IndiceEntryField } from '@Helpers/indices';
import type { Direction } from '@Types/indices';

export const SIDE_INDICES_ORDER = [
	INDICES_NAMES.CUERPOS,
	INDICES_NAMES.CASCOS,
	INDICES_NAMES.ESCUDOS,
	INDICES_NAMES.FXS,
	INDICES_NAMES.CABEZAS,
	INDICES_NAMES.ARMAS,
] as const satisfies ReadonlyArray<IndiceName>;

export const GRAFICOS_LIST_TITLE = 'Gráficos';

export const getIndiceListTitle = (name: IndiceName): string => {
	return name === INDICES_NAMES.GRAFICOS
		? GRAFICOS_LIST_TITLE
		: INDICE_LABELS[name];
};

export const SEARCH_NOT_FOUND_MESSAGE = 'ID no encontrado';

export const SEARCH_DEBOUNCE_MS = 400;

export const ANIMATION_TAG = '(ANIMACIÓN)';

// px on purpose: the virtualizer needs a fixed pixel height for its math
export const INDICE_ROW_HEIGHT_PX = 23;

// the graficos list on desktop is the tallest viewport and shows this many rows
export const GRAFICOS_LIST_ROWS_LG = 22;

export const INDICE_LIST_OVERSCAN = 8;

export const DIRECTIONAL_INDICES = [
	INDICES_NAMES.ARMAS,
	INDICES_NAMES.CABEZAS,
	INDICES_NAMES.CASCOS,
	INDICES_NAMES.CUERPOS,
	INDICES_NAMES.ESCUDOS,
] as const satisfies ReadonlyArray<IndiceName>;

export type DirectionalIndiceName = (typeof DIRECTIONAL_INDICES)[number];

// reading order of the 2x2 preview grid: right, up on top, down, left below
export const DIRECTION_ORDER = [
	'right',
	'up',
	'down',
	'left',
] as const satisfies ReadonlyArray<Direction>;

export const TEXTURE_CACHE_MAX_BYTES = 256 * 1024 * 1024;

export const MAX_PRELOADED_TEXTURES = 2;

export const EMPTY_GRH_ID = 0;

export const EMPTY_ENTRY_TAG = '(VACÍO)';

/** Rows of inputs in the edit dialog. Fields in one row sit side by side. */
export type FieldRows = ReadonlyArray<ReadonlyArray<IndiceEntryField>>;

// one row per direction, in the reading order of the preview grid
const DIRECTIONAL_FIELD_ROWS: FieldRows = [
	['id'],
	...DIRECTION_ORDER.map((direction) => {
		return [direction];
	}),
];

const CUERPOS_FIELD_ROWS: FieldRows = [
	...DIRECTIONAL_FIELD_ROWS,
	['offHeadX', 'offHeadY'],
];

const FXS_FIELD_ROWS = [
	['id'],
	['animacion'],
	['offX', 'offY'],
] as const satisfies FieldRows;

const GRAFICOS_STATIC_FIELD_ROWS = [
	['id'],
	['grafico'],
	['offX', 'width'],
	['offY', 'height'],
	['css'],
] as const satisfies FieldRows;

// animations are a graficos variant, so they are not keyed by índice
export const GRAFICOS_ANIMATION_FIELD_ROWS = [
	['id'],
	['frames'],
	['velocidad'],
] as const satisfies FieldRows;

/** The rows of inputs the edit dialog shows for each índice. */
export const INDICE_FIELD_ROWS = {
	[INDICES_NAMES.ARMAS]: DIRECTIONAL_FIELD_ROWS,
	[INDICES_NAMES.CABEZAS]: DIRECTIONAL_FIELD_ROWS,
	[INDICES_NAMES.CASCOS]: DIRECTIONAL_FIELD_ROWS,
	[INDICES_NAMES.ESCUDOS]: DIRECTIONAL_FIELD_ROWS,
	[INDICES_NAMES.CUERPOS]: CUERPOS_FIELD_ROWS,
	[INDICES_NAMES.FXS]: FXS_FIELD_ROWS,
	[INDICES_NAMES.GRAFICOS]: GRAFICOS_STATIC_FIELD_ROWS,
} as const satisfies Record<IndiceName, FieldRows>;

export const INDICE_FIELD_LABELS = {
	id: 'ID del índice',
	up: 'Arriba',
	down: 'Abajo',
	left: 'Izquierda',
	right: 'Derecha',
	offHeadX: 'OffHeadX',
	offHeadY: 'OffHeadY',
	animacion: 'Animación',
	offX: 'OffX',
	offY: 'OffY',
	grafico: 'Gráfico',
	width: 'Ancho',
	height: 'Alto',
	css: 'CSS',
	frames: 'Frames',
	velocidad: 'Velocidad',
} as const satisfies Record<IndiceEntryField, string>;
