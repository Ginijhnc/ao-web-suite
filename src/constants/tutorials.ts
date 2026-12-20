import dateoImg from '@Assets/images/pages/dateo.webp';
import indexacionImg from '@Assets/images/pages/indexacion.webp';
import mapeoImg from '@Assets/images/pages/mapeo.webp';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import type { Tutorial } from '@Types/tutorials';

export const TUTORIALS: ReadonlyArray<Tutorial> = [
	{
		title: ROUTES_TITLES.TUTORIAL_INDEXACION,
		subtitle: 'Gráficos, FXs, cuerpos, cabezas, armas y más',
		description:
			'Manual de indexación de gráficos, cuerpos, cabezas, cascos, armas, escudos y FXs para Argentum Online Web.',
		route: ROUTES.TUTORIAL_INDEXACION,
		image: indexacionImg,
		loadContent: async () => {
			return import('@Assets/tutorials/indexacion/indexacion.md');
		},
	},
	{
		title: ROUTES_TITLES.TUTORIAL_DATEO,
		subtitle: 'Objetos, NPCs, hechizos, drops, pociones y más',
		description:
			'Manual de dateo de objetos, NPCs, drops, comerciantes y hechizos en los dats del servidor de Argentum Online Web.',
		route: ROUTES.TUTORIAL_DATEO,
		image: dateoImg,
		loadContent: async () => {
			return import('@Assets/tutorials/dateo/dateo.md');
		},
	},
	{
		title: ROUTES_TITLES.TUTORIAL_MAPEO,
		subtitle: 'Capas, triggers, traslados, bloqueos y más',
		description:
			'Manual de mapeo de capas, bloqueos, traslados, triggers, NPCs y objetos, y conversión de mapas a JSON para Argentum Online Web.',
		route: ROUTES.TUTORIAL_MAPEO,
		image: mapeoImg,
		loadContent: async () => {
			return import('@Assets/tutorials/mapeo/mapeo.md');
		},
	},
];
