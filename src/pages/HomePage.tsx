import { HomeUploaders } from '@Components/pages/home';
import { DemoUploadFab } from '@Components/pages/home/DemoUploadFab/DemoUploadFab';
import { AppHeader } from '@Components/shared/AppHeader';
import { Container } from '@Components/shared/Container';
import { PageMetadata } from '@Components/shared/PageMeta';
import { PAGES_META } from '@Constants/seo';
import { useAssetsReady } from '@Hooks/useAssetsReady';
import { useMountEffect } from '@Hooks/useMountEffect';
import { prefetchLogsPage, runOnIdle } from '@Utils/prefetcher';

const LogsPagePrefetcher = (): null => {
	useMountEffect(() => {
		return runOnIdle(prefetchLogsPage, 2000);
	});

	return null;
};

export const HomePage = (): React.ReactElement => {
	const assetsReady = useAssetsReady();

	return (
		<Container maxWidth="lg">
			<PageMetadata {...PAGES_META.RECURSOS} />
			<AppHeader />
			<HomeUploaders />
			<DemoUploadFab />
			{!assetsReady && <LogsPagePrefetcher />}
		</Container>
	);
};
