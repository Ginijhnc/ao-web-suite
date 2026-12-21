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
	gap: 0.75rem;
	width: 100%;
	margin: 2rem 0;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		grid-template-columns: auto auto 1fr;
		grid-template-areas:
			'side graficos preview'
			'. . footer';
		gap: 0.75rem 1.25rem;
	}
`;

export const sideListsStyle = css`
	grid-area: side;
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 7.25rem));
	justify-content: center;
	gap: 1.125rem 1.25rem;

	@media (min-width: ${theme.breakpoints.values.sm}em) {
		grid-template-columns: repeat(3, minmax(0, 7.25rem));
	}

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		grid-template-columns: repeat(2, minmax(0, 7.25rem));
		align-self: end;
	}
`;

export const graficosAreaStyle = css`
	grid-area: graficos;
	justify-self: center;
	width: 100%;
	max-width: 12.5rem;
	margin-top: 1.25rem;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		margin-top: 0;
		align-self: end;
		width: 12.5rem;
	}
`;

export const previewColumnStyle = css`
	grid-area: preview;
	justify-self: center;
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
	width: 100%;
	max-width: 31.25rem;
	margin-top: 1.25rem;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		margin-top: 0;
		justify-self: start;
		align-self: end;
	}
`;

export const previewAreaStyle = css`
	position: relative;
	width: 100%;
	max-height: 31.25rem;
	aspect-ratio: 1;
	overflow: hidden;
`;
