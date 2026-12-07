import { INDICE_ROW_HEIGHT_PX } from '@Constants/indexador';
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

export const headerIconStyle = css`
	width: 1.25em;
	height: 1.25em;
	image-rendering: pixelated;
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
		will-change: transform;
	}
`;

export const sideViewportStyle = css`
	height: ${6 * INDICE_ROW_HEIGHT_PX}px;
`;

export const graficosViewportStyle = css`
	height: ${8 * INDICE_ROW_HEIGHT_PX}px;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		height: ${22 * INDICE_ROW_HEIGHT_PX}px;
	}
`;

export const rowButtonStyle = css`
	display: block;
	width: 100%;
	height: ${INDICE_ROW_HEIGHT_PX}px;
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

	&:hover {
		background-color: ${theme.palette.primary.main};
	}

	&[aria-pressed='true'] {
		background-color: ${theme.palette.neutral.main};
	}
`;
