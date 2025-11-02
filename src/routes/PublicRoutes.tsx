import { Navigate } from 'react-router-dom';
import { PublicLayout } from '@/layout';
import { InstrumentsList } from '@/components/InstrumentsList/InstrumentsList';

import { AgGridSample } from '@/components';
const PUBLIC_ROUTES = [
  {
    element: <PublicLayout />, // Layout as parent/wrapper component for all routes
    children: [
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
      {
        path: '/',
        element: <InstrumentsList />,
      },
      {
        path: '/ag-grid',
        element: <AgGridSample />,
      },
    ],
  },
];

export default PUBLIC_ROUTES;
