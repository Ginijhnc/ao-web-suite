import { WarningIcon } from '@Components/icons/WarningIcon';
import { Snackbar } from '@Components/Snackbar';
import type { SnackbarProps } from '@Components/Snackbar/Snackbar.types';
import {
	errorToastStyle,
	snackbarHiddenStyle,
	snackbarTransitionStyle,
	successToastStyle,
	toastBaseStyle,
	warningIconContainerStyle,
	warningToastStyle,
} from '@Components/ToastContainer/ToastContainer.styles';
import { cx } from '@emotion/css';
import toast from 'react-hot-toast';

const success = (message: string): void => {
	toast.success(message, {
		className: cx(toastBaseStyle, successToastStyle),
	});
};

const warning = (message: string): void => {
	toast(message, {
		icon: (
			<div className={warningIconContainerStyle}>
				<WarningIcon />
			</div>
		),
		className: cx(toastBaseStyle, warningToastStyle),
	});
};

const error = (message: string): void => {
	toast.error(message, {
		className: cx(toastBaseStyle, errorToastStyle),
	});
};

type SnackbarOptions = Pick<SnackbarProps, 'message'> & {
	id: string;
	duration: number;
};

const snackbar = ({ id, message, duration }: SnackbarOptions): void => {
	const dismiss = (): void => {
		toast.dismiss(id);
	};

	toast.custom(
		(t) => {
			return (
				<div
					className={cx(
						snackbarTransitionStyle,
						!t.visible && snackbarHiddenStyle,
					)}
				>
					<Snackbar message={message} onClose={dismiss} />
				</div>
			);
		},
		{ id, duration, position: 'bottom-right' },
	);
};

export const Toast = { success, warning, error, snackbar } as const;
