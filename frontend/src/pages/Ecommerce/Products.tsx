import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  Button,
  Chip,
  Alert,
} from '@mui/material';
import { ShoppingCart, AddShoppingCart } from '@mui/icons-material';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import { ecommerceAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const Products: React.FC = () => {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery('ecommerce-products', async () => {
    const res = await ecommerceAPI.getProducts();
    return Array.isArray(res?.data) ? res.data : res?.data?.results || [];
  });

  if (isLoading) return <LoadingSpinner />;
  if (error) return <Alert severity="error">Error loading products</Alert>;

  const products = data || [];

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Products
      </Typography>

      {products.length === 0 ? (
        <Alert severity="info">No products available at the moment.</Alert>
      ) : (
        <Grid container spacing={3}>
          {products.map((product: any) => (
            <Grid item xs={12} sm={6} md={4} key={product.id}>
              <Card>
                {product.image && (
                  <CardMedia
                    component="img"
                    height="200"
                    image={product.image}
                    alt={product.name}
                  />
                )}
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {product.name}
                  </Typography>
                  <Chip
                    label={product.product_type}
                    color={product.product_type === 'biogas' ? 'primary' : 'success'}
                    size="small"
                    sx={{ mb: 1 }}
                  />
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {product.description}
                  </Typography>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6" color="primary">
                      ${product.price} / {product.unit}
                    </Typography>
                    <Chip
                      label={product.stock_quantity > 0 ? `In Stock: ${product.stock_quantity}` : 'Out of Stock'}
                      color={product.stock_quantity > 0 ? 'success' : 'error'}
                      size="small"
                    />
                  </Box>
                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<AddShoppingCart />}
                    onClick={() => navigate(`/ecommerce/products/${product.id}`)}
                    disabled={!product.is_available || product.stock_quantity === 0}
                  >
                    {product.stock_quantity > 0 ? 'Add to Cart' : 'Out of Stock'}
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default Products;

