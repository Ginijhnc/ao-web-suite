import { css, keyframes } from '@emotion/css';
import theme from '@Theme/theme';

const mutedBronze = 'hsl(36, 45%, 42%)';

const rotateBorder = keyframes`
	from { transform: translate(-50%, -50%) rotate(0deg); }
	to { transform: translate(-50%, -50%) rotate(360deg); }
`;

export const fabStyle = css`
	position: fixed;
	bottom: 1.5rem;
	left: 1.5rem;
	view-transition-name: demo-upload-fab;
	view-transition-class: no-page-transition;
	min-width: 3.5rem;
	height: 3.5rem;
	padding: 0 1.05em;
	border-radius: 1.75rem;
	border: none;
	background-color: transparent;
	overflow: hidden;
	isolation: isolate;
	display: flex;
	align-items: center;
	justify-content: center;
	cursor: pointer;
	z-index: 10;
	transition: filter 0.2s;

	&::before {
		content: '';
		position: absolute;
		top: 50%;
		left: 50%;
		width: 12rem;
		aspect-ratio: 1;
		background: conic-gradient(
			${theme.palette.neutral.main} 0%,
			${mutedBronze} 15%,
			${theme.palette.neutral.main} 30%,
			${theme.palette.neutral.main} 50%,
			${mutedBronze} 65%,
			${theme.palette.neutral.main} 80%
		);
		z-index: -2;
		animation: ${rotateBorder} 3s linear infinite;
	}

	&::after {
		content: '';
		position: absolute;
		inset: 2px;
		border-radius: inherit;
		background-color: ${theme.palette.secondary.main};
		z-index: -1;
	}

	@media (min-width: ${theme.breakpoints.values.sm}em) {
		left: unset;
		right: 1.5rem;
	}

	@media (prefers-reduced-motion: reduce) {
		&::before {
			animation: none;
			transform: translate(-50%, -50%);
		}
	}

	svg {
		fill: ${theme.palette.text.secondary};
		width: 1.4em;
		height: 1.4em;
	}

	&:not(:disabled):hover {
		filter: brightness(140%) saturate(130%);
	}

	&:not(:disabled):active {
		filter: brightness(85%);
	}

	&:disabled {
		cursor: not-allowed;
	}

	&:disabled::before {
		animation-play-state: paused;
	}
`;

const collapseLabel = keyframes`
	from { max-width: 8em; opacity: 1; margin-left: 0.6em; }
	to { max-width: 0; opacity: 0; margin-left: 0; }
`;

export const fabLabelStyle = css`
	overflow: hidden;
	white-space: nowrap;
	color: ${theme.palette.text.secondary};
	font-size: 0.95rem;
	max-width: 8em;
	margin-left: 0.6em;
	animation: ${collapseLabel} 0.4s ease-in-out 3s forwards;

	@media (prefers-reduced-motion: reduce) {
		animation-duration: 1ms;
	}
`;
