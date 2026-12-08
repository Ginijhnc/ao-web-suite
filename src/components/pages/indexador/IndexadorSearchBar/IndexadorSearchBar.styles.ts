import { css } from '@emotion/css';
import theme from '@Theme/theme';

export const barStyle = css`
	display: flex;
	flex-wrap: wrap;
	justify-content: center;
	gap: 0.75rem;

	@media (min-width: ${theme.breakpoints.values.lg}em) {
		justify-content: flex-end;
	}
`;

export const fieldStyle = css`
	width: 10rem;
`;
