import type { RouteValue } from '@Constants/routes';
import type { MDXContent } from 'mdx/types';

type TutorialBase = {
	title: string;
	subtitle: string;
	image: string;
};

export type AvailableTutorial = TutorialBase & {
	route: RouteValue;
	description: string;
	loadContent: () => Promise<{ default: MDXContent }>;
};

export type UpcomingTutorial = TutorialBase & {
	route: null;
};

export type Tutorial = AvailableTutorial | UpcomingTutorial;

export type TutorialArticleData = {
	tutorial: AvailableTutorial;
	content: MDXContent;
};
