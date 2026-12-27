export type AutocompleteFieldProps = {
	value: string;
	options: ReadonlyArray<string>;
	onChange: (value: string) => void;
	onBlur?: () => void;
	label: string;
	error?: boolean;
	helperText?: string;
	className?: string;
};
