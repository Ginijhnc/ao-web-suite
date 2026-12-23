import {
	GRAFICOS_LIST_ROWS_LG,
	INDICE_ROW_HEIGHT_PX,
} from '@Constants/indexador';
import { css } from '@emotion/css';
import theme from '@Theme/theme';

export const sectionStyle = css`
	display: flex;
	flex-direction: column;
	gap: 0.35rem;
	min-width: 0;
`;

export const headerStyle = css`
	display: flex;
	align-items: center;
	gap: 0.4rem;
`;

export const viewportStyle = css`
	overflow-x: hidden;
	overflow-y: auto;
	overscroll-behavior: contain;
	contain: content;
	background-color: ${theme.palette.background.paper};

	&:focus-visible {
		outline: 1px solid ${theme.palette.neutral.secondary};
	}

	& ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
`;

export const sideViewportStyle = css`
	height: ${6 * INDICE_ROW_HEIGHT_PX}px;
`;

export const graficosViewportStyle = css`
	height: ${8 * INDICE_ROW_HEIGHT_PX}px;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		height: ${GRAFICOS_LIST_ROWS_LG * INDICE_ROW_HEIGHT_PX}px;
	}
`;

export const rowStyle = css`
	display: flex;
	height: ${INDICE_ROW_HEIGHT_PX}px;

	&:hover {
		background-color: ${theme.palette.primary.main};
	}

	&:has(> [aria-pressed='true']) {
		background-color: ${theme.palette.neutral.main};
	}
`;

export const rowButtonStyle = css`
	display: block;
	flex: 1;
	min-width: 0;
	padding: 0 0.6em;
	border: none;
	background: none;
	color: ${theme.palette.text.primary};
	font: inherit;
	font-size: 0.8rem;
	font-weight: 600;
	text-align: left;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	cursor: pointer;
`;

export const editButtonStyle = css`
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	aspect-ratio: 1;
	height: 100%;
	padding: 0;
	border: none;
	background: none;
	cursor: pointer;

	svg {
		width: 0.85rem;
		height: 0.85rem;
		fill: ${theme.palette.text.secondary};
	}

	&:hover svg,
	&:focus-visible svg {
		fill: ${theme.palette.text.primary};
	}
`;
