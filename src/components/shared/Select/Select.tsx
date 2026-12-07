import Fade from '@mui/material/Fade';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import {
	menuPaperStyle,
	optionIconStyle,
	optionStyle,
} from './Select.styles';
import type {
	SelectOptionContentProps,
	SelectProps,
} from './Select.types';

const SelectOptionContent = <TValue extends string>({
	option,
}: SelectOptionContentProps<TValue>): React.ReactElement => {
	return (
		<span className={optionStyle}>
			{option.icon && (
				<span className={optionIconStyle} aria-hidden>
					{option.icon}
				</span>
			)}
			{option.label}
		</span>
	);
};

export const Select = <TValue extends string>({
	value,
	options,
	onChange,
	label,
	className,
}: SelectProps<TValue>): React.ReactElement => {
	const selected = options.find((option) => {
		return option.value === value;
	});

	const handleChange = (
		event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
	) => {
		const next = options.find((option) => {
			return option.value === event.target.value;
		});
		if (!next) {
			return;
		}
		onChange(next.value);
	};

	return (
		<TextField
			select
			size="small"
			value={value}
			className={className}
			onChange={handleChange}
			slotProps={{
				select: {
					SelectDisplayProps: { 'aria-label': label },
					renderValue: () => {
						return (
							selected && (
								<SelectOptionContent option={selected} />
							)
						);
					},
					MenuProps: {
						disableScrollLock: true,
						slots: { transition: Fade },
						slotProps: {
							paper: { className: menuPaperStyle },
						},
					},
				},
			}}
		>
			{options.map((option) => {
				return (
					<MenuItem key={option.value} value={option.value}>
						<SelectOptionContent option={option} />
					</MenuItem>
				);
			})}
		</TextField>
	);
};
