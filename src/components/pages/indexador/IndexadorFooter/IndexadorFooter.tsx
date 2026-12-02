import { Button } from '@Components/shared/Button';
import { footerStyle } from './IndexadorFooter.styles';

export const IndexadorFooter = (): React.ReactElement => {
	return (
		<div className={footerStyle}>
			<Button
				variant="primary"
				size="md"
				startIcon="IndexingDataIcon"
			>
				Indexar
			</Button>
			<Button
				variant="secondary"
				size="md"
				startIcon="DownloadIcon"
				disabled
			>
				Exportar Grhs
			</Button>
		</div>
	);
};
