import { css } from '@emotion/css';

export const clearButtonStyle = css`
	display: flex;
	align-items: center;
	background: none;
	border: none;
	padding: 0;
	cursor: pointer;
	color: inherit;
	opacity: 0.8;

	&:hover {
		opacity: 1;
	}

	svg {
		width: 1.1em;
		height: 1.1em;
	}
`;
