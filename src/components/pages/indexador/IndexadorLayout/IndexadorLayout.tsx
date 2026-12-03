import { SIDE_INDICES_ORDER } from '@Constants/indexador';
import { INDICES_NAMES } from '@Constants/indices';
import { useIndexadorTextures } from '@Hooks/useIndexadorTextures';
import { useIndiceSelection } from '@Hooks/useIndiceSelection';
import { GrhPreview } from '../GrhPreview';
import { IndexadorFooter } from '../IndexadorFooter';
import { IndiceList } from '../IndiceList';
import {
	graficosAreaStyle,
	layoutStyle,
	previewAreaStyle,
	sideListsStyle,
} from './IndexadorLayout.styles';

export const IndexadorLayout = (): React.ReactElement => {
	const { selection, getSelectedEntryId, selectEntry } =
		useIndiceSelection();
	useIndexadorTextures();

	return (
		<div className={layoutStyle}>
			<div className={sideListsStyle}>
				{SIDE_INDICES_ORDER.map((name) => {
					return (
						<IndiceList
							key={name}
							name={name}
							selectedId={getSelectedEntryId(name)}
							onSelect={selectEntry}
						/>
					);
				})}
			</div>
			<div className={graficosAreaStyle}>
				<IndiceList
					name={INDICES_NAMES.GRAFICOS}
					selectedId={getSelectedEntryId(INDICES_NAMES.GRAFICOS)}
					onSelect={selectEntry}
				/>
			</div>
			<section
				className={previewAreaStyle}
				aria-label="Vista previa"
			>
				{selection && (
					<GrhPreview
						key={`${selection.indice}-${selection.id}`}
						selection={selection}
					/>
				)}
			</section>
			<IndexadorFooter />
		</div>
	);
};
