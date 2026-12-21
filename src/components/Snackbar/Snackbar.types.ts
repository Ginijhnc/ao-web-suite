type SnackbarAction =
	| {
			actionLabel: string;
			onAction: () => void;
	  }
	| {
			actionLabel?: never;
			onAction?: never;
	  };

export type SnackbarProps = SnackbarAction & {
	message: string;
	onClose: () => void;
};
