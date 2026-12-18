import { TutorialArticle } from '@Components/pages/tutorial/TutorialArticle';
import { AppHeader } from '@Components/shared/AppHeader';
import { Container } from '@Components/shared/Container';
import { PageMetadata } from '@Components/shared/PageMeta';
import { ROUTES } from '@Constants/routes';
import { getTutorialMeta } from '@Constants/seo';
import { getTutorialBySlug } from '@Helpers/tutorials';
import type { TutorialArticleData } from '@Types/tutorials';
import { redirect, useLoaderData } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';

export const tutorialArticleLoader = async ({
	params,
}: LoaderFunctionArgs): Promise<TutorialArticleData | Response> => {
	const slug = params['slug'];
	const tutorial = slug ? getTutorialBySlug(slug) : null;
	if (!tutorial) {
		return redirect(ROUTES.TUTORIAL);
	}

	const { default: content } = await tutorial.loadContent();
	return { tutorial, content };
};

export const TutorialArticlePage = (): React.ReactElement => {
	const { tutorial, content } = useLoaderData<TutorialArticleData>();

	return (
		<Container maxWidth="lg">
			<PageMetadata {...getTutorialMeta(tutorial)} />
			<AppHeader />
			<TutorialArticle content={content} />
		</Container>
	);
};
