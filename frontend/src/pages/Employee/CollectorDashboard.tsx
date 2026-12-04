import React from 'react';
import { Box, Card, CardContent, Typography, Grid, Button, List, ListItem, ListItemText, Divider, Badge } from '@mui/material';
import { Schedule, CheckCircle, LocationOn } from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { employeeAPI } from '../../services/api';

const CollectorDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery('collector-dashboard', () => employeeAPI.getDashboard());

  if (isLoading) return <LoadingSpinner />;
  if (error) return <div>Error loading dashboard</div>;

  const dashboardData: any = data || {};
  const pendingPickups =
    dashboardData?.pending_pickups ||
    dashboardData?.modules?.collector?.pending_pickups ||
    [];
  const completedToday =
    dashboardData?.completed_today ||
    dashboardData?.modules?.collector?.completed_today ||
    0;
  const assignedArea =
    dashboardData?.assigned_area ||
    dashboardData?.modules?.collector?.assigned_area ||
    'N/A';

  const stats = [
    {
      title: 'Pending Pickups',
      value: pendingPickups.length,
      icon: <Schedule />,
      color: '#ed6c02',
    },
    {
      title: 'Completed Today',
      value: completedToday,
      icon: <CheckCircle />,
      color: '#2e7d32',
    },
    {
      title: 'Assigned Area',
      value: assignedArea,
      icon: <LocationOn />,
      color: '#1976d2',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Collector Dashboard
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

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Pending Pickup Requests
              </Typography>
              {pendingPickups.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No pending pickups in your area.
                </Typography>
              ) : (
                <List>
                  {pendingPickups.map((pickup: any) => (
                    <React.Fragment key={pickup.id}>
                      <ListItem>
                        <ListItemText
                          primary={`${pickup.client_name} - ${pickup.address}`}
                          secondary={`Requested: ${pickup.requested_date} | Time: ${pickup.preferred_time}`}
                        />
                        <Button
                          variant="contained"
                          size="small"
                          onClick={() => navigate(`/employee/complete-pickup/${pickup.id}`)}
                        >
                          Complete
                        </Button>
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

export default CollectorDashboard;