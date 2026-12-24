import { createContext, use, useId, useState } from 'react';
import { CloseIcon } from '@Components/icons';
import { Text } from '@Components/Text';
import { cx } from '@emotion/css';
import Modal from '@mui/material/Modal';
import {
	dialogBaseStyle,
	dialogBodyStyle,
	dialogBodyWrapperStyle,
	dialogCloseButtonStyle,
	dialogDividerStyle,
	dialogFooterStyle,
	dialogHeaderStyle,
	dialogIconStyle,
	dialogOverlayStyle,
	dialogScrollFadeStyle,
	dialogScrollFadeVisibleStyle,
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

const hasContentBelow = (element: HTMLElement): boolean => {
	return (
		element.scrollTop + element.clientHeight < element.scrollHeight - 1
	);
};

/**
 * The scrollable middle of a dialog. While part of its content is
 * hidden below, a fade at its bottom edge hints that there is more
 * content if you scroll down, since the footer stays in place over it.
 */
const DialogBody = ({ className, onScroll, ...rest }: DialogBodyProps) => {
	const [moreBelow, setMoreBelow] = useState(false);

	// content can grow after mount (errors, images), so keep measuring
	const attachBody = (element: HTMLDivElement | null) => {
		if (!element) {
			return;
		}
		const measure = () => {
			setMoreBelow(hasContentBelow(element));
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		for (const child of element.children) {
			observer.observe(child);
		}
		return () => {
			observer.disconnect();
		};
	};

	return (
		<div className={dialogBodyWrapperStyle}>
			<div
				ref={attachBody}
				className={cx(dialogBodyStyle, className)}
				onScroll={(event) => {
					setMoreBelow(hasContentBelow(event.currentTarget));
					onScroll?.(event);
				}}
				{...rest}
			/>
			<div
				aria-hidden
				className={cx(
					dialogScrollFadeStyle,
					moreBelow && dialogScrollFadeVisibleStyle,
				)}
			/>
		</div>
	);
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
