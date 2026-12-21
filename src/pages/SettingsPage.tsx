import { AppHeader } from '@Components/AppHeader';
import { Container } from '@Components/Container';
import { PageMetadata } from '@Components/PageMeta';
import { PAGES_META } from '@Constants/seo';
import { SettingsLayout } from '@Features/settings/SettingsLayout';

export const SettingsPage = (): React.ReactElement => {
	return (
		<Container maxWidth="lg">
			<PageMetadata {...PAGES_META.CONFIGURACION} />
			<AppHeader />
			<SettingsLayout />
		</Container>
	);
};
