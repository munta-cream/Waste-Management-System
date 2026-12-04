import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  Alert,
} from '@mui/material';
import { Visibility, ShoppingBag } from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { ecommerceAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const Orders: React.FC = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery('ecommerce-orders', async () => {
    const res = await ecommerceAPI.getOrders();
    return Array.isArray(res?.data) ? res.data : res?.data?.results || [];
  });

  if (isLoading) return <LoadingSpinner />;
  if (error) return <Alert severity="error">Error loading orders</Alert>;

  const orders = data || [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'confirmed':
        return 'info';
      case 'processing':
        return 'primary';
      case 'shipped':
        return 'secondary';
      case 'delivered':
        return 'success';
      case 'cancelled':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">My Orders</Typography>
        <Button
          variant="outlined"
          startIcon={<ShoppingBag />}
          onClick={() => navigate('/ecommerce/products')}
        >
          Continue Shopping
        </Button>
      </Box>

      {orders.length === 0 ? (
        <Card>
          <CardContent>
            <Alert severity="info">You haven't placed any orders yet.</Alert>
            <Button
              variant="contained"
              startIcon={<ShoppingBag />}
              onClick={() => navigate('/ecommerce/products')}
              sx={{ mt: 2 }}
            >
              Browse Products
            </Button>
          </CardContent>
        </Card>
      ) : (
        <TableContainer component={Card}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Order Number</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Total Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Payment Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((order: any) => (
                <TableRow key={order.id}>
                  <TableCell>{order.order_number}</TableCell>
                  <TableCell>{new Date(order.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>${order.total_amount}</TableCell>
                  <TableCell>
                    <Chip label={order.status} color={getStatusColor(order.status) as any} size="small" />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={order.payment_status}
                      color={order.payment_status === 'paid' ? 'success' : 'warning'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      startIcon={<Visibility />}
                      onClick={() => navigate(`/ecommerce/orders/${order.id}`)}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
};

export default Orders;

