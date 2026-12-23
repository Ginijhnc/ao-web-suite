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
