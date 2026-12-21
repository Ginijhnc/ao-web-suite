import { AppHeader } from '@Components/AppHeader';
import { Container } from '@Components/Container';
import { PageMetadata } from '@Components/PageMeta';
import { PAGES_META } from '@Constants/seo';
import { TutorialPageLayout } from '@Features/tutorial/TutorialPageLayout';

export const TutorialPage = (): React.ReactElement => {
	return (
		<Container maxWidth="lg">
			<PageMetadata {...PAGES_META.TUTORIAL} />
			<AppHeader />
			<TutorialPageLayout />
		</Container>
	);
};
