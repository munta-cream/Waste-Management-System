import React from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { ecommerceAPI } from '../../services/api';
import {
  Box,
  Button,
  Typography,
  IconButton,
  Card,
  CardContent,
  Alert,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Divider,
} from '@mui/material';
import { Remove, Add, ShoppingCart, Delete, ArrowForward } from '@mui/icons-material';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { useNavigate } from 'react-router-dom';

const Cart: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: cartRaw, isLoading } = useQuery('ecommerce-cart', async () => {
    const res = await ecommerceAPI.getCart();
    return res || {};
  });

  const cart: any = cartRaw || {};

  const removeFromCartMutation = useMutation(
    async (productId: number) => {
      return await ecommerceAPI.removeFromCart({ product_id: productId });
    },
    { onSuccess: () => queryClient.invalidateQueries('ecommerce-cart') }
  );

  const updateCartMutation = useMutation(
    async ({ productId, quantity }: { productId: number; quantity: number }) => {
      return await ecommerceAPI.updateCartItem({ product_id: productId, quantity });
    },
    { onSuccess: () => queryClient.invalidateQueries('ecommerce-cart') }
  );

  if (isLoading) return <LoadingSpinner />;

  const items = cart?.items || [];
  const total = items.reduce((sum: number, item: any) => sum + (item.quantity * item.unit_price), 0);

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Shopping Cart
      </Typography>

      {items.length === 0 ? (
        <Card>
          <CardContent>
            <Alert severity="info">Your cart is empty.</Alert>
            <Button
              variant="contained"
              startIcon={<ShoppingCart />}
              onClick={() => navigate('/ecommerce/products')}
              sx={{ mt: 2 }}
            >
              Browse Products
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <TableContainer component={Card}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Product</TableCell>
                  <TableCell>Price</TableCell>
                  <TableCell>Quantity</TableCell>
                  <TableCell>Total</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item: any) => (
                  <TableRow key={item.id}>
                    <TableCell>{item.product?.name || 'Product'}</TableCell>
                    <TableCell>${item.unit_price} / {item.product?.unit || 'unit'}</TableCell>
                    <TableCell>
                      <Box display="flex" alignItems="center">
                        <IconButton
                          size="small"
                          onClick={() => {
                            const newQty = item.quantity - 1;
                            if (newQty > 0) {
                              updateCartMutation.mutate({ productId: item.product?.id, quantity: newQty });
                            }
                          }}
                        >
                          <Remove fontSize="small" />
                        </IconButton>
                        <Typography variant="body1" sx={{ mx: 1 }}>
                          {item.quantity}
                        </Typography>
                        <IconButton
                          size="small"
                          onClick={() => {
                            const newQty = item.quantity + 1;
                            updateCartMutation.mutate({ productId: item.product?.id, quantity: newQty });
                          }}
                        >
                          <Add fontSize="small" />
                        </IconButton>
                      </Box>
                    </TableCell>
                    <TableCell>${(item.quantity * item.unit_price).toFixed(2)}</TableCell>
                    <TableCell>
                      <IconButton
                        color="error"
                        onClick={() => removeFromCartMutation.mutate(item.product?.id)}
                      >
                        <Delete />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">Total:</Typography>
                <Typography variant="h5" color="primary">
                  ${total.toFixed(2)}
                </Typography>
              </Box>
              <Divider sx={{ my: 2 }} />
              <Button
                variant="contained"
                fullWidth
                size="large"
                startIcon={<ArrowForward />}
                onClick={() => navigate('/ecommerce/checkout')}
              >
                Proceed to Checkout
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </Box>
  );
};

export default Cart;

