import { ToastContainer } from '@Components/ToastContainer';
import { AppProviders } from '@Contexts/AppProviders';
import { useConnectivitySnackbar } from '@Hooks/useConnectivitySnackbar';
import { useHydrateStores } from '@Hooks/useHydrateStores';
import CssBaseline from '@mui/material/CssBaseline';
import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles';
import '@SharedStyles/App.css';
import theme from '@Theme/theme';

export const App = (): React.ReactElement => {
	useHydrateStores();
	useConnectivitySnackbar();

	return (
		<StyledEngineProvider injectFirst>
			<ThemeProvider theme={theme}>
				<CssBaseline />
				<ToastContainer />
				<AppProviders />
			</ThemeProvider>
		</StyledEngineProvider>
	);
};
