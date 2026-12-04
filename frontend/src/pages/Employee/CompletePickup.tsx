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
import { CheckCircle, LocalShipping, Refresh } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { employeeAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const CompletePickup: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedPickup, setSelectedPickup] = useState<any>(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState({
    total_bags: '',
    biodegradable_bags: '',
    non_biodegradable_bags: '',
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const { data, isLoading, error: fetchError } = useQuery('employee-dashboard', async () => {
    const res = await employeeAPI.getDashboard();
    return res || {};
  });

  const dashboardData: any = data || {};

  const completePickupMutation = useMutation(
    async ({ pickupId, data }: { pickupId: number; data: any }) => {
      return await employeeAPI.completePickup(pickupId, data);
    },
    {
      onSuccess: () => {
        setSuccess('Pickup completed successfully!');
        setOpenDialog(false);
        setFormData({ total_bags: '', biodegradable_bags: '', non_biodegradable_bags: '', notes: '' });
        queryClient.invalidateQueries('employee-dashboard');
        setTimeout(() => setSuccess(null), 3000);
      },
      onError: (err: any) => {
        setError(err?.response?.data?.error || 'Failed to complete pickup');
        setTimeout(() => setError(null), 5000);
      },
    }
  );

  if (isLoading) return <LoadingSpinner />;
  if (fetchError) return <div>Error loading pickup requests</div>;

  const employeeType = data?.employee?.employee_type || data?.employee_type || '';
  const upcomingPickups = data?.modules?.collector?.upcoming_pickups || [];

  if (employeeType !== 'collector') {
    return (
      <Box>
        <Alert severity="warning">This page is only accessible to collectors.</Alert>
      </Box>
    );
  }

  const handleOpenDialog = (pickup: any) => {
    if (pickup.status === 'completed') {
      setError('This pickup request has already been completed.');
      setTimeout(() => setError(null), 3000);
      return;
    }
    setSelectedPickup(pickup);
    setFormData({ total_bags: '', biodegradable_bags: '', non_biodegradable_bags: '', notes: '' });
    setOpenDialog(true);
    setError(null);
    setSuccess(null);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedPickup(null);
    setFormData({ total_bags: '', biodegradable_bags: '', non_biodegradable_bags: '', notes: '' });
    setError(null);
  };

  const handleSubmit = () => {
    const totalBags = parseInt(formData.total_bags);
    const bioBags = parseInt(formData.biodegradable_bags || '0');
    const nonBioBags = parseInt(formData.non_biodegradable_bags || '0');

    if (isNaN(totalBags) || totalBags <= 0) {
      setError('Please enter the total number of bags collected (must be greater than 0)');
      return;
    }

    if (isNaN(bioBags) || isNaN(nonBioBags) || bioBags < 0 || nonBioBags < 0) {
      setError('Please enter valid biodegradable/non-biodegradable bag counts (0 or greater)');
      return;
    }

    if (bioBags + nonBioBags > totalBags) {
      setError('Biodegradable and non-biodegradable bag counts cannot exceed total bags collected');
      return;
    }

    if (!selectedPickup) return;

    completePickupMutation.mutate({
      pickupId: selectedPickup.id,
      data: {
        total_bags: totalBags,
        biodegradable_bags: bioBags,
        non_biodegradable_bags: nonBioBags,
        notes: formData.notes,
      },
    });
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Complete Pickup Requests</Typography>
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
            Pending Pickup Requests
          </Typography>
          {upcomingPickups.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No pending pickup requests in your area.
            </Typography>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Client</TableCell>
                    <TableCell>Requested Date</TableCell>
                    <TableCell>Preferred Time</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {upcomingPickups
                    .filter((p: any) => p.status !== 'completed' && p.status !== 'cancelled')
                    .map((pickup: any) => (
                      <TableRow key={pickup.id}>
                        <TableCell>{pickup.client_name || 'N/A'}</TableCell>
                        <TableCell>{pickup.requested_date}</TableCell>
                        <TableCell>{pickup.preferred_time}</TableCell>
                        <TableCell>
                          <Chip
                            label={pickup.status}
                            color={
                              pickup.status === 'pending'
                                ? 'warning'
                                : pickup.status === 'scheduled'
                                ? 'info'
                                : pickup.status === 'in_progress'
                                ? 'primary'
                                : 'default'
                            }
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <IconButton
                            color="primary"
                            onClick={() => handleOpenDialog(pickup)}
                            disabled={pickup.status === 'completed' || pickup.status === 'cancelled'}
                          >
                            <CheckCircle />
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
        <DialogTitle>Complete Pickup Request</DialogTitle>
        <DialogContent>
          {selectedPickup && (
            <Box mb={2}>
              <Typography variant="body2" color="text.secondary">
                Client: {selectedPickup.client_name || 'N/A'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Date: {selectedPickup.requested_date} at {selectedPickup.preferred_time}
              </Typography>
            </Box>
          )}
          <TextField
            fullWidth
            label="Total Bags Collected"
            type="number"
            value={formData.total_bags}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData({ ...formData, total_bags: e.target.value })
            }
            margin="normal"
            inputProps={{ min: 0 }}
            required
            helperText="Enter the total number of bags collected from the client"
          />
          <TextField
            fullWidth
            label="Biodegradable Bags (Optional)"
            type="number"
            value={formData.biodegradable_bags}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData({ ...formData, biodegradable_bags: e.target.value })
            }
            margin="normal"
            inputProps={{ min: 0 }}
            helperText="Optional: enter biodegradable bag count if known"
          />
          <TextField
            fullWidth
            label="Non-Biodegradable Bags (Optional)"
            type="number"
            value={formData.non_biodegradable_bags}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setFormData({ ...formData, non_biodegradable_bags: e.target.value })
            }
            margin="normal"
            inputProps={{ min: 0 }}
            helperText="Optional: enter non-biodegradable bag count if known"
          />
          <TextField
            fullWidth
            label="Notes (Optional)"
            multiline
            rows={3}
            value={formData.notes}
            onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
              setFormData({ ...formData, notes: e.target.value })
            }
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={completePickupMutation.isLoading}
            startIcon={<LocalShipping />}
          >
            {completePickupMutation.isLoading ? 'Completing...' : 'Complete Pickup'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default CompletePickup;

