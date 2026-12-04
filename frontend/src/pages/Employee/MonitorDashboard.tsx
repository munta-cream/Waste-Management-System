import React from 'react';
import { Box, Card, CardContent, Typography, Grid, Button, List, ListItem, ListItemText, Divider } from '@mui/material';
import { Add, Bolt, ShoppingCart, LocalFlorist } from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { employeeAPI } from '../../services/api';

const MonitorDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery('monitor-dashboard', () => employeeAPI.getDashboard());

  if (isLoading) return <LoadingSpinner />;
  if (error) return <div>Error loading dashboard</div>;

  const dashboardData: any = data || {};
  const biogasProduction =
    dashboardData?.biogas_production ||
    dashboardData?.modules?.monitor?.biogas_summary?.reduce(
      (sum: number, item: any) => sum + (item.total_volume || 0),
      0
    ) ||
    0;
  const fertilizerProduction =
    dashboardData?.fertilizer_production ||
    dashboardData?.modules?.monitor?.fertilizer_summary?.reduce(
      (sum: number, item: any) => sum + (item.total_quantity || 0),
      0
    ) ||
    0;
  const ecommerceProducts =
    dashboardData?.ecommerce_products ||
    dashboardData?.modules?.monitor?.products ||
    [];

  const stats = [
    {
      title: 'Biogas Produced (kWh)',
      value: biogasProduction,
      icon: <Bolt />,
      color: '#ed6c02',
    },
    {
      title: 'Fertilizer Produced (kg)',
      value: fertilizerProduction,
      icon: <LocalFlorist />,
      color: '#2e7d32',
    },
    {
      title: 'E-commerce Products',
      value: ecommerceProducts.length,
      icon: <ShoppingCart />,
      color: '#1976d2',
    },
  ];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Monitor Dashboard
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
                <Button variant="contained" startIcon={<Add />} fullWidth onClick={() => navigate('/employee/create-biogas')}>
                  Record Biogas Production
                </Button>
                <Button variant="contained" startIcon={<Add />} fullWidth onClick={() => navigate('/employee/create-fertilizer')}>
                  Record Fertilizer Production
                </Button>
                <Button variant="outlined" startIcon={<ShoppingCart />} fullWidth onClick={() => navigate('/admin/ecommerce/products')}>
                  Manage Products
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                E-commerce Products
              </Typography>
              {ecommerceProducts.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No products created yet.
                </Typography>
              ) : (
                <List>
                  {ecommerceProducts.map((product: any) => (
                    <React.Fragment key={product.id}>
                      <ListItem>
                        <ListItemText
                          primary={product.name}
                          secondary={`Price: ${product.price} | Stock: ${product.stock}`}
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

export default MonitorDashboard;