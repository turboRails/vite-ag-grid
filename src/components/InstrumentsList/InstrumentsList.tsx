import React, { useState, useEffect, useRef } from 'react';
import { useGetInstrumentsQuery, usePostInstrumentsMutation, useDeleteInstrumentsMutation } from '../../api/rtkApi';
import { Box, CircularProgress, Button, Typography, Checkbox } from '@mui/material';

import { AgGridReact } from 'ag-grid-react';
import { ColDef, ICellRendererParams, CellValueChangedEvent, CellStyleFunc, GridApi } from 'ag-grid-community';
import { Instrument } from '../../../generated-api/models';

import clsx from 'clsx';
import './InstrumentsList.css';

interface InstrumentsListProps {
  page?: number;
  pageSize?: number;
}

// In px for each column from left to right
const COLUMN_WIDTHS: number[] = [300, 200, 150];

const InstrumentsList: React.FC<InstrumentsListProps> = ({ page = 1, pageSize = 10 }) => {
  const { data, isLoading, refetch, isFetching } = useGetInstrumentsQuery({
    page,
    page_size: pageSize,
  });

  const [postInstruments, { isLoading: isSaving }] = usePostInstrumentsMutation();
  const [deleteInstruments, { isLoading: isDeleting }] = useDeleteInstrumentsMutation();

  const [rowData, setRowData] = useState<Instrument[]>([]);
  const gridRef = useRef<GridApi<Instrument> | null>(null);

  // Update local state when data changes
  useEffect(() => {
    if (data?.data) {
      setRowData(data.data);
    }
  }, [data]);

  // Show spinner while fetching data or api failure
  if (isLoading || isFetching || !data) return <CircularProgress />;

  // Custom cell renderer for the excluded column
  const ExcludedCellRenderer = (props: ICellRendererParams) => {
    const handleToggle = () => {
      // Toggle only this specific row using object reference equality, since new rows may share empty ids
      setRowData((prevRowData) =>
        prevRowData.map((row) => (row === props.data ? { ...row, excluded: !row.excluded } : row))
      );
    };

    return (
      <Checkbox
        checked={props.data.excluded === true}
        key={props.data.id || props.rowIndex}
        id={props.data.id || props.rowIndex}
        onChange={handleToggle}
        size="small"
      />
    );
  };

  // Custom cell renderer for the name column to show placeholder
  const NameCellRenderer = (props: ICellRendererParams) => {
    if (!props.value || props.value === '') {
      return <span style={{ color: '#888', fontStyle: 'italic' }}>Enter instrument name...</span>;
    }
    return <span>{props.value}</span>;
  };

  const columnNames = Object.keys(data.data[0]) || [];
  const columnDefs: ColDef[] = [
    {
      checkboxSelection: true,
      headerCheckboxSelection: true,
      width: 50,
      pinned: 'left',
      lockPosition: true,
      suppressMenu: true,
      filter: false,
      sortable: false,
      resizable: false,
    },
    ...columnNames.map((key, index) => ({
      field: key,
      sortable: true,
      filter: true,
      resizable: true,
      width: COLUMN_WIDTHS[index] || 100,
      editable: key === 'name' || key === 'excluded',
      ...(key === 'excluded' && {
        cellRenderer: ExcludedCellRenderer,
        editable: true,
      }),
      ...(key === 'name' && {
        cellRenderer: NameCellRenderer,
      }),
      ...(key === 'id' && {
        editable: false,
        cellStyle: ((params) => {
          if (!params.value || params.value === '') {
            return { backgroundColor: '#000', opacity: 0.5 };
          }
          return null;
        }) as CellStyleFunc<Instrument>,
      }),
    })),
  ];

  const handleAddRow = () => {
    const newRow: Instrument = {
      id: '',
      name: '',
      excluded: false,
    };
    setRowData([...rowData, newRow]);
  };

  const handleSaveRows = async () => {
    try {
      // Filter out rows with empty names before saving
      const validRows = rowData.filter((row) => row.id === '');

      if (validRows.length === 0) {
        return;
      }

      console.error('Saving instruments:', validRows);

      await postInstruments({ data: validRows }).unwrap();

      // Refetch to get the updated data with IDs from the server
      refetch();
    } catch (error) {
      console.error('Failed to save instruments:', error);
    }
  };

  const handleCellValueChanged = (params: CellValueChangedEvent<Instrument>) => {
    // Update the row data when a cell is edited
    const field = params.colDef.field as keyof Instrument;
    const updatedRowData = rowData.map((row) => (row === params.data ? { ...row, [field]: params.newValue } : row));
    setRowData(updatedRowData);
  };

  const handleDeleteRows = async () => {
    if (!gridRef.current) return;

    const selectedRows = gridRef.current.getSelectedRows();

    if (selectedRows.length === 0) {
      return;
    }

    try {
      // Separate rows with IDs (need to be deleted from server) and rows without IDs (only local)
      const rowsWithIds = selectedRows.filter((row) => row.id && row.id.trim() !== '');
      const rowsWithoutIds = selectedRows.filter((row) => !row.id || row.id.trim() === '');

      // Delete from server if there are rows with IDs
      if (rowsWithIds.length > 0) {
        const idsToDelete = rowsWithIds.map((row) => row.id);
        await deleteInstruments({ ids: idsToDelete }).unwrap();
      }

      // Remove all selected rows from local state
      const updatedRowData = rowData.filter((row) => !selectedRows.includes(row));
      setRowData(updatedRowData);

      // Refetch to ensure data is in sync
      if (rowsWithIds.length > 0) {
        refetch();
      }
    } catch (error) {
      console.error('Failed to delete instruments:', error);
    }
  };

  return (
    <Box>
      <Box display="flex" alignItems="center" gap={2} mb={2}>
        <Typography variant="h5" className={clsx('instruments-list__title')}>
          Instruments
        </Typography>
        <Button variant="outlined" onClick={() => refetch()}>
          Refresh
        </Button>
      </Box>
      <Box display="flex" alignItems="center" gap={2} mb={2}>
        <Button variant="contained" onClick={handleAddRow}>
          Add Row
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={handleSaveRows}
          disabled={rowData.length === 0 || isSaving || rowData.some((row) => !row.name.trim())}
        >
          {isSaving ? 'Saving...' : 'Save Rows'}
        </Button>
        <Button variant="contained" color="error" onClick={handleDeleteRows} disabled={isDeleting}>
          {isDeleting ? 'Deleting...' : 'Delete Rows'}
        </Button>
      </Box>

      <div className="ag-theme-balham-dark" style={{ height: '80vh', width: '90%' }}>
        <AgGridReact<Instrument>
          rowData={rowData}
          columnDefs={columnDefs}
          rowSelection="multiple"
          suppressRowClickSelection={true}
          onCellValueChanged={handleCellValueChanged}
          onGridReady={(params) => {
            gridRef.current = params.api;
          }}
        />
      </div>
    </Box>
  );
};

export { InstrumentsList };
