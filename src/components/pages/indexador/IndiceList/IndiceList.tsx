import { useId, useRef, useState } from 'react';
import fireImg from '@Assets/images/sprites/fire.png';
import flowerImg from '@Assets/images/sprites/flower.png';
import goblinImg from '@Assets/images/sprites/goblin.png';
import headImg from '@Assets/images/sprites/head.png';
import helmetImg from '@Assets/images/sprites/helmet.png';
import shieldImg from '@Assets/images/sprites/shield.png';
import swordImg from '@Assets/images/sprites/sword.png';
import { Text } from '@Components/shared/Text';
import {
	ANIMATION_TAG,
	EMPTY_ENTRY_TAG,
	GRAFICOS_LIST_TITLE,
	INDICE_LIST_OVERSCAN,
	INDICE_ROW_HEIGHT_PX,
	MAX_VISIBLE_ROWS,
} from '@Constants/indexador';
import {
	INDICE_LABELS,
	INDICES_NAMES,
	type IndiceName,
} from '@Constants/indices';
import { cx } from '@emotion/css';
import { isEmptyEntry } from '@Helpers/grh';
import type { IndiceEntry } from '@Helpers/indices';
import { useIndice } from '@Stores/indicesStore';
import {
	graficosViewportStyle,
	headerIconStyle,
	headerStyle,
	rowButtonStyle,
	sectionStyle,
	sideViewportStyle,
	viewportStyle,
} from './IndiceList.styles';
import type { IndiceListProps, IndiceRowProps } from './IndiceList.types';

const INDICE_ICONS = {
	[INDICES_NAMES.ARMAS]: swordImg,
	[INDICES_NAMES.CABEZAS]: headImg,
	[INDICES_NAMES.CASCOS]: helmetImg,
	[INDICES_NAMES.CUERPOS]: goblinImg,
	[INDICES_NAMES.ESCUDOS]: shieldImg,
	[INDICES_NAMES.FXS]: fireImg,
	[INDICES_NAMES.GRAFICOS]: flowerImg,
} as const satisfies Record<IndiceName, string>;

/**
 * Computes which rows to mount for the current first visible row,
 * padded by the overscan so fast scrolls never show blank rows.
 */
const getVisibleRange = (firstRow: number, count: number) => {
	return {
		start: Math.max(0, firstRow - INDICE_LIST_OVERSCAN),
		end: Math.min(
			count,
			firstRow + MAX_VISIBLE_ROWS + INDICE_LIST_OVERSCAN,
		),
	};
};

const IndiceRow = ({
	label,
	selected,
	onSelect,
}: IndiceRowProps): React.ReactElement => {
	return (
		<li>
			<button
				type="button"
				aria-pressed={selected}
				className={rowButtonStyle}
				onClick={onSelect}
			>
				{label}
			</button>
		</li>
	);
};

export const IndiceList = ({
	name,
	selectedId,
	onSelect,
}: IndiceListProps): React.ReactElement => {
	const indice = useIndice(name);
	const viewportRef = useRef<HTMLDivElement | null>(null);
	const [firstRow, setFirstRow] = useState(0);
	const labelId = useId();

	const isGraficos = name === INDICES_NAMES.GRAFICOS;
	const title = isGraficos ? GRAFICOS_LIST_TITLE : INDICE_LABELS[name];
	const entries: ReadonlyArray<IndiceEntry> = indice?.entries ?? [];
	const { start, end } = getVisibleRange(firstRow, entries.length);

	const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
		const next = Math.floor(
			event.currentTarget.scrollTop / INDICE_ROW_HEIGHT_PX,
		);
		if (next !== firstRow) {
			setFirstRow(next);
		}
	};

	const selectAt = (index: number) => {
		const entry = entries[index];
		if (!entry) {
			return;
		}
		onSelect({ indice: name, id: entry.id });
		const viewport = viewportRef.current;
		if (!viewport) {
			return;
		}
		const top = index * INDICE_ROW_HEIGHT_PX;
		const bottom = top + INDICE_ROW_HEIGHT_PX;
		if (top < viewport.scrollTop) {
			viewport.scrollTop = top;
			return;
		}
		if (bottom > viewport.scrollTop + viewport.clientHeight) {
			viewport.scrollTop = bottom - viewport.clientHeight;
		}
	};

	const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
			return;
		}
		event.preventDefault();
		event.currentTarget.focus({ preventScroll: true });
		const current = entries.findIndex((entry) => {
			return entry.id === selectedId;
		});
		if (event.key === 'ArrowUp' && current === 0) {
			return;
		}
		selectAt(
			event.key === 'ArrowDown'
				? current + 1
				: Math.max(0, current - 1),
		);
	};

	const getLabel = (entry: IndiceEntry) => {
		if (isGraficos && 'frames' in entry) {
			return `${entry.id} - ${ANIMATION_TAG}`;
		}
		if (isEmptyEntry(entry)) {
			return `${entry.id} - ${EMPTY_ENTRY_TAG}`;
		}
		return String(entry.id);
	};

	return (
		<section className={sectionStyle}>
			<div className={headerStyle}>
				<img
					src={INDICE_ICONS[name]}
					alt=""
					className={headerIconStyle}
				/>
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
				<div
					style={{
						height: entries.length * INDICE_ROW_HEIGHT_PX,
					}}
				>
					<ul
						aria-labelledby={labelId}
						style={{
							transform: `translateY(${start * INDICE_ROW_HEIGHT_PX}px)`,
						}}
					>
						{entries.slice(start, end).map((entry) => {
							return (
								<IndiceRow
									key={entry.id}
									label={getLabel(entry)}
									selected={entry.id === selectedId}
									onSelect={() => {
										onSelect({
											indice: name,
											id: entry.id,
										});
										viewportRef.current?.focus({
											preventScroll: true,
										});
									}}
								/>
							);
						})}
					</ul>
				</div>
			</div>
		</section>
	);
};
