import { css, keyframes } from '@emotion/css';
import theme from '@Theme/theme';

const fadeIn = keyframes`
	to { opacity: 1; }
`;

export const cellStyle = css`
	position: relative;
	min-width: 0;
	min-height: 0;
	overflow: hidden;
	background-color: ${theme.palette.common.black};
`;

export const centeredMessageStyle = css`
	position: absolute;
	inset: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 0.5em;
	text-align: center;
`;

export const spinnerStyle = css`
	position: absolute;
	top: 1em;
	left: 1em;
	opacity: 0;
	animation: ${fadeIn} 0.15s 0.4s forwards;
`;

export const canvasStyle = css`
	display: block;
	width: auto;
	height: auto;
	max-width: 100%;
	max-height: 100%;
	image-rendering: pixelated;
`;
