import Autocomplete, {
	createFilterOptions,
} from '@mui/material/Autocomplete';
import Fade from '@mui/material/Fade';
import Popper, { type PopperProps } from '@mui/material/Popper';
import TextField from '@mui/material/TextField';
import { helperTextStyle } from './AutocompleteField.styles';
import type { AutocompleteFieldProps } from './AutocompleteField.types';

const filterOptions = createFilterOptions<string>();

const FadePopper = ({
	children,
	...rest
}: PopperProps): React.ReactElement => {
	if (typeof children === 'function') {
		return <Popper {...rest}>{children}</Popper>;
	}

	return (
		<Popper {...rest} transition>
			{({ TransitionProps: transitionProps }) => {
				return (
					<Fade {...transitionProps}>
						<div>{children}</div>
					</Fade>
				);
			}}
		</Popper>
	);
};

export const AutocompleteField = ({
	value,
	options,
	onChange,
	onBlur,
	label,
	error,
	helperText,
	className,
}: AutocompleteFieldProps): React.ReactElement => {
	const knownOptions =
		value === '' || options.includes(value)
			? options
			: [value, ...options];

	return (
		<Autocomplete
			disableClearable
			autoHighlight
			options={knownOptions}
			filterOptions={(_shown, state) => {
				return filterOptions([...options], state);
			}}
			value={value}
			onChange={(_event, next) => {
				onChange(next);
			}}
			noOptionsText="Sin resultados."
			className={className}
			slots={{ popper: FadePopper }}
			slotProps={{ popupIndicator: { disableRipple: true } }}
			renderInput={(params) => {
				return (
					<TextField
						{...params}
						size="small"
						label={label}
						error={error}
						helperText={helperText}
						onBlur={onBlur}
						slotProps={{
							...params.slotProps,
							formHelperText: {
								className: helperTextStyle,
							},
						}}
					/>
				);
			}}
		/>
	);
};
