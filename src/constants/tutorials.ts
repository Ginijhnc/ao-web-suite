import dateadorImg from '@Assets/images/pages/dateador.png';
import indexadorImg from '@Assets/images/pages/indexador.png';
import mapeadorImg from '@Assets/images/pages/mapeador.png';
import { ROUTES, ROUTES_TITLES } from '@Constants/routes';
import type { RouteValue } from '@Constants/routes';

type Tutorial = {
	title: string;
	subtitle: string;
	route: RouteValue | null;
	image: string;
};

export const TUTORIALS: ReadonlyArray<Tutorial> = [
	{
		title: ROUTES_TITLES.TUTORIAL_INDEXACION,
		subtitle: 'Gráficos, FXs, cuerpos, cabezas, armas y más',
		route: ROUTES.TUTORIAL_INDEXACION,
		image: indexadorImg,
	},
	{
		title: ROUTES_TITLES.TUTORIAL_DATEO,
		subtitle: 'Objetos, NPCs, hechizos, drops, pociones y más',
		route: null,
		image: dateadorImg,
	},
	{
		title: ROUTES_TITLES.TUTORIAL_MAPEO,
		subtitle: 'Capas, triggers, traslados, bloqueos y más',
		route: null,
		image: mapeadorImg,
	},
];
