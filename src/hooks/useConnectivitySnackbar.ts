import { APP_MESSAGES } from '@Constants/messages';
import { Toast } from '@Utils/toast';
import { useMountEffect } from './useMountEffect';

const connectivitySnackbarId = 'connectivity';
const backOnlineDurationMs = 4000;

const showOfflineSnackbar = (): void => {
	Toast.snackbar({
		id: connectivitySnackbarId,
		message: APP_MESSAGES.OFFLINE,
		duration: Infinity,
	});
};

const showBackOnlineSnackbar = (): void => {
	Toast.snackbar({
		id: connectivitySnackbarId,
		message: APP_MESSAGES.BACK_ONLINE,
		duration: backOnlineDurationMs,
	});
};

/**
 * Shows a persistent snackbar while the browser is offline, so users
 * know they are running the version cached by the service worker,
 * and briefly confirms when the connection comes back.
 */
export const useConnectivitySnackbar = (): void => {
	useMountEffect(() => {
		if (!navigator.onLine) {
			showOfflineSnackbar();
		}

		window.addEventListener('offline', showOfflineSnackbar);
		window.addEventListener('online', showBackOnlineSnackbar);

		return () => {
			window.removeEventListener('offline', showOfflineSnackbar);
			window.removeEventListener('online', showBackOnlineSnackbar);
		};
	});
};
