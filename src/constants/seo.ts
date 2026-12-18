import { APP_NAME, ROUTES, ROUTES_TITLES } from '@Constants/routes';
import type { AvailableTutorial } from '@Types/tutorials';
import { env } from '../env';

export type PageMetaEntry = {
	title: string;
	description: string;
	canonical: string;
	ogImage: string;
};

const defaultOgImage = `${env.SITE_URL}/og_default.png`;

export const PAGES_META = {
	RECURSOS: {
		title: `${ROUTES_TITLES.RECURSOS} · ${APP_NAME}`,
		description:
			'Administrador y editor de recursos para Argentum Online Web.',
		canonical: `${env.SITE_URL}${ROUTES.RECURSOS}`,
		ogImage: defaultOgImage,
	},
	OVERVIEW: {
		title: `${ROUTES_TITLES.OVERVIEW} · ${APP_NAME}`,
		description: 'Panel de control y resumen general de AOWeb Suite.',
		canonical: `${env.SITE_URL}${ROUTES.OVERVIEW}`,
		ogImage: defaultOgImage,
	},
	LOGS: {
		title: `${ROUTES_TITLES.LOGS} · ${APP_NAME}`,
		description: 'Visualización de logs de AOWeb Suite.',
		canonical: `${env.SITE_URL}${ROUTES.LOGS}`,
		ogImage: defaultOgImage,
	},
	TUTORIAL: {
		title: `${ROUTES_TITLES.TUTORIAL} · ${APP_NAME}`,
		description: 'Guía de uso de AOWeb Suite.',
		canonical: `${env.SITE_URL}${ROUTES.TUTORIAL}`,
		ogImage: defaultOgImage,
	},
	INDEXADOR: {
		title: `${ROUTES_TITLES.INDEXADOR} · ${APP_NAME}`,
		description: 'Indexador para Argentum Online Web.',
		canonical: `${env.SITE_URL}${ROUTES.INDEXADOR}`,
		ogImage: defaultOgImage,
	},
	DATEADOR: {
		title: `${ROUTES_TITLES.DATEADOR} · ${APP_NAME}`,
		description: 'Dateador para Argentum Online Web.',
		canonical: `${env.SITE_URL}${ROUTES.DATEADOR}`,
		ogImage: defaultOgImage,
	},
	CONFIGURACION: {
		title: `${ROUTES_TITLES.CONFIGURACION} · ${APP_NAME}`,
		description: 'Configuración de AOWeb Suite.',
		canonical: `${env.SITE_URL}${ROUTES.CONFIGURACION}`,
		ogImage: defaultOgImage,
	},
} as const satisfies Record<string, PageMetaEntry>;

export const getTutorialMeta = (
	tutorial: AvailableTutorial,
): PageMetaEntry => {
	return {
		title: `${tutorial.title} · ${ROUTES_TITLES.TUTORIAL} · ${APP_NAME}`,
		description: tutorial.description,
		canonical: `${env.SITE_URL}${tutorial.route}`,
		ogImage: defaultOgImage,
	};
};
