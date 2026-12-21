import { AppHeader } from '@Components/AppHeader';
import { Container } from '@Components/Container';
import { PageMetadata } from '@Components/PageMeta';
import { PAGES_META } from '@Constants/seo';
import { OverviewLayout } from '@Features/overview/OverviewLayout';

export const OverviewPage = (): React.ReactElement => {
	return (
		<Container maxWidth="lg">
			<PageMetadata {...PAGES_META.OVERVIEW} />
			<AppHeader />
			<OverviewLayout />
		</Container>
	);
};
