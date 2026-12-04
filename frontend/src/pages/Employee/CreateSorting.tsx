import React, { useState } from 'react';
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Alert,
} from '@mui/material';
import { Add, Recycling, Refresh } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { employeeAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const CreateSorting: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedCollection, setSelectedCollection] = useState<any>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({
    biodegradable_processed: '',
    non_biodegradable_processed: '',
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const { data, isLoading, error: fetchError } = useQuery('employee-dashboard', async () => {
    const res = await employeeAPI.getDashboard();
    return res || {};
  });

  const dashboardData: any = data || {};

  const createSortingMutation = useMutation(
    async (data: any) => {
      // call the API method we have in services/api
      return await employeeAPI.createSortingRecord(data);
    },
    {
      onSuccess: () => {
        setSuccess('Sorting record created successfully!');
        setOpenDialog(false);
        setFormData({ biodegradable_processed: '', non_biodegradable_processed: '', notes: '' });
        queryClient.invalidateQueries('employee-dashboard');
        setTimeout(() => setSuccess(null), 3000);
      },
      onError: (err: any) => {
        setError(err?.response?.data?.error || 'Failed to create sorting record');
        setTimeout(() => setError(null), 5000);
      },
    }
  );

  if (isLoading) return <LoadingSpinner />;
  if (fetchError) return <div>Error loading collection records</div>;

  const employeeType = data?.employee?.employee_type || data?.employee_type || '';
  const pendingCollections =
    dashboardData?.modules?.sorter?.pending_collections ||
    dashboardData?.collection_records ||
    [];

  if (employeeType !== 'sorter') {
    return (
      <Box>
        <Alert severity="warning">This page is only accessible to sorters.</Alert>
      </Box>
    );
  }

  const handleOpenDialog = (collection: any) => {
    setSelectedCollection(collection);
    setFormData({
      biodegradable_processed: collection.biodegradable_bags?.toString() || '',
      non_biodegradable_processed: collection.non_biodegradable_bags?.toString() || '',
      notes: '',
    });
    setOpenDialog(true);
    setError(null);
    setSuccess(null);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedCollection(null);
    setFormData({ biodegradable_processed: '', non_biodegradable_processed: '', notes: '' });
    setError(null);
  };

  const handleSubmit = () => {
    const bioProcessed = parseInt(formData.biodegradable_processed);
    const nonBioProcessed = parseInt(formData.non_biodegradable_processed);

    if (isNaN(bioProcessed) || isNaN(nonBioProcessed) || bioProcessed < 0 || nonBioProcessed < 0) {
      setError('Please enter valid processed counts (0 or greater)');
      return;
    }

    if (!selectedCollection) return;

    createSortingMutation.mutate({
      collection_record: selectedCollection.id,
      biodegradable_processed: bioProcessed,
      non_biodegradable_processed: nonBioProcessed,
      sorting_date: new Date().toISOString(),
      notes: formData.notes,
    });
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Create Sorting Records</Typography>
        <Button startIcon={<Refresh />} onClick={() => queryClient.invalidateQueries('employee-dashboard')}>
          Refresh
        </Button>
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
            Pending Collections To Sort
          </Typography>
          {pendingCollections.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              All collections have been sorted.
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Client</TableCell>
                    <TableCell>Collection Date</TableCell>
                    <TableCell>Biodegradable Bags</TableCell>
                    <TableCell>Non-Biodegradable Bags</TableCell>
                    <TableCell>Total Bags</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {pendingCollections.map((collection: any) => (
                    <TableRow key={collection.id}>
                      <TableCell>{collection.client_name || 'N/A'}</TableCell>
                      <TableCell>{collection.collection_date}</TableCell>
                      <TableCell>{collection.biodegradable_bags || 0}</TableCell>
                      <TableCell>{collection.non_biodegradable_bags || 0}</TableCell>
                      <TableCell>
                        <Chip label={collection.total_bags || 0} color="primary" size="small" />
                      </TableCell>
                      <TableCell>
                        <IconButton color="primary" onClick={() => handleOpenDialog(collection)}>
                          <Add />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Create Sorting Record</DialogTitle>
        <DialogContent>
          {selectedCollection && (
            <Box mb={2}>
              <Typography variant="body2" color="text.secondary">
                Client: {selectedCollection.client_name || 'N/A'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Collection Date: {selectedCollection.collection_date}
              </Typography>
            </Box>
          )}
          <TextField
            fullWidth
            label="Biodegradable Processed"
            type="number"
            value={formData.biodegradable_processed}
            onChange={(e) => setFormData({ ...formData, biodegradable_processed: e.target.value })}
            margin="normal"
            inputProps={{ min: 0 }}
            helperText="Number of bags processed as biodegradable"
          />
          <TextField
            fullWidth
            label="Non-Biodegradable Processed"
            type="number"
            value={formData.non_biodegradable_processed}
            onChange={(e) => setFormData({ ...formData, non_biodegradable_processed: e.target.value })}
            margin="normal"
            inputProps={{ min: 0 }}
            helperText="Number of bags processed as non-biodegradable"
          />
          <TextField
            fullWidth
            label="Notes (Optional)"
            multiline
            rows={3}
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={createSortingMutation.isLoading}
            startIcon={<Recycling />}
          >
            {createSortingMutation.isLoading ? 'Creating...' : 'Create Sorting Record'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CreateSorting;

