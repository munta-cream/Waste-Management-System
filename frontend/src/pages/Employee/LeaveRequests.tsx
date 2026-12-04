import React from 'react';
import { Box, Typography, Card, CardContent, Grid, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, Chip } from '@mui/material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { employeeAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { useForm } from 'react-hook-form';

const LeaveRequests: React.FC = () => {
  const qc = useQueryClient();
  const { data: listRes, isLoading, error } = useQuery('leave-requests', () => employeeAPI.getLeaveApprovals());

  // normalize response -> accept either array or object with results
  const requests: any[] = React.useMemo(() => {
    const r: any = listRes || [];
    if (Array.isArray(r)) return r;
    if (Array.isArray(r.results)) return r.results;
    if (Array.isArray(r.data)) return r.data;
    return [];
  }, [listRes]);

  const [open, setOpen] = React.useState(false);
  const { register, handleSubmit, reset } = useForm<{ leave_type: string; start_date: string; end_date: string; reason: string }>();

  const createMut = useMutation((payload: any) => employeeAPI.createLeaveRequest(payload), {
    onSuccess: () => {
      qc.invalidateQueries('employee-leaves');
      setOpen(false);
      reset();
    },
  });

  const onSubmit = (form: any) => createMut.mutate(form);

  if (isLoading) return <LoadingSpinner />;
  if (error) return <Typography color="error">Error loading leave requests</Typography>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Leave Requests</Typography>
        <Button variant="contained" onClick={() => setOpen(true)}>Request Leave</Button>
      </Box>

      {requests.length === 0 ? (
        <Typography variant="body2" color="text.secondary">No leave requests found</Typography>
      ) : (
        <Grid container spacing={2}>
          {requests.map((it: any, idx: number) => (
          <Grid item xs={12} md={6} key={idx}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1">{it.leave_type} • {it.status}</Typography>
                <Typography variant="body2">{it.start_date} → {it.end_date}</Typography>
                <Typography variant="body2">Reason: {it.reason}</Typography>
                {it.status && (
                  <Box mt={1}><Chip label={it.status} size="small" color={it.status==='approved' ? 'success' : it.status==='rejected' ? 'error' : 'default'} /></Box>
                )}
              </CardContent>
            </Card>
          </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Request Leave</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mt: 1 }}>
            <TextField select fullWidth label="Leave Type" margin="normal" defaultValue="vacation" {...register('leave_type')}>
              <MenuItem value="sick">Sick</MenuItem>
              <MenuItem value="vacation">Vacation</MenuItem>
              <MenuItem value="personal">Personal</MenuItem>
              <MenuItem value="emergency">Emergency</MenuItem>
            </TextField>
            <TextField type="date" fullWidth label="Start Date" margin="normal" InputLabelProps={{ shrink: true }} {...register('start_date')} />
            <TextField type="date" fullWidth label="End Date" margin="normal" InputLabelProps={{ shrink: true }} {...register('end_date')} />
            <TextField fullWidth label="Reason" margin="normal" multiline rows={3} {...register('reason')} />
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

export default LeaveRequests;
