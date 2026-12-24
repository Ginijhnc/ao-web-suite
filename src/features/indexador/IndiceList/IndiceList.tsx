import { useId } from 'react';
import { EditIcon } from '@Components/icons';
import { Text } from '@Components/Text';
import {
	ANIMATION_TAG,
	EMPTY_ENTRY_TAG,
	INDICE_LIST_OVERSCAN,
	INDICE_ROW_HEIGHT_PX,
	GRAFICOS_LIST_ROWS_LG,
	getIndiceListTitle,
} from '@Constants/indexador';
import { INDICES_NAMES } from '@Constants/indices';
import { cx } from '@emotion/css';
import { useIndiceListNavigation } from '@Features/indexador/_hooks/useIndiceListNavigation';
import { isAnimationEntry, isEmptyEntry } from '@Helpers/grh';
import type { IndiceEntry } from '@Helpers/indices';
import { useVirtualList } from '@Hooks/useVirtualList';
import { useIndice } from '@Stores/indicesStore';
import { IndiceIcon } from '../IndiceIcon';
import {
	editButtonStyle,
	graficosViewportStyle,
	headerStyle,
	rowButtonStyle,
	rowStyle,
	sectionStyle,
	sideViewportStyle,
	viewportStyle,
} from './IndiceList.styles';
import type { IndiceListProps, IndiceRowProps } from './IndiceList.types';

const IndiceRow = ({
	label,
	selected,
	onSelect,
	onEdit,
	editLabel,
}: IndiceRowProps): React.ReactElement => {
	return (
		<li className={rowStyle}>
			<button
				type="button"
				aria-pressed={selected}
				className={rowButtonStyle}
				onClick={onSelect}
			>
				{label}
			</button>
			{selected && onEdit && (
				<button
					type="button"
					className={editButtonStyle}
					aria-label={editLabel}
					title="Editar índice"
					onClick={onEdit}
				>
					<EditIcon aria-hidden />
				</button>
			)}
		</li>
	);
};

export const IndiceList = ({
	name,
	selectedId,
	onSelect,
	onEdit,
	ref,
}: IndiceListProps): React.ReactElement => {
	const indice = useIndice(name);
	const labelId = useId();

	const isGraficos = name === INDICES_NAMES.GRAFICOS;
	const title = getIndiceListTitle(name);
	const entries: ReadonlyArray<IndiceEntry> = indice?.entries ?? [];

	const {
		viewportRef,
		start,
		end,
		totalHeight,
		offsetTop,
		handleScroll,
		scrollIndexIntoView,
		centerIndex,
	} = useVirtualList({
		count: entries.length,
		rowHeight: INDICE_ROW_HEIGHT_PX,
		overscan: INDICE_LIST_OVERSCAN,
		maxVisibleRows: GRAFICOS_LIST_ROWS_LG + 1,
	});
	const { handleKeyDown, selectEntry } = useIndiceListNavigation({
		name,
		entries,
		selectedId,
		onSelect,
		ref,
		virtualList: { viewportRef, scrollIndexIntoView, centerIndex },
	});

	const getLabel = (entry: IndiceEntry) => {
		if (isGraficos && isAnimationEntry(entry)) {
			return `${entry.id} - ${ANIMATION_TAG}`;
		}
		if (isEmptyEntry(entry)) {
			return `${entry.id} - ${EMPTY_ENTRY_TAG}`;
		}
		return String(entry.id);
	};

	return (
		<section className={sectionStyle} aria-labelledby={labelId}>
			<div className={headerStyle}>
				<IndiceIcon name={name} />
				<Text id={labelId} size="base" weight="regular">
					{title}
				</Text>
			</div>
			<div
				ref={viewportRef}
				className={cx(
					viewportStyle,
					isGraficos ? graficosViewportStyle : sideViewportStyle,
				)}
				onScroll={handleScroll}
				onKeyDown={handleKeyDown}
				tabIndex={0}
			>
				<div style={{ height: totalHeight }}>
					<ul
						aria-labelledby={labelId}
						style={{ paddingTop: offsetTop }}
					>
						{entries.slice(start, end).map((entry) => {
							return (
								<IndiceRow
									key={entry.id}
									label={getLabel(entry)}
									selected={entry.id === selectedId}
									onSelect={() => {
										selectEntry(entry.id);
									}}
									onEdit={
										onEdit &&
										(() => {
											onEdit({
												indice: name,
												id: entry.id,
											});
										})
									}
									editLabel={`Editar índice ${entry.id}`}
								/>
							);
						})}
					</ul>
				</div>
			</div>
		</section>
	);
};
