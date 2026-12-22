import {
	INDICE_LABELS,
	INDICES_NAMES,
	type IndiceName,
} from '@Constants/indices';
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
