import { ThemeProvider } from '@/theme';
import { ErrorBoundary } from '@/components';
import Routes from '@/routes';
import { Provider } from 'react-redux';
import { store } from './store';

/**
 * Root Application Component
 * @component MainApp
 */
const MainApp = () => {
  return (
    <ErrorBoundary name="App">
      <Provider store={store}>
        <ThemeProvider>
          <Routes />
        </ThemeProvider>
      </Provider>
    </ErrorBoundary>
  );
};

export default MainApp;
