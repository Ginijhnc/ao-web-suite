import { AppHeader } from '@Components/AppHeader';
import { Container } from '@Components/Container';
import { PageMetadata } from '@Components/PageMeta';
import { PAGES_META } from '@Constants/seo';
import { HomeUploaders } from '@Features/home';
import { DemoUploadFab } from '@Features/home/DemoUploadFab/DemoUploadFab';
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
