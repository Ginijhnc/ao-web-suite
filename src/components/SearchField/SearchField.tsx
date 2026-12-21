import { useId } from 'react';
import { CloseIcon, SearchIcon } from '@Components/icons';
import { InputAdornment, TextField } from '@mui/material';
import { clearButtonStyle } from './SearchField.styles';
import type { SearchFieldProps } from './SearchField.types';

const getAdornments = (value: string, onClear: () => void) => {
	return {
		startAdornment: (
			<InputAdornment position="start">
				<SearchIcon aria-hidden />
			</InputAdornment>
		),
		endAdornment: value.length > 0 && (
			<InputAdornment position="end">
				<button
					type="button"
					className={clearButtonStyle}
					aria-label="Limpiar búsqueda"
					onClick={onClear}
				>
					<CloseIcon aria-hidden />
				</button>
			</InputAdornment>
		),
	};
};

export const SearchField = ({
	value,
	onChange,
	label,
	placeholder,
	error,
	inputMode,
	onKeyDown,
	className,
}: SearchFieldProps): React.ReactElement => {
	const errorId = useId();

	return (
		<TextField
			className={className}
			size="small"
			placeholder={placeholder ?? label}
			value={value}
			label={error}
			error={error !== undefined}
			onChange={(event) => {
				onChange(event.target.value);
			}}
			onKeyDown={onKeyDown}
			slotProps={{
				htmlInput: {
					'aria-label': label,
					'aria-describedby': error ? errorId : undefined,
					inputMode,
				},
				inputLabel: { id: errorId, shrink: true },
				input: getAdornments(value, () => {
					onChange('');
				}),
			}}
		/>
	);
};
