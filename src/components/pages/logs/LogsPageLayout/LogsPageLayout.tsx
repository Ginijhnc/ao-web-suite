import { useMountEffect } from '@Hooks/useMountEffect';
import { useLogEntries } from '@Stores/logStore';
import { prefetchLogRowActions, runOnIdle } from '@Utils/prefetcher';
import { LogsTable } from '../LogsTable';
import { layoutStyle } from './LogsPageLayout.styles';

export const LogsPageLayout = (): React.ReactElement => {
	const entries = useLogEntries();

	useMountEffect(() => {
		return runOnIdle(prefetchLogRowActions, 1000);
	});

	return (
		<div className={layoutStyle}>
			<LogsTable entries={entries} />
		</div>
	);
};
