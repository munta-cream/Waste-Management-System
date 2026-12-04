import React from 'react';
import { Box, Card, CardContent, Typography, Grid, Button } from '@mui/material';
import { Add, Inventory, TrendingUp, Assessment } from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { employeeAPI } from '../../services/api';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';

const ListerDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery('lister-dashboard', () => employeeAPI.getDashboard());

  if (isLoading) return <LoadingSpinner />;
  if (error) return <div>Error loading dashboard</div>;

  const dashboardData: any = data || {};
  const inventoryByArea =
    dashboardData?.inventory_by_area ||
    dashboardData?.modules?.lister?.inventory_by_area ||
    [];
  const wasteByType =
    dashboardData?.waste_by_type ||
    dashboardData?.modules?.lister?.waste_by_type ||
    [];
  const totalInventory =
    dashboardData?.total_inventory ||
    dashboardData?.modules?.lister?.total_inventory ||
    0;
  const processingRecords =
    dashboardData?.processing_records ||
    dashboardData?.modules?.lister?.processing_records ||
    0;

  const stats = [
    {
      title: 'Total Inventory (kg)',
      value: totalInventory,
      icon: <Inventory />,
      color: '#1976d2',
    },
    {
      title: 'Processing Records',
      value: processingRecords,
      icon: <TrendingUp />,
      color: '#2e7d32',
    },
    {
      title: 'Areas Managed',
      value: inventoryByArea.length,
      icon: <Assessment />,
      color: '#ed6c02',
    },
  ];

  const COLORS = ['#2e7d32', '#1976d2', '#ed6c02', '#7b1fa2'];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Lister Dashboard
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
                <Button variant="contained" startIcon={<Add />} fullWidth onClick={() => navigate('/employee/create-inventory')}>
                  Create Inventory Record
                </Button>
                <Button variant="outlined" startIcon={<Add />} fullWidth onClick={() => navigate('/employee/record-production')}>
                  Record Processing
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Waste Distribution by Type
              </Typography>
              {wasteByType.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No waste data available.
                </Typography>
              ) : (
                <Box sx={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={wasteByType}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={(entry: any) => `${entry.name}: ${entry.value}kg`}
                      >
                        {wasteByType.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Inventory by Area
              </Typography>
              {inventoryByArea.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No inventory data available.
                </Typography>
              ) : (
                <Box sx={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={inventoryByArea}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="area" />
                      <YAxis />
                      <RechartsTooltip />
                      <Legend />
                      <Bar dataKey="biodegradable" stackId="a" fill="#2e7d32" />
                      <Bar dataKey="non_biodegradable" stackId="a" fill="#1976d2" />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ListerDashboard;