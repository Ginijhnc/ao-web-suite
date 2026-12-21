import { css } from '@emotion/css';
import theme from '@Theme/theme';

export const footerStyle = css`
	grid-area: footer;
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	gap: 1.5rem;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		justify-content: flex-end;
	}
`;
