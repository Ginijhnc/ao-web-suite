import { ROUTES } from '@Constants/routes';
import { TUTORIALS } from '@Constants/tutorials';
import type { AvailableTutorial, Tutorial } from '@Types/tutorials';

/**
 * Lets callers safely open, load or describe a tutorial: TypeScript
 * cannot tell on its own that a tutorial with a route also has content
 * and a description, so without this guard every caller would need its
 * own null checks for fields that are always present together.
 */
export const isAvailableTutorial = (
	tutorial: Tutorial,
): tutorial is AvailableTutorial => {
	return tutorial.route !== null;
};

/**
 * Finds the tutorial served at `/tutorial/:slug`. Returns null for
 * unknown slugs and for tutorials that are not written yet, so the
 * caller can send the user back to the tutorial list.
 */
export const getTutorialBySlug = (
	slug: string,
): AvailableTutorial | null => {
	const route = `${ROUTES.TUTORIAL}/${slug}`;
	const tutorial = TUTORIALS.find((entry) => {
		return entry.route === route;
	});

	if (!tutorial || !isAvailableTutorial(tutorial)) {
		return null;
	}

	return tutorial;
};
