import { css } from '@emotion/css';
import theme, { BREAKPOINTS } from '@Theme/theme';

const codeBackground = 'hsl(0, 5%, 10%)';

export const articleStyle = css`
	width: 100%;
	max-width: 50rem;
	margin: 2rem auto;
	color: ${theme.palette.text.secondary};
	font-size: 1rem;
	line-height: 1.7;
`;

export const titleStyle = css`
	margin: 0 0 1.5rem;
	color: ${theme.palette.text.primary};
	font-size: 1.75rem;
	line-height: 1.2;
	text-align: center;

	@media (min-width: ${BREAKPOINTS.md}em) {
		font-size: 2.25rem;
	}
`;

export const headingStyle = css`
	margin: 3rem 0 1rem;
	padding-bottom: 0.35em;
	border-bottom: 1px solid ${theme.palette.neutral.main};
	color: ${theme.palette.text.primary};
	font-size: 1.35rem;
	line-height: 1.3;

	@media (min-width: ${BREAKPOINTS.md}em) {
		font-size: 1.6rem;
	}
`;

export const paragraphStyle = css`
	margin: 0 0 1rem;
	color: ${theme.palette.text.secondary};
	line-height: inherit;
`;

export const strongStyle = css`
	color: ${theme.palette.text.primary};
`;

export const linkStyle = css`
	color: ${theme.palette.warning.main};
	text-underline-offset: 0.2em;

	&:hover {
		color: hsl(36, 90%, 65%);
	}

	&:focus-visible {
		outline: 2px solid ${theme.palette.text.secondary};
		outline-offset: 2px;
	}
`;

export const inlineCodeStyle = css`
	padding: 0.15em 0.4em;
	border-radius: 0.35em;
	background-color: ${codeBackground};
	color: ${theme.palette.text.primary};
	font-family: ui-monospace, Consolas, monospace;
	font-size: 0.875em;
	overflow-wrap: anywhere;
`;

export const codeBlockStyle = css`
	margin: 0 0 1.5rem;
	padding: 1em 1.25em;
	overflow-x: auto;
	border: 1px solid ${theme.palette.neutral.main};
	border-radius: 0.5em;
	background-color: ${codeBackground};
	tab-size: 4;

	& > code {
		padding: 0;
		background: none;
		font-size: inherit;
	}
`;

export const tableWrapperStyle = css`
	margin: 0 0 1.5rem;
	overflow-x: auto;
`;

export const tableStyle = css`
	width: 100%;
	border-collapse: collapse;
	font-size: 0.8125rem;

	@media (min-width: ${BREAKPOINTS.sm}em) {
		font-size: 0.875rem;
	}
`;

export const tableHeaderCellStyle = css`
	padding: 0.5em 0.6em;
	border-bottom: 2px solid ${theme.palette.neutral.primary};
	color: ${theme.palette.text.primary};
	text-align: left;
	white-space: nowrap;

	@media (min-width: ${BREAKPOINTS.sm}em) {
		padding: 0.6em 0.9em;
	}
`;

export const tableCellStyle = css`
	padding: 0.5em 0.6em;
	border-bottom: 1px solid ${theme.palette.neutral.main};
	vertical-align: top;

	& code {
		overflow-wrap: normal;
	}

	@media (min-width: ${BREAKPOINTS.sm}em) {
		padding: 0.6em 0.9em;
	}
`;

export const imageStyle = css`
	display: block;
	max-width: 100%;
	height: auto;
	margin: 1.5rem auto;
	border-radius: 0.5em;
`;
