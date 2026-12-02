import {
	INDICE_LABELS,
	INDICES_NAMES,
	type IndiceName,
} from '@Constants/indices';

export const SIDE_INDICES_ORDER = [
	INDICES_NAMES.CUERPOS,
	INDICES_NAMES.CASCOS,
	INDICES_NAMES.ESCUDOS,
	INDICES_NAMES.FXS,
	INDICES_NAMES.CABEZAS,
	INDICES_NAMES.ARMAS,
] as const satisfies ReadonlyArray<IndiceName>;

export const GRAFICOS_LIST_TITLE = `Gráficos (${INDICE_LABELS[INDICES_NAMES.GRAFICOS]})`;

export const ANIMATION_TAG = '(ANIMACIÓN)';

// px on purpose: the virtualizer needs a fixed pixel height for its math
export const INDICE_ROW_HEIGHT_PX = 23;

// upper bound for the tallest list viewport, actual heights live in CSS
export const MAX_VISIBLE_ROWS = 24;

export const INDICE_LIST_OVERSCAN = 8;
