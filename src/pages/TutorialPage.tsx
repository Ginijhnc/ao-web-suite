import { TutorialPageLayout } from '@Components/pages/tutorial/TutorialPageLayout';
import { AppHeader } from '@Components/shared/AppHeader';
import { Container } from '@Components/shared/Container';
import { PageMetadata } from '@Components/shared/PageMeta';
import { PAGES_META } from '@Constants/seo';

export const TutorialPage = (): React.ReactElement => {
	return (
		<Container maxWidth="lg">
			<PageMetadata {...PAGES_META.TUTORIAL} />
			<AppHeader />
			<TutorialPageLayout />
		</Container>
	);
};
