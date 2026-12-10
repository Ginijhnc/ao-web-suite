import { useEffect, useState } from 'react';
import { UploadIcon } from '@Components/icons/UploadIcon';
import { useDemoUpload } from '@Components/pages/home/_hooks/useDemoUpload';
import { Spinner } from '@Components/shared/Spinner';
import { Tooltip } from '@Components/shared/Tooltip';
import { useHydrated } from '@Hooks/useHydrateStores';
import { useDats } from '@Stores/datsStore';
import { useGraphicsFiles } from '@Stores/graphicsStore';
import { useIndices } from '@Stores/indicesStore';
import theme from '@Theme/theme';
import { fabLabelStyle, fabStyle } from './DemoUploadFab.styles';

export const DemoUploadFab = (): React.ReactElement | null => {
	const isHydrated = useHydrated();
	const graphicsFiles = useGraphicsFiles();
	const dats = useDats();
	const indices = useIndices();
	const { isLoading, start } = useDemoUpload();
	const [isLabelCollapsed, setIsLabelCollapsed] = useState(false);

	const hasData =
		graphicsFiles.length > 0 || dats.size > 0 || indices.size > 0;
	const isFabVisible = isHydrated && !hasData;

	useEffect(() => {
		document.body.dataset['fabVisible'] = String(isFabVisible);
		return () => {
			delete document.body.dataset['fabVisible'];
		};
	}, [isFabVisible]);

	if (!isFabVisible) return null;

	const handleClick = (): void => {
		void start();
	};

	const handleLabelCollapse = (): void => {
		setIsLabelCollapsed(true);
	};

	return (
		<Tooltip
			title={isLabelCollapsed ? 'Probar demo' : ''}
			placement="left"
		>
			<button
				className={fabStyle}
				onClick={handleClick}
				disabled={isLoading}
				aria-label="Probar demo"
				type="button"
			>
				{isLoading ? (
					<Spinner
						size={1.4}
						color={theme.palette.text.secondary}
					/>
				) : (
					<>
						<UploadIcon />
						<span
							className={fabLabelStyle}
							hidden={isLabelCollapsed}
							onAnimationEnd={handleLabelCollapse}
						>
							Probar demo
						</span>
					</>
				)}
			</button>
		</Tooltip>
	);
};
