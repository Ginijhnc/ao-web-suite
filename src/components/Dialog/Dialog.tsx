import { createContext, use, useId } from 'react';
import { CloseIcon } from '@Components/icons';
import { Text } from '@Components/Text';
import { cx } from '@emotion/css';
import Modal from '@mui/material/Modal';
import {
	dialogBaseStyle,
	dialogBodyStyle,
	dialogCloseButtonStyle,
	dialogDividerStyle,
	dialogFooterStyle,
	dialogHeaderStyle,
	dialogIconStyle,
	dialogOverlayStyle,
	dialogSizeStyles,
} from './Dialog.styles';
import type {
	DialogBodyProps,
	DialogCloseButtonProps,
	DialogDividerProps,
	DialogFooterProps,
	DialogHeaderProps,
	DialogIconProps,
	DialogRootProps,
} from './Dialog.types';

/* Each dialog labels itself with its own title id. With one shared id,
   a dialog opened over another (the discard confirmation over the
   índice editor) would point at the first title in the page, so screen
   readers would announce it with the wrong dialog's name. */
const DialogTitleIdContext = createContext<string | undefined>(undefined);

const DialogRoot = ({
	open,
	onClose,
	size,
	className,
	children,
}: DialogRootProps) => {
	const titleId = useId();

	return (
		<Modal open={open} onClose={onClose}>
			<div className={dialogOverlayStyle}>
				<div
					role="dialog"
					aria-modal="true"
					aria-labelledby={titleId}
					className={cx(
						dialogBaseStyle,
						dialogSizeStyles[size],
						className,
					)}
				>
					<DialogCloseButton onClose={onClose} />
					<DialogTitleIdContext value={titleId}>
						{children}
					</DialogTitleIdContext>
				</div>
			</div>
		</Modal>
	);
};

const DialogCloseButton = ({
	onClose,
	...rest
}: DialogCloseButtonProps) => {
	return (
		<button
			type="button"
			className={dialogCloseButtonStyle}
			onClick={onClose}
			aria-label="Cerrar"
			{...rest}
		>
			<CloseIcon />
		</button>
	);
};

const DialogHeader = ({
	title,
	className,
	...rest
}: DialogHeaderProps) => {
	const titleId = use(DialogTitleIdContext);

	return (
		<div className={cx(dialogHeaderStyle, className)} {...rest}>
			<Text renderAs="p" id={titleId} size="xl" weight="semiBold">
				{title}
			</Text>
		</div>
	);
};

const DialogIcon = ({ icon, className, ...rest }: DialogIconProps) => {
	const IconComponent = icon;
	return (
		<div className={cx(dialogIconStyle, className)} {...rest}>
			<IconComponent />
		</div>
	);
};

const DialogBody = ({ className, ...rest }: DialogBodyProps) => {
	return <div className={cx(dialogBodyStyle, className)} {...rest} />;
};

const DialogFooter = ({ className, ...rest }: DialogFooterProps) => {
	return <div className={cx(dialogFooterStyle, className)} {...rest} />;
};

const DialogDivider = ({ className, ...rest }: DialogDividerProps) => {
	return <hr className={cx(dialogDividerStyle, className)} {...rest} />;
};

export {
	DialogRoot as Dialog,
	DialogBody,
	DialogCloseButton,
	DialogDivider,
	DialogFooter,
	DialogHeader,
	DialogIcon,
};
