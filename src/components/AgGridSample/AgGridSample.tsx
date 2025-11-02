import React, { useMemo, useState, useCallback } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { ColDef, GridReadyEvent } from 'ag-grid-community';
import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-balham.css';

// /data/repos/py/DR/frontend/src/components/AgGridSample.tsx

const AgGridSample: React.FC = () => {
  // Column definitions (these create the standard header row)
  const columnDefs = useMemo<ColDef[]>(
    () => [
      { field: 'id', headerName: 'ID', width: 90 },
      { field: 'name', headerName: 'Name', flex: 1 },
      { field: 'email', headerName: 'Email', flex: 1.5 },
      { field: 'role', headerName: 'Role', width: 140 },
    ],
    []
  );

  // Some sample rows
  const [rowData] = useState([
    { id: 1, name: 'Alice Johnson', email: 'alice@example.com', role: 'Admin' },
    { id: 2, name: 'Bob Smith', email: 'bob@example.com', role: 'Editor' },
    { id: 3, name: 'Carla Diaz', email: 'carla@example.com', role: 'Viewer' },
    { id: 4, name: 'Dan Lee', email: 'dan@example.com', role: 'Editor' },
    { id: 5, name: 'Eve Wong', email: 'eve@example.com', role: 'Admin' },
  ]);

  // Optional: a pinned top row that acts like an extra header/info row
  const [pinnedTopRowData] = useState([
    {
      id: 'HEADER',
      name: 'All users (sample)',
      email: 'contact@company.com',
      role: 'roles summary',
    },
  ]);

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      minWidth: 80,
    }),
    []
  );

  const onGridReady = useCallback((params: GridReadyEvent) => {
    // Resize columns to fit available width on first render
    params.api.sizeColumnsToFit();
  }, []);

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <div className="ag-theme-balham" style={{ height: 420, width: '100%', boxSizing: 'border-box' }}>
        <AgGridReact
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          rowData={rowData}
          pinnedTopRowData={pinnedTopRowData}
          rowSelection="single"
          onGridReady={onGridReady}
        />
      </div>
    </div>
  );
};

export { AgGridSample };
