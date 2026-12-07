export type SelectOption<TValue extends string> = {
	value: TValue;
	label: string;
	icon?: React.ReactNode;
};

export type SelectProps<TValue extends string> = {
	value: TValue;
	options: ReadonlyArray<SelectOption<TValue>>;
	onChange: (value: TValue) => void;
	label: string;
	className?: string;
};

export type SelectOptionContentProps<TValue extends string> = {
	option: SelectOption<TValue>;
};
