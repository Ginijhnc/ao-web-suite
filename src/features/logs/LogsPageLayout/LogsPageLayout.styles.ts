import { css } from '@emotion/css';

export const layoutStyle = css`
	display: flex;
	flex-direction: column;
	align-items: stretch;
	width: 100%;
	gap: 1rem;
	margin: 2rem 0;

	/* Firefox scroll anchoring shifts the page a few pixels when the
	   row menu opens and focuses its first item while the page is
	   scrolled. */
	@supports (-moz-appearance: none) {
		html:has(&) {
			overflow-anchor: none;
		}
	}
`;
