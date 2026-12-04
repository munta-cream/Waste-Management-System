import React from 'react';
import { Box, Typography, Card, CardContent, Grid, Chip } from '@mui/material';
import { useQuery } from 'react-query';
import { employeeAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const Shifts: React.FC = () => {
  const { data, isLoading, error } = useQuery('employee-dashboard', () => employeeAPI.getDashboard());
  const dashboardData: any = data || {};

  // Safely extract array from response
  const items = React.useMemo(() => {
    if (!dashboardData?.data) return [];
    if (Array.isArray(dashboardData.data)) return dashboardData.data;
    if (Array.isArray(dashboardData.data.results)) return dashboardData.data.results;
    return [];
  }, [dashboardData]);

  if (isLoading) return <LoadingSpinner />;
  if (error) return <Typography color="error">Error loading shifts</Typography>;

  return (
    <Box>
      <Typography variant="h5" mb={2}>My Shifts</Typography>
      {items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">No shifts found</Typography>
      ) : (
        <Grid container spacing={2}>
          {items.map((it: any, idx: number) => (
          <Grid item xs={12} md={6} key={idx}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1">{it.shift_type} • {it.date}</Typography>
                <Typography variant="body2">{it.start_time} - {it.end_time}</Typography>
                <Box mt={1}>
                  <Chip label={it.is_completed ? 'Completed' : 'Scheduled'} color={it.is_completed ? 'success' : 'default'} size="small" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default Shifts;
