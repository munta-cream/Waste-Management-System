import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
} from '@mui/material';
import { Add, Inventory, Refresh } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { wasteAPI, employeeAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const CreateInventory: React.FC = () => {
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({
    area: '',
    waste_type: '',
    current_stock: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const { data: employeeData } = useQuery('employee-dashboard', async () => {
    const res = await employeeAPI.getDashboard();
    return res || {};
  });

  const employeeDataAny: any = employeeData || {};

  const { data: wasteTypes, isLoading: typesLoading } = useQuery('waste-types', async () => {
    const res = await wasteAPI.getWasteTypes();
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.results)) return res.results;
    return [];
  });

  const { data: inventory, isLoading: inventoryLoading } = useQuery('waste-inventory', async () => {
    const res = await wasteAPI.getInventory();
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.results)) return res.results;
    return [];
  });

  const createInventoryMutation = useMutation(
    async (data: any) => {
      // Ensure we're making a POST request with proper authentication
      return await wasteAPI.createInventory(data);
    },
    {
      onSuccess: (response: any) => {
        setSuccess('Inventory record created/updated successfully!');
        setOpenDialog(false);
        setFormData({ area: '', waste_type: '', current_stock: '' });
        queryClient.invalidateQueries('waste-inventory');
        queryClient.invalidateQueries('employee-dashboard');
        queryClient.invalidateQueries('lister-dashboard');
        setTimeout(() => setSuccess(null), 3000);
      },
      onError: (err: any) => {
        console.error('[CreateInventory] Error creating inventory:', err);
        const errorMessage = 
          err?.response?.data?.detail ||
          err?.response?.data?.error ||
          err?.response?.data?.message ||
          (typeof err?.response?.data === 'string' ? err.response.data : null) ||
          err?.message ||
          'Failed to create inventory record. Please check your inputs and try again.';
        setError(errorMessage);
        setTimeout(() => setError(null), 5000);
      },
    }
  );

  const employeeType =
    employeeDataAny?.employee?.employee_type || employeeDataAny?.employee_type || '';
  const employeeAreaId =
    typeof employeeDataAny?.employee?.area === 'object'
      ? employeeDataAny?.employee?.area?.id
      : employeeDataAny?.employee?.area || employeeDataAny?.area || '';
  const employeeAreaName =
    employeeDataAny?.employee?.area_name || employeeDataAny?.area_name || 'Your Area';

  if (employeeType !== 'lister') {
    return (
      <Box>
        <Alert severity="warning">This page is only accessible to listers.</Alert>
      </Box>
    );
  }

  if (typesLoading || inventoryLoading) return <LoadingSpinner />;

  const handleOpenDialog = () => {
    if (!employeeAreaId) {
      setError('Area information not available. Please contact administrator.');
      return;
    }
    setFormData({
      area: employeeAreaId?.toString() || '',
      waste_type: '',
      current_stock: '',
    });
    setOpenDialog(true);
    setError(null);
    setSuccess(null);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setFormData({ area: '', waste_type: '', current_stock: '' });
    setError(null);
  };

  const handleSubmit = () => {
    const stock = parseFloat(formData.current_stock);

    if (!formData.area || !formData.waste_type) {
      setError('Please select area and waste type');
      return;
    }

    if (isNaN(stock) || stock < 0) {
      setError('Please enter a valid stock quantity (0 or greater)');
      return;
    }

    createInventoryMutation.mutate({
      area: Number(formData.area),
      waste_type: Number(formData.waste_type),
      current_stock: stock,
    });
  };

  const sortedRecords: any[] =
    employeeDataAny?.modules?.lister?.pending_sorted_records ||
    employeeDataAny?.recent_sorted_records ||
    [];

  const handleUseSortingRecord = (record: any) => {
    const biodegradableWeight = (record.biodegradable_processed || 0) * 5;
    const nonBiodegradableWeight = (record.non_biodegradable_processed || 0) * 5;
    const totalWeight = biodegradableWeight + nonBiodegradableWeight || (record.total_bags || 0) * 5;

    const areaFromRecord = record.collection_area_id || record.collection_record?.client?.area?.id;

    // Try to pick a waste type that matches the processed material flag sent by the backend
    const recommendedWasteTypeId = wasteTypes?.find((type: any) => {
      if (record.processed_material === 'biodegradable') return type.is_biodegradable;
      if (record.processed_material === 'non_biodegradable') return !type.is_biodegradable;
      return false;
    })?.id;

    setFormData((prev) => ({
      ...prev,
      current_stock: totalWeight.toString(),
      waste_type: recommendedWasteTypeId ? recommendedWasteTypeId.toString() : prev.waste_type,
      area: areaFromRecord ? areaFromRecord.toString() : prev.area,
    }));
    setOpenDialog(true);
    setError(null);
    setSuccess(null);
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Waste Inventory Management</Typography>
        <Box>
          <Button startIcon={<Add />} variant="contained" onClick={handleOpenDialog} sx={{ mr: 2 }}>
            Add Inventory Record
          </Button>
          <Button startIcon={<Refresh />} onClick={() => queryClient.invalidateQueries('waste-inventory')}>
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
            Current Inventory
          </Typography>
          {!inventory || inventory.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No inventory records yet. Create one to get started.
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Area</TableCell>
                    <TableCell>Waste Type</TableCell>
                    <TableCell>Current Stock (kg)</TableCell>
                    <TableCell>Last Updated</TableCell>
                    <TableCell>Updated By</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {inventory.map((item: any) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.area_name || item.area || 'N/A'}</TableCell>
                      <TableCell>{item.waste_type_name || item.waste_type || 'N/A'}</TableCell>
                      <TableCell>
                        <Chip label={`${item.current_stock} kg`} color="primary" size="small" />
                      </TableCell>
                      <TableCell>{item.last_updated ? new Date(item.last_updated).toLocaleDateString() : 'N/A'}</TableCell>
                      <TableCell>{item.updated_by_name || 'N/A'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Create Inventory Record</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel>Area</InputLabel>
            <Select
              value={formData.area}
              onChange={(e) => setFormData({ ...formData, area: e.target.value })}
              label="Area"
              disabled
            >
              <MenuItem value={employeeAreaId}>
                {employeeAreaName}
              </MenuItem>
            </Select>
          </FormControl>
          <FormControl fullWidth margin="normal">
            <InputLabel>Waste Type</InputLabel>
            <Select
              value={formData.waste_type}
              onChange={(e) => setFormData({ ...formData, waste_type: e.target.value })}
              label="Waste Type"
            >
              {wasteTypes?.map((type: any) => (
                <MenuItem key={type.id} value={type.id}>
                  {type.name} {type.is_biodegradable ? '(Biodegradable)' : '(Non-Biodegradable)'}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Current Stock (kg)"
            type="number"
            value={formData.current_stock}
            onChange={(e) => setFormData({ ...formData, current_stock: e.target.value })}
            margin="normal"
            inputProps={{ min: 0, step: 0.01 }}
            helperText="Enter the quantity in kilograms"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={createInventoryMutation.isLoading}
            startIcon={<Inventory />}
          >
            {createInventoryMutation.isLoading ? 'Creating...' : 'Create Record'}
          </Button>
        </DialogActions>
      </Dialog>

      {sortedRecords.length > 0 && (
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Recently Sorted Waste (Available to List)
            </Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Area</TableCell>
                    <TableCell>Collector</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Biodegradable</TableCell>
                    <TableCell>Non-Biodegradable</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sortedRecords.map((record: any) => (
                    <TableRow key={record.id}>
                      <TableCell>{record.sorting_date ? new Date(record.sorting_date).toLocaleString() : 'N/A'}</TableCell>
                      <TableCell>{record.area_name || 'N/A'}</TableCell>
                      <TableCell>{record.collector_name || 'N/A'}</TableCell>
                      <TableCell>{record.waste_type || 'N/A'}</TableCell>
                      <TableCell>
                        <Chip label={`${record.biodegradable_processed} bags`} color="success" size="small" />
                      </TableCell>
                      <TableCell>
                        <Chip label={`${record.non_biodegradable_processed} bags`} color="warning" size="small" />
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<Inventory />}
                          onClick={() => handleUseSortingRecord(record)}
                          sx={{ mr: 1 }}
                        >
                          Autofill Stock
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>
      )}
    </Box>
  );
};

export default CreateInventory;

