import { test } from '@playwright/test';
import {
	opensIndexacionFromTutorialList,
	redirectsUnknownSlugToTutorialList,
} from './flows/tutorialArticle';

test('tutorial article: opens Indexación from the tutorial list and loads its images', async ({
	page,
}) => {
	await opensIndexacionFromTutorialList(page);
});

test('tutorial article: redirects an unknown slug to the tutorial list', async ({
	page,
}) => {
	await redirectsUnknownSlugToTutorialList(page);
});
