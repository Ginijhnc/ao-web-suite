import { useState } from 'react';
import { SIDE_INDICES_ORDER } from '@Constants/indexador';
import { INDICES_NAMES } from '@Constants/indices';
import { useIndexadorSearch } from '@Features/indexador/_hooks/useIndexadorSearch';
import { useIndexadorTextures } from '@Features/indexador/_hooks/useIndexadorTextures';
import {
	useIndiceSelection,
	type IndiceSelection,
} from '@Features/indexador/_hooks/useIndiceSelection';
import { GrhPreview } from '../GrhPreview';
import { IndexadorFooter } from '../IndexadorFooter';
import { IndexadorSearchBar } from '../IndexadorSearchBar';
import { IndiceEditDialog } from '../IndiceEditDialog';
import { IndiceList } from '../IndiceList';
import {
	graficosAreaStyle,
	layoutStyle,
	previewAreaStyle,
	previewColumnStyle,
	sideListsStyle,
} from './IndexadorLayout.styles';

export const IndexadorLayout = (): React.ReactElement => {
	const { selection, getSelectedEntryId, selectEntry } =
		useIndiceSelection();
	const search = useIndexadorSearch(selectEntry);
	const [editing, setEditing] = useState<IndiceSelection | null>(null);
	useIndexadorTextures();

	return (
		<div className={layoutStyle}>
			<div className={sideListsStyle}>
				{SIDE_INDICES_ORDER.map((name) => {
					return (
						<IndiceList
							key={name}
							ref={search.registerList(name)}
							name={name}
							selectedId={getSelectedEntryId(name)}
							onSelect={selectEntry}
							onEdit={setEditing}
						/>
					);
				})}
			</div>
			<div className={graficosAreaStyle}>
				<IndiceList
					ref={search.registerList(INDICES_NAMES.GRAFICOS)}
					name={INDICES_NAMES.GRAFICOS}
					selectedId={getSelectedEntryId(INDICES_NAMES.GRAFICOS)}
					onSelect={selectEntry}
				/>
			</div>
			<div className={previewColumnStyle}>
				<IndexadorSearchBar
					query={search.query}
					onQueryChange={search.handleQueryChange}
					scope={search.scope}
					onScopeChange={search.handleScopeChange}
					notFound={search.notFound}
					onSubmit={search.handleSubmit}
				/>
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
			</div>
			<IndexadorFooter />
			{editing && (
				<IndiceEditDialog
					key={`${editing.indice}-${editing.id}`}
					selection={editing}
					onClose={() => {
						setEditing(null);
					}}
				/>
			)}
		</div>
	);
};
