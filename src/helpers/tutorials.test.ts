import { ROUTES } from '@Constants/routes';
import { describe, expect, it } from 'vitest';
import { getTutorialBySlug } from './tutorials';

describe('getTutorialBySlug', () => {
	it('returns the tutorial whose route matches the slug', () => {
		expect(getTutorialBySlug('indexacion')?.route).toBe(
			ROUTES.TUTORIAL_INDEXACION,
		);
	});

	it('returns null for a tutorial that is listed but not written yet', () => {
		expect(getTutorialBySlug('dateo')).toBeNull();
	});

	it('returns null for a slug that matches no tutorial', () => {
		expect(getTutorialBySlug('indexador')).toBeNull();
	});
});
