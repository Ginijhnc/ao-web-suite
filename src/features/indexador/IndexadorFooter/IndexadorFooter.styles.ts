import { css } from '@emotion/css';
import theme from '@Theme/theme';

export const footerStyle = css`
	grid-area: footer;
	justify-self: center;
	display: grid;
	grid-auto-flow: column;
	grid-auto-columns: 1fr;
	gap: 0.75rem;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		justify-self: end;
	}
`;
