import { css } from '@emotion/css';

export const singleLayoutStyle = css`
	display: grid;
	grid-template-columns: minmax(0, 1fr);
	grid-template-rows: minmax(0, 1fr);
	width: 100%;
	height: 100%;
`;

export const directionalGridStyle = css`
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	grid-template-rows: repeat(2, minmax(0, 1fr));
	gap: 0.75rem;
	width: 100%;
	height: 100%;
`;
