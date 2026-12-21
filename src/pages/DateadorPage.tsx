import { AppHeader } from '@Components/AppHeader';
import { Container } from '@Components/Container';
import { PageMetadata } from '@Components/PageMeta';
import { PAGES_META } from '@Constants/seo';
import { DateadorLayout } from '@Features/dateador/DateadorLayout';

export const DateadorPage = (): React.ReactElement => {
	return (
		<Container maxWidth="lg">
			<PageMetadata {...PAGES_META.DATEADOR} />
			<AppHeader />
			<DateadorLayout />
		</Container>
	);
};
