export type SearchFieldProps = {
	value: string;
	onChange: (value: string) => void;
	label: string;
	placeholder?: string;
	error?: string;
	inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
	onKeyDown?: React.KeyboardEventHandler<HTMLDivElement>;
	className?: string;
};
