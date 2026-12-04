import React from 'react';
import { useQuery } from 'react-query';
import { clientAPI } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Chip,
} from '@mui/material';
import { Assignment, Schedule, Feedback, TrendingUp, Add, LocalShipping, ShoppingCart } from '@mui/icons-material';
import {
  LineChart,
  Line,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar,
} from 'recharts';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const ClientDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery('client-dashboard', clientAPI.getDashboard);

  if (isLoading) return <LoadingSpinner />;
  if (error) return <div>Error loading dashboard</div>;

  const dashboardData: any = data || {};
  const stats = [
    {
      title: 'Plastic Bags Received',
      value: dashboardData?.plastic_bags_received ?? dashboardData?.statistics?.plastic_bags_received ?? 0,
      icon: <Assignment />,
      color: '#2e7d32',
    },
    {
      title: 'Total Waste Bags',
      value: dashboardData?.total_waste_bags ?? dashboardData?.statistics?.total_waste_bags ?? 0,
      icon: <TrendingUp />,
      color: '#1976d2',
    },
    {
      title: 'Pending Pickup Requests',
      value: dashboardData?.pending_pickup_requests ?? dashboardData?.statistics?.pending_pickup_requests ?? 0,
      icon: <Schedule />,
      color: '#ed6c02',
    },
  ];

  const dailyWasteData = dashboardData?.waste_bags_overview?.daily ?? [];
  const monthlyWasteData = dashboardData?.waste_bags_overview?.monthly ?? [];
  const pickupDailyData = dashboardData?.pickup_requests_overview?.daily ?? [];
  const upcomingPickups = dashboardData?.pickup_requests_overview?.upcoming ?? [];
  const recentCompletedPickups = dashboardData?.pickup_requests_overview?.recent_completed ?? [];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Client Dashboard
      </Typography>

      <Grid container spacing={3}>
        {stats.map((s, i) => (
          <Grid item xs={12} sm={6} md={4} key={i}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <Box sx={{ backgroundColor: s.color, color: '#fff', borderRadius: '50%', p: 1, mr: 2 }}>{s.icon}</Box>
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
                <Button variant="contained" startIcon={<Add />} fullWidth onClick={() => navigate('/client/waste-bags')}>
                  Add Waste Bag
                </Button>
                <Button variant="outlined" startIcon={<Schedule />} fullWidth onClick={() => navigate('/client/pickup-requests')}>
                  Schedule Pickup
                </Button>
                <Button variant="contained" startIcon={<ShoppingCart />} fullWidth color="secondary" onClick={() => navigate('/ecommerce/products')}>
                  Browse Products
                </Button>
                <Button variant="outlined" startIcon={<ShoppingCart />} fullWidth onClick={() => navigate('/ecommerce/cart')}>
                  View Cart
                </Button>
                <Button variant="outlined" startIcon={<Feedback />} fullWidth onClick={() => navigate('/client/feedback')}>
                  Leave Feedback
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Waste Bags (Last 7 Days)
              </Typography>
              {dailyWasteData.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No waste bag data for the last 7 days.
                </Typography>
              ) : (
                <Box sx={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyWasteData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="total_quantity" stroke="#1976d2" name="Total Quantity" />
                      <Line type="monotone" dataKey="bags_count" stroke="#2e7d32" name="Bag Count" />
                    </LineChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Monthly Waste Bags
              </Typography>
              {monthlyWasteData.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No waste bag data recorded this year yet.
                </Typography>
              ) : (
                <Box sx={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyWasteData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="total_quantity" fill="#ed6c02" name="Quantity" />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Pickup Requests (Last 7 Days)
              </Typography>
              {pickupDailyData.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No pickup requests in the last week.
                </Typography>
              ) : (
                <Box sx={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pickupDailyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="total" fill="#1976d2" name="Total Requests" />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Upcoming Pickups
              </Typography>
              {upcomingPickups.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No upcoming pickups scheduled.
                </Typography>
              ) : (
                <List>
                  {upcomingPickups.map((pickup: any) => (
                    <React.Fragment key={pickup.id}>
                      <ListItem alignItems="flex-start">
                        <ListItemIcon>
                          <Schedule color="primary" />
                        </ListItemIcon>
                        <ListItemText
                          primary={`${pickup.requested_date} • ${pickup.preferred_time}`}
                          secondary={
                            <Typography component="span" variant="body2" color="text.secondary">
                              Status: {pickup.status}
                            </Typography>
                          }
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

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Pickup History
              </Typography>
              {recentCompletedPickups.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No completed pickups yet.
                </Typography>
              ) : (
                <List>
                  {recentCompletedPickups.map((pickup: any) => (
                    <ListItem key={pickup.id}>
                      <ListItemIcon>
                        <LocalShipping color="success" />
                      </ListItemIcon>
                      <ListItemText
                        primary={`${pickup.requested_date} • ${pickup.preferred_time}`}
                        secondary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="body2" color="text.secondary">
                              {pickup.notes || 'Pickup completed'}
                            </Typography>
                            <Chip label="Completed" color="success" size="small" />
                          </Box>
                        }
                      />
                    </ListItem>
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

export default ClientDashboard;
