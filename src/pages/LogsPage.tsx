import { AppHeader } from '@Components/AppHeader';
import { Container } from '@Components/Container';
import { PageMetadata } from '@Components/PageMeta';
import { PAGES_META } from '@Constants/seo';
import { LogsPageLayout } from '@Features/logs/LogsPageLayout';

export const LogsPage = (): React.ReactElement => {
	return (
		<Container maxWidth="lg">
			<PageMetadata {...PAGES_META.LOGS} />
			<AppHeader />
			<LogsPageLayout />
		</Container>
	);
};
