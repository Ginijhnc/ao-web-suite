import { css } from '@emotion/css';
import { alpha } from '@mui/material/styles';
import theme from '@Theme/theme';

export const cardStyle = css`
	position: relative;
	display: flex;
	flex-direction: column;
	min-height: 17rem;
	border-radius: 1em;
	overflow: hidden;
`;

export const cardDisabledStyle = css`
	opacity: 0.45;
	cursor: not-allowed;
`;

export const cardSurfaceStyle = css`
	flex: 1;
	display: flex;
	flex-direction: column;
	justify-content: flex-end;
	color: inherit;
	text-decoration: none;
	border-radius: 1em;
`;

export const cardLinkStyle = css`
	${cardSurfaceStyle};
	cursor: pointer;

	&:focus-visible {
		outline: 2px solid ${theme.palette.text.secondary};
		outline-offset: -4px;
	}
`;

const activeCard = `.${cardLinkStyle}:hover &, .${cardLinkStyle}:focus-visible &`;

export const cardImageStyle = css`
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	object-fit: cover;
	z-index: 0;
	transition: transform 0.4s ease;

	${activeCard} {
		transform: scale(1.06);
	}
`;

export const cardGradientStyle = css`
	position: absolute;
	inset: 0;
	z-index: 1;
	background: linear-gradient(
		to top,
		hsl(0, 0%, 0%, 0.95) 0%,
		hsl(0, 0%, 0%, 0) 100%
	);
	opacity: 0.9;
	transition: opacity 0.2s ease;

	${activeCard} {
		opacity: 1;
	}
`;

export const cardContentStyle = css`
	position: relative;
	z-index: 2;
	display: flex;
	align-items: flex-end;
	justify-content: space-between;
	gap: 1em;
	padding: 1.25em 1.5em;
`;

export const cardTextStyle = css`
	display: flex;
	flex-direction: column;
	gap: 0.3em;
`;

export const cardSubtitleStyle = css`
	display: -webkit-box;
	-webkit-box-orient: vertical;
	-webkit-line-clamp: 2;
	line-clamp: 2;
	overflow: hidden;
	color: ${theme.palette.text.secondary};
`;

export const cardArrowStyle = css`
	display: flex;
	align-items: center;
	justify-content: center;
	flex-shrink: 0;
	width: 2.25em;
	height: 2.25em;
	border-radius: 50%;
	border: 1px solid ${alpha(theme.palette.text.secondary, 0.4)};
	color: ${theme.palette.text.secondary};
	transition:
		background-color 0.2s ease,
		color 0.2s ease;

	svg {
		width: 1.1em;
		height: 1.1em;
		fill: currentColor;
	}

	${activeCard} {
		background-color: ${theme.palette.text.secondary};
		color: ${theme.palette.secondary.main};
	}
`;
