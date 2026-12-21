import { AppHeader } from '@Components/AppHeader';
import { Container } from '@Components/Container';
import { PageMetadata } from '@Components/PageMeta';
import { PAGES_META } from '@Constants/seo';
import { IndexadorLayout } from '@Features/indexador/IndexadorLayout';

export const IndexadorPage = (): React.ReactElement => {
	return (
		<Container maxWidth="lg">
			<PageMetadata {...PAGES_META.INDEXADOR} />
			<AppHeader />
			<IndexadorLayout />
		</Container>
	);
};
