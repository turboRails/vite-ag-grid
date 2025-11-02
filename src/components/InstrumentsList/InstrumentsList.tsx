import React, { useState, useEffect, useRef } from 'react';
import { useGetInstrumentsQuery, usePostInstrumentsMutation, useDeleteInstrumentsMutation } from '../../api/rtkApi';
import { Box, CircularProgress, Button, Typography, Checkbox, Alert } from '@mui/material';

import { AgGridReact } from 'ag-grid-react';
import {
  ColDef,
  ICellRendererParams,
  CellValueChangedEvent,
  CellStyleFunc,
  GridApi,
  ValueFormatterParams,
  CellClassParams,
  ValueSetterParams,
} from 'ag-grid-community';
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
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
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
      // Toggle using stable id when available, fall back to object identity.
      const rowId = (props.data as Instrument & { id?: string })?.id;
      setRowData((prevRowData) =>
        prevRowData.map((row) =>
          rowId && row.id
            ? row.id === rowId
              ? { ...row, excluded: !row.excluded }
              : row
            : row === props.data
              ? { ...row, excluded: !row.excluded }
              : row
        )
      );
    };

    return (
      <Checkbox
        checked={props.data.excluded === true}
        key={String((props.data as unknown as { id?: string }).id ?? props.rowIndex)}
        id={String((props.data as unknown as { id?: string }).id ?? props.rowIndex)}
        onChange={handleToggle}
        size="small"
        aria-label={`Exclude instrument ${(props.data as unknown as { name?: string }).name || 'unknown'}`}
        aria-checked={props.data.excluded === true}
      />
    );
  };

  // Custom cell renderer for the name column: show placeholder when not editing,
  // and render a plain <input> when the cell is in edit mode. Input updates React state
  // on blur and on Enter/Tab so placeholder is never part of the underlying value.
  const NameCellRenderer = (props: ICellRendererParams) => {
    const { value } = props;

    // helper to determine whether this cell is currently being edited
    const isEditing = (() => {
      try {
        const editing = (props.api.getEditingCells?.() ?? []) as Array<{
          rowIndex: number;
          column?: { getId?: () => string };
        }>;
        if (!props.column) return false;
        const colId = props.column.getId ? props.column.getId() : undefined;
        return editing.some(
          (ec) => ec.rowIndex === props.rowIndex && ec.column && ec.column.getId && ec.column.getId() === colId
        );
      } catch (e) {
        return false;
      }
    })();

    if (isEditing) {
      // render a plain input. We use defaultValue so ag-Grid's editor lifecycle isn't duplicated,
      // but we update React state directly on blur/Enter/Tab to ensure rowData is in sync.
      return (
        <input
          defaultValue={value ?? ''}
          autoFocus
          style={{
            width: '100%',
            boxSizing: 'border-box',
            background: 'transparent',
            border: 'none',
            color: 'inherit',
          }}
          onBlur={(e) => {
            const newVal = e.target.value;
            const trimmed = typeof newVal === 'string' ? newVal.trim() : newVal;
            // update component state
            setRowData((prev) => {
              const copy = [...prev];
              const nodeData = props.node?.data as Instrument | undefined;
              const id = nodeData?.id;
              if (id) {
                const idx = copy.findIndex((r) => r.id === id);
                if (idx !== -1) {
                  copy[idx] = { ...copy[idx], name: trimmed } as Instrument;
                  return copy;
                }
              }
              if (nodeData) {
                const refIdx = copy.indexOf(nodeData as Instrument);
                if (refIdx !== -1) {
                  copy[refIdx] = { ...copy[refIdx], name: trimmed } as Instrument;
                  return copy;
                }
              }
              return copy;
            });
            try {
              props.api.stopEditing?.();
            } catch (e) {
              // ignore
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Tab') {
              // blur will trigger save
              (e.target as HTMLInputElement).blur();
            }
          }}
        />
      );
    }

    if (!value || String(value).trim() === '') {
      return <span className="ag-cell--placeholder">Enter instrument name...</span>;
    }
    return <span>{value}</span>;
  };

  // Derive column names safely (union of keys across all rows) when available
  const columnNames =
    (data?.data && data.data.length > 0 && Array.from(new Set(data.data.flatMap((r) => Object.keys(r))))) || [];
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
      // make name and excluded editable; name uses default editor, excluded uses custom renderer
      editable: key === 'name' || key === 'excluded',
      ...(key === 'excluded' && {
        cellRenderer: ExcludedCellRenderer,
        editable: true,
      }),
      ...(key === 'name' && {
        cellRenderer: NameCellRenderer,
        editable: true,
        valueSetter: (params: ValueSetterParams<Instrument>) => {
          const newValue = params.newValue;
          const trimmed = typeof newValue === 'string' ? newValue.trim() : newValue;
          setRowData((prev) => {
            const copy = [...prev];
            const nodeData = params.node?.data as Instrument | undefined;
            const id = nodeData?.id;
            if (id) {
              const idx = copy.findIndex((r) => r.id === id);
              if (idx !== -1) {
                copy[idx] = { ...copy[idx], name: trimmed } as Instrument;
                return copy;
              }
            }
            if (nodeData) {
              const refIdx = copy.indexOf(nodeData as Instrument);
              if (refIdx !== -1) {
                copy[refIdx] = { ...copy[refIdx], name: trimmed } as Instrument;
                return copy;
              }
            }
            return copy;
          });
          return true;
        },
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
    setRowData((prev) => {
      const newIndex = prev.length;
      const newArr = [...prev, newRow];
      // start editing the name cell for the new row after state updates and grid renders
      setTimeout(() => {
        const api = gridRef.current as unknown as {
          startEditingCell?: (params: { rowIndex: number; colKey: string }) => void;
          ensureIndexVisible?: (index: number) => void;
        } | null;
        if (api && typeof api.startEditingCell === 'function') {
          try {
            api.ensureIndexVisible?.(newIndex);
            api.startEditingCell({ rowIndex: newIndex, colKey: 'name' });
          } catch (e) {
            // ignore if grid not ready
          }
        }
      }, 0);
      return newArr;
    });
  };

  const handleSaveRows = async () => {
    try {
      setSaveError(null);
      const validRows = rowData.filter((row) => row.name.trim() !== '');

      if (validRows.length === 0) {
        setSaveError('Please add at least one instrument with a name before saving.');
        return;
      }
      await postInstruments({ data: validRows }).unwrap();

      // Refetch to get the updated data with IDs from the server
      refetch();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save instruments';
      setSaveError(message);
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
      setDeleteError(null);
      // Separate rows with IDs (need to be deleted from server) and rows without IDs (only local)
      const rowsWithIds = selectedRows.filter((row) => row.id && row.id.trim() !== '');

      // Delete from server if there are rows with IDs
      if (rowsWithIds.length > 0) {
        const idsToDelete = rowsWithIds.map((row) => row.id);
        await deleteInstruments({ ids: idsToDelete }).unwrap();
      }

      // Build sets for removal: ids and references for rows without ids
      const idsToRemove = new Set(rowsWithIds.map((r) => r.id));
      const selectedNoId = selectedRows.filter((r) => !r.id);

      const updatedRowData = rowData.filter((row) => {
        if (row.id && idsToRemove.has(row.id)) return false;
        // remove by reference for rows without server IDs
        if (selectedNoId.length > 0 && selectedNoId.includes(row)) return false;
        return true;
      });
      setRowData(updatedRowData);

      // Refetch to ensure data is in sync for server-side deletions
      if (rowsWithIds.length > 0) {
        refetch();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete instruments';
      setDeleteError(message);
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

      {saveError && (
        <Alert severity="error" onClose={() => setSaveError(null)} sx={{ mb: 2 }}>
          {saveError}
        </Alert>
      )}
      {deleteError && (
        <Alert severity="error" onClose={() => setDeleteError(null)} sx={{ mb: 2 }}>
          {deleteError}
        </Alert>
      )}

      <Box display="flex" alignItems="center" gap={2} mb={2}>
        <Button variant="contained" onClick={handleAddRow}>
          Add Row
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={handleSaveRows}
          disabled={rowData.length === 0 || isSaving || rowData.some((row) => !row.name.trim())}
          title={rowData.some((row) => !row.name.trim()) ? 'All instruments must have a name' : ''}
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
