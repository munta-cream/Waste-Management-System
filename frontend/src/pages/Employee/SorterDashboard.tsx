import React from 'react';
import { Box, Card, CardContent, Typography, Grid, Button, List, ListItem, ListItemText, Divider } from '@mui/material';
import { Assignment, Add, TrendingUp } from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { employeeAPI } from '../../services/api';

const SorterDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery('sorter-dashboard', () => employeeAPI.getDashboard());

  if (isLoading) return <LoadingSpinner />;
  if (error) return <div>Error loading dashboard</div>;

  const dashboardData: any = data || {};
  const collectionRecords =
    dashboardData?.collection_records ||
    dashboardData?.modules?.sorter?.pending_collections ||
    [];
  const sortedToday =
    dashboardData?.sorted_today ||
    dashboardData?.modules?.sorter?.sorted_today ||
    0;
  const pendingSorting =
    dashboardData?.pending_sorting ||
    dashboardData?.modules?.sorter?.pending_count ||
    0;

  const stats = [
    {
      title: 'Pending Collections to Sort',
      value: pendingSorting,
      icon: <Assignment />,
      color: '#ed6c02',
    },
    {
      title: 'Sorted Today',
      value: sortedToday,
      icon: <TrendingUp />,
      color: '#2e7d32',
    },
    {
      title: 'Total Collections',
      value: collectionRecords.length,
      icon: <Assignment />,
      color: '#1976d2',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Sorter Dashboard
      </Typography>

      <Grid container spacing={3}>
        {stats.map((s, i) => (
          <Grid item xs={12} sm={6} md={4} key={i}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <Box sx={{ backgroundColor: s.color, color: '#fff', borderRadius: '50%', p: 1, mr: 2 }}>
                    {s.icon}
                  </Box>
                  <Typography variant="h6">{s.title}</Typography>
                </Box>
                <Typography variant="h3" color="primary">
                  {s.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" flexDirection="column" gap={2}>
                <Button variant="contained" startIcon={<Add />} fullWidth onClick={() => navigate('/employee/create-sorting')}>
                  Create Sorting Record
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Collection Records to Sort
              </Typography>
              {collectionRecords.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No collections pending sorting.
                </Typography>
              ) : (
                <List>
                  {collectionRecords.map((record: any) => (
                    <React.Fragment key={record.id}>
                      <ListItem>
                        <ListItemText
                          primary={`Client: ${record.client_name}`}
                          secondary={`Collected: ${record.collection_date} | Bags: ${record.bag_count}`}
                        />
                      </ListItem>
                      <Divider component="li" />
                    </React.Fragment>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SorterDashboard;