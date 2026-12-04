import React from 'react';
import { Box, Typography, Card, CardContent, Grid, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { clientAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { useForm } from 'react-hook-form';

const PickupRequests: React.FC = () => {
  const qc = useQueryClient();
  const { data: listRes, isLoading, error } = useQuery('client-pickups', clientAPI.getPickupRequests);
  
  // Normalize API response (supports list or paginated format)
  const items = React.useMemo(() => {
    if (!listRes) return [];
    if (Array.isArray(listRes)) return listRes;
    if (Array.isArray(listRes.results)) return listRes.results;
    return [];
  }, [listRes]);

  const [open, setOpen] = React.useState(false);
  const { register, handleSubmit, reset } = useForm<{ requested_date: string; preferred_time: string; notes?: string }>();

  const createMut = useMutation((payload: any) => clientAPI.createPickupRequest(payload), {
    onSuccess: () => {
      qc.invalidateQueries('client-pickups');
      setOpen(false);
      reset();
    },
  });

  const cancelMut = useMutation((id: number) => clientAPI.cancelPickupRequest(id), {
    onSuccess: () => qc.invalidateQueries('client-pickups'),
  });

  const onSubmit = (form: any) => createMut.mutate(form);

  if (isLoading) return <LoadingSpinner />;
  if (error) return <Typography color="error">Error loading pickup requests</Typography>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Pickup Requests</Typography>
        <Button variant="contained" onClick={() => setOpen(true)}>New Request</Button>
      </Box>

      {items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">No pickup requests found</Typography>
      ) : (
        <Grid container spacing={2}>
          {items.map((it: any, idx: number) => (
          <Grid item xs={12} md={6} key={idx}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1">{it.status}</Typography>
                <Typography variant="body2">Date: {it.requested_date}</Typography>
                <Typography variant="body2">Time: {it.preferred_time}</Typography>
                {it.notes && <Typography variant="body2">Notes: {it.notes}</Typography>}
                {['pending','scheduled'].includes(it.status) && (
                  <Box mt={1}>
                    <Button size="small" color="error" onClick={() => cancelMut.mutate(it.id)}>Cancel</Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Schedule Pickup</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mt: 1 }}>
            <TextField type="date" fullWidth label="Requested Date" margin="normal" InputLabelProps={{ shrink: true }} {...register('requested_date') } />
            <TextField type="time" fullWidth label="Preferred Time" margin="normal" InputLabelProps={{ shrink: true }} {...register('preferred_time') } />
            <TextField fullWidth label="Notes" margin="normal" multiline rows={3} {...register('notes') } />
            <DialogActions sx={{ px: 0 }}>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={createMut.isLoading}>Submit</Button>
            </DialogActions>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default PickupRequests;
