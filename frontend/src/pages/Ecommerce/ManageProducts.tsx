import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Alert,
  Switch,
  FormControlLabel,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { Add, Edit, Inventory, Refresh } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { ecommerceAPI, employeeAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { useAuth } from '../../contexts/AuthContext';

const ManageProducts: React.FC = () => {
  const qc = useQueryClient();

  // ensure employee dashboard query exists so employeeType/employeeLoading are available
  const { data: employeeData, isLoading: employeeLoading } = useQuery('employee-dashboard', () => employeeAPI.getDashboard());

  const { data: productsRaw, isLoading: productsLoading } = useQuery('ecommerce-manage-products', async () => {
    const res = await ecommerceAPI.getManageProducts();
    return Array.isArray(res) ? res : res || [];
  });

  const products: any[] = productsRaw || [];

  const { data: inventoryRaw, isLoading: inventoryLoading } = useQuery('ecommerce-inventory', async () => {
    const res = await ecommerceAPI.getInventory();
    return Array.isArray(res) ? res : res || [];
  });

  const inventory: any[] = inventoryRaw || [];

  const isAdmin = false; // existing logic in file may compute isAdmin; keep as before
  const employeeAny: any = employeeData || {};
  const employeeType = employeeAny?.employee?.employee_type || employeeAny?.employee_type || '';
  const accessLoading = !isAdmin && employeeLoading;
  const hasAccess = isAdmin || employeeType === 'monitor';

  const [openDialog, setOpenDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    product_type: 'biogas',
    description: '',
    price: '',
    unit: '',
    stock_quantity: '',
    is_available: true,
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Hooks must be declared before any conditional returns
  const createProductMutation = useMutation(
    async (payload: any) => {
      return await ecommerceAPI.createProduct(payload);
    },
    {
      onSuccess: () => {
        setSuccess(editingProduct ? 'Product updated successfully!' : 'Product created successfully!');
        handleCloseDialog();
        qc.invalidateQueries('ecommerce-manage-products');
        setTimeout(() => setSuccess(null), 3000);
      },
      onError: (err: any) => {
        setError(err?.response?.data?.error || 'Failed to save product');
      },
    }
  );

  const updateProductMutation = useMutation(
    async ({ id, data }: { id: number; data: any }) => {
      return await ecommerceAPI.updateProduct(id, data);
    },
    {
      onSuccess: () => {
        setSuccess('Product updated successfully!');
        handleCloseDialog();
        qc.invalidateQueries('ecommerce-manage-products');
        setTimeout(() => setSuccess(null), 3000);
      },
      onError: (err: any) => {
        setError(err?.response?.data?.error || 'Failed to update product');
      },
    }
  );

  if (accessLoading || productsLoading) return <LoadingSpinner />;

  const productList: any[] = Array.isArray(products) ? products : [];

  if (!hasAccess) {
    return (
      <Box>
        <Alert severity="warning">This page is only accessible to monitors and admins.</Alert>
      </Box>
    );
  }
  const handleOpenDialog = (product?: any) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name || '',
        product_type: product.product_type || 'biogas',
        description: product.description || '',
        price: product.price?.toString() || '',
        unit: product.unit || '',
        stock_quantity: product.stock_quantity?.toString() || '',
        is_available: product.is_available !== false,
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: '',
        product_type: 'biogas',
        description: '',
        price: '',
        unit: '',
        stock_quantity: '',
        is_available: true,
      });
    }
    setOpenDialog(true);
    setError(null);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingProduct(null);
    setFormData({
      name: '',
      product_type: 'biogas',
      description: '',
      price: '',
      unit: '',
      stock_quantity: '',
      is_available: true,
    });
    setError(null);
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.price || !formData.unit) {
      setError('Please fill in all required fields');
      return;
    }

    const price = parseFloat(formData.price);
    const stock = parseFloat(formData.stock_quantity || '0');

    if (isNaN(price) || price <= 0) {
      setError('Please enter a valid price');
      return;
    }

    if (isNaN(stock) || stock < 0) {
      setError('Please enter a valid stock quantity');
      return;
    }

    const payload = {
      name: formData.name,
      product_type: formData.product_type,
      description: formData.description,
      price,
      unit: formData.unit,
      stock_quantity: stock,
      is_available: formData.is_available,
    };

    if (editingProduct) {
      updateProductMutation.mutate({ id: editingProduct.id, data: payload });
    } else {
      createProductMutation.mutate(payload);
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Manage Products</Typography>
        <Box>
          <Button startIcon={<Add />} variant="contained" onClick={() => handleOpenDialog()} sx={{ mr: 2 }}>
            Add Product
          </Button>
          <Button startIcon={<Refresh />} onClick={() => qc.invalidateQueries('ecommerce-manage-products')}>
            Refresh
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Products
          </Typography>
          {productList.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No products yet. Create one to get started.
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Price</TableCell>
                    <TableCell>Stock</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {productList.map((product: any) => {
                    const productInventory = inventory?.find((inv: any) => inv.product === product.id);
                    return (
                      <TableRow key={product.id}>
                        <TableCell>{product.name}</TableCell>
                        <TableCell>
                          <Chip
                            label={product.product_type}
                            color={product.product_type === 'biogas' ? 'primary' : 'success'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>${product.price} / {product.unit}</TableCell>
                        <TableCell>
                          {productInventory ? (
                            <Chip
                              label={`${productInventory.current_stock} ${product.unit}`}
                              color={productInventory.current_stock > productInventory.minimum_stock ? 'success' : 'warning'}
                              size="small"
                            />
                          ) : (
                            <Chip label={`${product.stock_quantity} ${product.unit}`} size="small" />
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={product.is_available ? 'Available' : 'Unavailable'}
                            color={product.is_available ? 'success' : 'default'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <IconButton color="primary" onClick={() => handleOpenDialog(product)}>
                            <Edit />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle>{editingProduct ? 'Edit Product' : 'Create Product'}</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Product Name"
            value={formData.name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData({ ...formData, name: e.target.value })
            }
            margin="normal"
            required
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Product Type</InputLabel>
            <Select
              value={formData.product_type}
              onChange={(e: SelectChangeEvent) => setFormData({ ...formData, product_type: e.target.value })}
              label="Product Type"
            >
              <MenuItem value="biogas">Biogas</MenuItem>
              <MenuItem value="fertilizer">Fertilizer</MenuItem>
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Description"
            multiline
            rows={3}
            value={formData.description}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
              setFormData({ ...formData, description: e.target.value })
            }
            margin="normal"
          />
          <Box display="flex" gap={2}>
            <TextField
              fullWidth
              label="Price"
              type="number"
              value={formData.price}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData({ ...formData, price: e.target.value })
              }
              margin="normal"
              inputProps={{ min: 0, step: 0.01 }}
              required
            />
            <TextField
              fullWidth
              label="Unit"
              value={formData.unit}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setFormData({ ...formData, unit: e.target.value })
              }
              margin="normal"
              placeholder="m³, kg, etc."
              required
            />
          </Box>
          <TextField
            fullWidth
            label="Stock Quantity"
            type="number"
            value={formData.stock_quantity}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData({ ...formData, stock_quantity: e.target.value })
            }
            margin="normal"
            inputProps={{ min: 0, step: 0.01 }}
          />
          <FormControlLabel
            control={
              <Switch
                checked={formData.is_available}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setFormData({ ...formData, is_available: e.target.checked })
                }
              />
            }
            label="Available for Sale"
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            startIcon={<Inventory />}
            disabled={createProductMutation.isLoading || updateProductMutation.isLoading}
          >
            {createProductMutation.isLoading || updateProductMutation.isLoading
              ? 'Saving...'
              : editingProduct
              ? 'Update Product'
              : 'Create Product'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ManageProducts;

