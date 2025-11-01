import React from 'react';
import { useGetInstrumentsQuery } from '../api/rtkApi';
import { Box, CircularProgress, List, ListItem, ListItemText, Button, Typography } from '@mui/material';
import clsx from 'clsx';
import './InstrumentsList.css';

interface InstrumentsListProps {
  page?: number;
  pageSize?: number;
}

const InstrumentsList: React.FC<InstrumentsListProps> = ({ page = 1, pageSize = 10 }) => {
  const { data, isLoading, refetch, isFetching } = useGetInstrumentsQuery({
    page,
    page_size: pageSize,
  });

  return (
    <Box>
      <Box display="flex" alignItems="center" mb={2}>
        <Typography variant="h5" className={clsx('instruments-list__title')}>
          Instruments
        </Typography>
        <Button
          variant="outlined"
          onClick={() => refetch()}
          disabled={isFetching}
          className={clsx('instruments-list__refresh-btn')}
        >
          {isFetching ? 'Refreshing...' : 'Refresh'}
        </Button>
      </Box>
      {isLoading && <CircularProgress />}
      {!isLoading && (
        <List>
          {data?.data.map((inst) => (
            <ListItem key={inst.id} className={clsx('instruments-list__item')}>
              <ListItemText primary={inst.name} secondary={`Excluded: ${inst.excluded}`} />
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
};

export default InstrumentsList;
