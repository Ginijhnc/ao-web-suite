import type { ValueOf } from '../types/utility-types';

export const APP_NAME = 'AOWeb Suite';

export const ROUTES = {
	RECURSOS: '/recursos',
	OVERVIEW: '/panel',
	INDEXADOR: '/indexador',
	DATEADOR: '/dateador',
	MAPEADOR: '/mapeador',
	TUTORIAL: '/tutorial',
	TUTORIAL_INDEXACION: '/tutorial/indexacion',
	TUTORIAL_DATEO: '/tutorial/dateo',
	TUTORIAL_MAPEO: '/tutorial/mapeo',
	LOGS: '/logs',
	CONFIGURACION: '/configuracion',
} as const;

export const ROUTES_TITLES: Record<RouteKey, string> = {
	RECURSOS: 'Recursos',
	OVERVIEW: 'Panel',
	INDEXADOR: 'Indexador',
	DATEADOR: 'Dateador',
	MAPEADOR: 'Mapeador',
	TUTORIAL: 'Tutorial',
	TUTORIAL_INDEXACION: 'Indexación',
	TUTORIAL_DATEO: 'Dateo',
	TUTORIAL_MAPEO: 'Mapeo',
	LOGS: 'Logs',
	CONFIGURACION: 'Configuración',
};

type RouteKey = keyof typeof ROUTES;

export type RouteValue = ValueOf<typeof ROUTES>;

export type RouteTitleValue = ValueOf<typeof ROUTES_TITLES>;
