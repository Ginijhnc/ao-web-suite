import { css } from '@emotion/css';
import { BREAKPOINTS } from '@Theme/theme';

export const layoutStyle = css`
	display: grid;
	grid-template-columns: 1fr;
	gap: 1.5rem;
	width: 100%;
	margin: 2rem 0;

	@media (min-width: ${BREAKPOINTS.sm}em) {
		grid-template-columns: repeat(2, 1fr);
	}

	@media (min-width: ${BREAKPOINTS.lg}em) {
		grid-template-columns: repeat(3, 1fr);
	}
`;
