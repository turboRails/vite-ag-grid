import { useCallback, useState } from 'react';
import { RouterProvider, createBrowserRouter } from 'react-router-dom';
import { IS_DEBUG } from '@/config';
import { AppLoading } from '@/components';
import PUBLIC_ROUTES from './PublicRoutes';

const routesPublic = createBrowserRouter(PUBLIC_ROUTES);

/**
 * Renders routes depending on Authenticated or Anonymous users
 * @component Routes
 */
const Routes = () => {
  const [loading, setLoading] = useState(false); // True until the AuthWatchdog tells us if user is authenticated or not
  const [refreshCount, setRefreshCount] = useState(0);
  const isAuthenticated = true; // TODO: Replace with real auth check

  const afterLogin = useCallback(() => {
    setRefreshCount((old) => old + 1); // Force re-render
    setLoading(false);
  }, []);

  const afterLogout = useCallback(() => {
    setRefreshCount((old) => old + 1); // Force re-render
    setLoading(false);
  }, []);

  if (loading) {
    return <AppLoading />; // Show loading spinner until we know if user is authenticated or not
  }

  IS_DEBUG && console.log('Re-render <Routes/>', { isAuthenticated, refresh: refreshCount });

  return <RouterProvider router={routesPublic} />;
};
export default Routes;
