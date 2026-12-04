import React from 'react';
import { Box, Typography, Card, CardContent, Button, Grid, Chip } from '@mui/material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { employeeAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const Attendance: React.FC = () => {
  const qc = useQueryClient();
  const { data: res, isLoading, error } = useQuery('employee-attendance', employeeAPI.getAttendance);

  // Safely extract array from response
  const items = React.useMemo(() => {
    if (!res || typeof res !== 'object') return [];
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data.results)) return res.data.results;
    return [];
  }, [res]);

  const checkIn = useMutation(() => employeeAPI.checkIn(), { onSuccess: () => qc.invalidateQueries('employee-attendance') });
  const checkOut = useMutation(() => employeeAPI.checkOut(), { onSuccess: () => qc.invalidateQueries('employee-attendance') });

  if (isLoading) return <LoadingSpinner />;
  if (error) return <Typography color="error">Error loading attendance</Typography>;

  return (
    <Box>
      <Typography variant="h5" mb={2}>Attendance</Typography>
      <Box display="flex" gap={2} mb={2}>
        <Button variant="contained" onClick={() => checkIn.mutate()} disabled={checkIn.isLoading}>Check In</Button>
        <Button variant="outlined" onClick={() => checkOut.mutate()} disabled={checkOut.isLoading}>Check Out</Button>
      </Box>

      {items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">No attendance records found</Typography>
      ) : (
        <Grid container spacing={2}>
          {items.map((it: any, idx: number) => (
          <Grid item xs={12} md={6} key={idx}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1">{it.date}</Typography>
                <Typography variant="body2">In: {it.check_in || '—'} • Out: {it.check_out || '—'}</Typography>
                {it.hours_worked && <Typography variant="body2">Hours: {it.hours_worked}</Typography>}
                <Box mt={1}><Chip label={it.is_present ? 'Present' : 'Absent'} color={it.is_present ? 'success' : 'default'} size="small" /></Box>
              </CardContent>
            </Card>
          </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default Attendance;
