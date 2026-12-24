import { css } from '@emotion/css';
import theme from '@Theme/theme';

export const titleStyle = css`
	text-align: center;
	padding: 0 1.75rem;
	margin-bottom: 0.75rem;

	@media (min-width: ${theme.breakpoints.values.md}em) {
		margin-bottom: 1.375em;
	}
`;

export const bodyStyle = css`
	align-items: stretch;
	text-align: left;
`;

export const formStyle = css`
	display: flex;
	flex-direction: column;
	gap: 1.25rem;
	padding-top: 0.5em;

	@media (min-width: ${theme.breakpoints.values.md}em) {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		grid-template-areas: 'fields preview';
		align-items: start;
		column-gap: 1.5rem;
	}
`;

export const previewStyle = css`
	grid-area: preview;
	flex-shrink: 0;
	width: 100%;
	max-width: 16rem;
	aspect-ratio: 1;
	margin: 0 auto;
	overflow: hidden;

	@media (min-width: ${theme.breakpoints.values.md}em) {
		max-width: none;
	}
`;

export const fieldsStyle = css`
	grid-area: fields;
	display: flex;
	flex-direction: column;
	gap: 0.75rem;
	min-width: 0;
	margin: 0;
	padding: 0;
	border: none;
`;

// errors line up with the left edge of their input
export const helperTextStyle = css`
	&& {
		margin-left: 0;
		margin-right: 0;
	}
`;

// the ID reserves no error line, so it gets its own bottom margin
export const idFieldStyle = css`
	margin-bottom: 0.5rem;
`;

export const fieldRowStyle = css`
	display: grid;
	grid-auto-columns: minmax(0, 1fr);
	grid-auto-flow: column;
	gap: 0.75rem;
`;
