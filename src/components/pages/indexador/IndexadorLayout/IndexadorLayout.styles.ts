import { css } from '@emotion/css';
import theme from '@Theme/theme';

export const layoutStyle = css`
	display: grid;
	grid-template-columns: 1fr;
	grid-template-areas:
		'side'
		'graficos'
		'preview'
		'footer';
	gap: 2rem;
	width: 100%;
	margin: 2rem 0;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		grid-template-columns: auto auto 1fr;
		grid-template-areas:
			'side graficos preview'
			'. . footer';
		gap: 1.25rem;
	}
`;

export const sideListsStyle = css`
	grid-area: side;
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 7.25rem));
	justify-content: center;
	gap: 1.125rem 1.25rem;
`;

export const graficosAreaStyle = css`
	grid-area: graficos;
	justify-self: center;
	width: 100%;
	max-width: 12.5rem;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		width: 12.5rem;
	}
`;

export const previewAreaStyle = css`
	grid-area: preview;
	justify-self: center;
	position: relative;
	width: 100%;
	max-width: 31.25rem;
	max-height: 31.25rem;
	aspect-ratio: 1;
	overflow: hidden;
	background-color: hsl(0, 0%, 0%);

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		justify-self: start;
		align-self: end;
	}
`;
