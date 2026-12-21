import { AssetsSummary } from '@Features/overview/AssetsSummary';
import { LogsSummary } from '@Features/overview/LogsSummary';
import { PendingChangesSummary } from '@Features/overview/PendingChangesSummary';
import { ToolsNav } from '@Features/overview/ToolsNav';
import { contentStyle, summaryRowStyle } from './OverviewLayout.styles';

export const OverviewLayout = (): React.ReactElement => {
	return (
		<div className={contentStyle}>
			<div className={summaryRowStyle}>
				<AssetsSummary />
				<PendingChangesSummary />
			</div>
			<ToolsNav />
			<LogsSummary />
		</div>
	);
};
