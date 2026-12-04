import React from 'react';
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
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import {
  ShoppingCart,
  Inventory,
  TrendingUp,
  Star,
  Add,
  Visibility,
  Edit,
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { ecommerceAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const EcommerceDashboard: React.FC = () => {
  const { data: dashboardRes, isLoading, error } = useQuery(
    'ecommerceDashboard',
    ecommerceAPI.getDashboard
  );

  // API already returns JSON, no need to access `.data`
  const dashboardData: any = dashboardRes || {};

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom color="error">
          Error loading dashboard
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {error instanceof Error ? error.message : 'Failed to load e-commerce dashboard data'}
        </Typography>
      </Box>
    );
  }

  const stats = [
    {
      title: 'Total Products',
      value: String(dashboardData?.statistics?.total_products ?? 0),
      icon: <Inventory />,
      color: '#2e7d32',
    },
    {
      title: 'Active Orders',
      value: String(dashboardData?.statistics?.active_orders ?? 0),
      icon: <ShoppingCart />,
      color: '#1976d2',
    },
    {
      title: 'Total Revenue',
      value: `$${dashboardData?.statistics?.total_revenue ?? 0}`,
      icon: <TrendingUp />,
      color: '#ed6c02',
    },
    {
      title: 'Customer Reviews',
      value: '4.8/5',
      icon: <Star />,
      color: '#9c27b0',
    },
  ];

  // Safely extract arrays and ensure they're always arrays
  const recentOrdersRaw = Array.isArray(dashboardData?.recent_orders) 
    ? dashboardData.recent_orders 
    : [];
  const recentOrders: Array<{ id: string | number; customer: string; product: string; amount: string; status: string }> = 
    recentOrdersRaw.map((o: any) => ({
      id: o?.order_number || o?.id || 'N/A',
      customer: o?.customer_name || 'Unknown',
      product: (o?.items?.[0]?.product_name) || '—',
      amount: `$${o?.total_amount ?? 0}`,
      status: o?.status || 'pending',
    }));

  const topProductsRaw = Array.isArray(dashboardData?.top_products) 
    ? dashboardData.top_products 
    : [];
  const topProducts: Array<{ name: string; sales: number; revenue: string }> = 
    topProductsRaw.map((p: any) => ({
      name: p?.name || 'Unknown Product',
      sales: p?.total_orders ?? 0,
      revenue: '$—',
    }));

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        E-commerce Dashboard
      </Typography>
      
      <Grid container spacing={3}>
        {/* Statistics Cards */}
        {stats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <Box
                    sx={{
                      backgroundColor: stat.color,
                      color: 'white',
                      borderRadius: '50%',
                      p: 1,
                      mr: 2,
                    }}
                  >
                    {stat.icon}
                  </Box>
                  <Typography variant="h6">{stat.title}</Typography>
                </Box>
                <Typography variant="h4" color="primary">
                  {stat.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}

        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" flexDirection="column" gap={2}>
                <Button
                  variant="contained"
                  startIcon={<Add />}
                  fullWidth
                  onClick={() => {/* Navigate to add product */}}
                >
                  Add Product
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Inventory />}
                  fullWidth
                  onClick={() => {/* Navigate to inventory */}}
                >
                  Manage Inventory
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<ShoppingCart />}
                  fullWidth
                  onClick={() => {/* Navigate to orders */}}
                >
                  View Orders
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Orders */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Orders
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Order ID</TableCell>
                      <TableCell>Customer</TableCell>
                      <TableCell>Amount</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentOrders.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} align="center">
                          <Typography variant="body2" color="text.secondary">
                            No recent orders
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      recentOrders.map((order) => (
                        <TableRow key={order.id}>
                          <TableCell>{order.id}</TableCell>
                          <TableCell>{order.customer}</TableCell>
                          <TableCell>{order.amount}</TableCell>
                          <TableCell>
                            <Chip 
                              label={order.status} 
                              color={
                                order.status === 'delivered' ? 'success' : 
                                order.status === 'shipped' ? 'info' : 'warning'
                              } 
                              size="small" 
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Top Products */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Top Products
              </Typography>
              <List>
                {topProducts.length === 0 ? (
                  <ListItem>
                    <ListItemText
                      primary="No products available"
                      secondary="No top products data available"
                    />
                  </ListItem>
                ) : (
                  topProducts.map((product, index: number) => (
                    <ListItem key={index}>
                      <ListItemIcon>
                        <TrendingUp color="primary" />
                      </ListItemIcon>
                      <ListItemText
                        primary={product.name}
                        secondary={`${product.sales} sales • ${product.revenue} revenue`}
                      />
                    </ListItem>
                  ))
                )}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Inventory Status */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Inventory Status
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="success.main">
                      85%
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      In Stock
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h4" color="warning.main">
                      15%
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Low Stock
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Product Management */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Product Management
              </Typography>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Product Name</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Price</TableCell>
                      <TableCell>Stock</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    <TableRow>
                      <TableCell>Organic Fertilizer</TableCell>
                      <TableCell>Fertilizer</TableCell>
                      <TableCell>$30.00</TableCell>
                      <TableCell>45 kg</TableCell>
                      <TableCell>
                        <Chip label="Available" color="success" size="small" />
                      </TableCell>
                      <TableCell>
                        <Button size="small" startIcon={<Visibility />}>View</Button>
                        <Button size="small" startIcon={<Edit />}>Edit</Button>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Biogas Cylinder</TableCell>
                      <TableCell>Biogas</TableCell>
                      <TableCell>$120.00</TableCell>
                      <TableCell>8 units</TableCell>
                      <TableCell>
                        <Chip label="Available" color="success" size="small" />
                      </TableCell>
                      <TableCell>
                        <Button size="small" startIcon={<Visibility />}>View</Button>
                        <Button size="small" startIcon={<Edit />}>Edit</Button>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell>Compost Mix</TableCell>
                      <TableCell>Fertilizer</TableCell>
                      <TableCell>$35.00</TableCell>
                      <TableCell>2 kg</TableCell>
                      <TableCell>
                        <Chip label="Low Stock" color="warning" size="small" />
                      </TableCell>
                      <TableCell>
                        <Button size="small" startIcon={<Visibility />}>View</Button>
                        <Button size="small" startIcon={<Edit />}>Edit</Button>
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default EcommerceDashboard;
