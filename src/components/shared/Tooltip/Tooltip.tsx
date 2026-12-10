import Fade from '@mui/material/Fade';
import MuiTooltip from '@mui/material/Tooltip';
import { tooltipPopperStyle } from './Tooltip.styles';
import type { TooltipProps } from './Tooltip.types';

const TOOLTIP_ENTER_DELAY_MS = 300;
const TOOLTIP_FADE_DURATION_MS = 150;

export const Tooltip = ({
	title,
	children,
	placement,
}: TooltipProps): React.ReactElement => {
	return (
		<MuiTooltip
			title={title}
			placement={placement}
			arrow
			enterDelay={TOOLTIP_ENTER_DELAY_MS}
			enterNextDelay={TOOLTIP_ENTER_DELAY_MS}
			slots={{ transition: Fade }}
			slotProps={{
				popper: { className: tooltipPopperStyle },
				transition: { timeout: TOOLTIP_FADE_DURATION_MS },
			}}
		>
			{children}
		</MuiTooltip>
	);
};
