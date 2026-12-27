import brownBackgroundTexture from '@Assets/images/textures/brown_background_texture.png';
import { createTheme } from '@mui/material/styles';

declare module '@mui/material/Button' {
	interface ButtonPropsVariantOverrides {
		primary: true;
		secondary: true;
	}
}

declare module '@mui/material/styles' {
	interface BreakpointOverrides {
		xs: false;
		xl2: true;
	}

	interface Palette {
		neutral: Palette['primary'];
	}

	interface PaletteOptions {
		neutral?: PaletteOptions['primary'];
	}

	interface PaletteColor {
		primary?: string;
		secondary?: string;
	}

	interface SimplePaletteColorOptions {
		primary?: string;
		secondary?: string;
	}
}

// em values. px equivalents assume 16px base font size
export const BREAKPOINTS = {
	sm: 40, // 640px
	md: 48, // 768px
	lg: 64, // 1024px
	xl: 80, // 1280px
	xl2: 96, // 1536px
} as const;

const theme = createTheme({
	palette: {
		primary: {
			main: 'hsl(0, 0%, 14%)',
		},
		secondary: {
			main: 'hsl(0, 0%, 9%)',
		},
		text: {
			primary: 'hsl(0, 0%, 88%)',
			secondary: 'hsl(40, 5%, 70%)',
			disabled: 'hsl(40, 5%, 70%, 50%)',
		},
		background: {
			paper: 'hsl(25, 20%, 12%, 20%)',
			default: 'hsl(18, 22%, 9%)',
		},
		divider: 'hsl(18, 17%, 12%)',
		neutral: {
			main: 'hsl(0, 5%, 22%)',
			primary: 'hsl(0, 5%, 28%)',
			secondary: 'hsl(0, 0%, 45%)',
		},
		success: {
			main: 'hsl(145, 50%, 32%)',
		},
		error: {
			main: 'hsl(357, 75%, 58%)',
		},
		warning: {
			main: 'hsl(36, 90%, 55%)',
		},
	},
	components: {
		MuiCssBaseline: {
			styleOverrides: {
				body: {
					backgroundImage: `url(${brownBackgroundTexture})`,
					backgroundRepeat: 'no-repeat',
					backgroundSize: 'cover',
				},
			},
		},
		MuiTextField: {
			styleOverrides: {
				root: ({ theme: t }) => {
					return {
						'& .MuiInputBase-root': {
							backgroundColor: 'hsl(0, 5%, 10%)',
							borderRadius: '0.5em',
							fontSize: '0.875rem',
							color: t.palette.text.secondary,
						},
						'& .MuiInputLabel-root': {
							fontSize: '0.875rem',
						},
						'& .MuiInputLabel-root.Mui-focused:not(.Mui-error)':
							{
								color: t.palette.text.primary,
							},
						'& .MuiOutlinedInput-notchedOutline': {
							borderColor: t.palette.neutral.main,
							transition: 'border-color 0.1s',
						},
						'& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline':
							{
								borderColor: 'hsl(0, 5%, 38%)',
							},
						'& .Mui-focused .MuiOutlinedInput-notchedOutline':
							{
								borderColor: 'hsl(0, 5%, 50%)',
								borderWidth: '1px',
							},
						'& .Mui-error .MuiOutlinedInput-notchedOutline': {
							borderColor: t.palette.error.main,
						},
						'& input::placeholder': {
							color: t.palette.text.secondary,
							opacity: 0.5,
						},
						'& .MuiSelect-icon': {
							color: t.palette.text.secondary,
						},
						'& .MuiInputAdornment-root svg': {
							fill: t.palette.text.secondary,
							width: '1.3em',
							height: '1.3em',
						},
					};
				},
			},
		},
		MuiMenu: {
			styleOverrides: {
				paper: ({ theme: t }) => {
					return {
						backgroundColor: t.palette.background.default,
						border: `2px solid ${t.palette.divider}`,
						color: t.palette.text.secondary,
						fontFamily: 'inherit',
					};
				},
				list: {
					padding: 0,
				},
			},
		},
		MuiMenuItem: {
			defaultProps: {
				disableRipple: true,
			},
			styleOverrides: {
				root: ({ theme: t }) => {
					return {
						display: 'flex',
						alignItems: 'center',
						gap: '0.65em',
						fontFamily: 'inherit',
						fontSize: '0.875rem',
						lineHeight: 1,
						color: t.palette.text.secondary,
						padding: '0.55em 0.9em',
						minHeight: 'unset',
						'& svg': {
							width: '1.2em',
							height: '1.2em',
							fill: t.palette.text.secondary,
							flexShrink: 0,
						},
						'&:hover': {
							backgroundColor: 'hsl(25, 15%, 18%)',
							color: t.palette.text.primary,
							'& svg': {
								fill: t.palette.text.primary,
							},
						},
						'&:active': {
							backgroundColor: 'hsl(25, 15%, 14%)',
						},
						'&.Mui-selected': {
							backgroundColor: 'hsl(25, 15%, 14%)',
							color: t.palette.text.primary,
						},
						'&.Mui-selected:hover, &.Mui-focusVisible, &.Mui-selected.Mui-focusVisible':
							{
								backgroundColor: 'hsl(25, 15%, 18%)',
								color: t.palette.text.primary,
							},
					};
				},
			},
		},
		MuiAutocomplete: {
			styleOverrides: {
				popupIndicator: ({ theme: t }) => {
					return {
						color: t.palette.text.secondary,
					};
				},
				paper: ({ theme: t }) => {
					return {
						backgroundColor: t.palette.background.default,
						border: `2px solid ${t.palette.divider}`,
						color: t.palette.text.secondary,
						fontFamily: 'inherit',
					};
				},
				listbox: ({ theme: t }) => {
					return {
						padding: 0,
						maxHeight: '20rem',
						'& .MuiAutocomplete-option': {
							fontFamily: 'inherit',
							fontSize: '0.875rem',
							lineHeight: 1,
							color: t.palette.text.secondary,
							padding: '0.55em 0.9em',
							minHeight: 'unset',
						},
						'& .MuiAutocomplete-option.Mui-focused': {
							backgroundColor: 'hsl(25, 15%, 18%)',
							color: t.palette.text.primary,
						},
						'& .MuiAutocomplete-option[aria-selected="true"]':
							{
								backgroundColor: 'hsl(25, 15%, 14%)',
								color: t.palette.text.primary,
							},
						'& .MuiAutocomplete-option[aria-selected="true"].Mui-focused':
							{
								backgroundColor: 'hsl(25, 15%, 18%)',
							},
						'& .MuiAutocomplete-option:active': {
							backgroundColor: 'hsl(25, 15%, 14%)',
						},
					};
				},
				noOptions: ({ theme: t }) => {
					return {
						fontFamily: 'inherit',
						fontSize: '0.875rem',
						lineHeight: 1,
						color: t.palette.text.secondary,
						padding: '0.85em 1em',
					};
				},
			},
		},
	},
	breakpoints: {
		values: BREAKPOINTS,
	},
});

export default theme;
