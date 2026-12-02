import type { ValueOf } from '@Types/utility-types';

export const INDICES_ACCEPTED_EXTENSIONS = '.json';

export const INDICES_NAMES = {
	ARMAS: 'armas',
	CABEZAS: 'cabezas',
	CASCOS: 'cascos',
	CUERPOS: 'cuerpos',
	ESCUDOS: 'escudos',
	FXS: 'fxs',
	GRAFICOS: 'graficos',
} as const;

export type IndiceName = ValueOf<typeof INDICES_NAMES>;

export const INDICES_TITLES = {
	ARMAS: 'Armas',
	CABEZAS: 'Cabezas',
	CASCOS: 'Cascos',
	CUERPOS: 'Cuerpos',
	ESCUDOS: 'Escudos',
	FXS: 'FXs',
	GRAFICOS: 'GRHs',
} as const satisfies Record<keyof typeof INDICES_NAMES, string>;

export type IndiceTitle = ValueOf<typeof INDICES_TITLES>;

/**
 * Display name for each índice, shared so the same name reads the same
 * everywhere. Used by the Overview assets summary and the Indexador
 * list headers.
 */
export const INDICE_LABELS = {
	[INDICES_NAMES.ARMAS]: INDICES_TITLES.ARMAS,
	[INDICES_NAMES.CABEZAS]: INDICES_TITLES.CABEZAS,
	[INDICES_NAMES.CASCOS]: INDICES_TITLES.CASCOS,
	[INDICES_NAMES.CUERPOS]: INDICES_TITLES.CUERPOS,
	[INDICES_NAMES.ESCUDOS]: INDICES_TITLES.ESCUDOS,
	[INDICES_NAMES.FXS]: INDICES_TITLES.FXS,
	[INDICES_NAMES.GRAFICOS]: INDICES_TITLES.GRAFICOS,
} as const satisfies Record<IndiceName, IndiceTitle>;

const EXPECTED_INDICES = new Set<IndiceName>(Object.values(INDICES_NAMES));

/**
 * Returns whether the given file name (case-insensitive, with or without
 * extension) corresponds to one of the seven recognized índices.
 */
export const isValidIndiceName = (rawName: string): boolean => {
	const dot = rawName.lastIndexOf('.');
	const base = (
		dot === -1 ? rawName : rawName.slice(0, dot)
	).toLowerCase();
	return EXPECTED_INDICES.has(base as IndiceName);
};
