import React from 'react';
import { Box, Typography, Card, CardContent, Grid, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem } from '@mui/material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { clientAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { useForm } from 'react-hook-form';

const WasteBags: React.FC = () => {
  const qc = useQueryClient();
  const { data: listRes, isLoading, error } = useQuery('client-waste-bags', clientAPI.getWasteBags);
  
  // API already returns JSON array, so normalize whatever structure we receive.
  const items = React.useMemo(() => {
    if (!listRes) return [];
    if (Array.isArray(listRes)) return listRes;
    if (Array.isArray(listRes.results)) return listRes.results;
    return [];
  }, [listRes]);

  const [open, setOpen] = React.useState(false);
  const { register, handleSubmit, reset } = useForm<{ bag_type: string; quantity: number; date_provided: string; notes?: string }>();

  const createMut = useMutation((payload: any) => clientAPI.createWasteBag(payload), {
    onSuccess: () => {
      qc.invalidateQueries('client-waste-bags');
      setOpen(false);
      reset();
    },
  });

  const onSubmit = (form: any) => {
    createMut.mutate(form);
  };

  if (isLoading) return <LoadingSpinner />;
  if (error) return <Typography color="error">Error loading waste bags</Typography>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Waste Bags</Typography>
        <Button variant="contained" onClick={() => setOpen(true)}>Add Waste Bag</Button>
      </Box>

      {items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">No waste bags found</Typography>
      ) : (
        <Grid container spacing={2}>
          {items.map((it: any, idx: number) => (
          <Grid item xs={12} md={6} key={idx}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1">{it.bag_type}</Typography>
                <Typography variant="body2">Quantity: {it.quantity}</Typography>
                <Typography variant="body2">Date: {it.date_provided}</Typography>
                {it.notes && <Typography variant="body2">Notes: {it.notes}</Typography>}
              </CardContent>
            </Card>
          </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Add Waste Bag</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mt: 1 }}>
            <TextField select fullWidth label="Bag Type" margin="normal" defaultValue="biodegradable" {...register('bag_type') }>
              <MenuItem value="biodegradable">Biodegradable</MenuItem>
              <MenuItem value="non_biodegradable">Non-Biodegradable</MenuItem>
              <MenuItem value="mixed">Mixed</MenuItem>
            </TextField>
            <TextField type="number" fullWidth label="Quantity" margin="normal" defaultValue={1} {...register('quantity', { valueAsNumber: true }) } />
            <TextField type="date" fullWidth label="Date Provided" margin="normal" InputLabelProps={{ shrink: true }} {...register('date_provided') } />
            <TextField fullWidth label="Notes" margin="normal" multiline rows={3} {...register('notes') } />
            <DialogActions sx={{ px: 0 }}>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={createMut.isLoading}>Save</Button>
            </DialogActions>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default WasteBags;
