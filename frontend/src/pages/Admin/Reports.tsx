import React from 'react';
import { Box, Typography, Card, CardContent, Grid, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem } from '@mui/material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { analyticsAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { saveAs } from 'file-saver';
import { useForm } from 'react-hook-form';

const Reports: React.FC = () => {
  const qc = useQueryClient();
  const { data: res, isLoading, error } = useQuery('reports', analyticsAPI.getReports);
  
  // Safely extract array from response
  const items = React.useMemo(() => {
    if (!res?.data) return [];
    if (Array.isArray(res.data)) return res.data;
    if (Array.isArray(res.data.results)) return res.data.results;
    return [];
  }, [res]);

  const [open, setOpen] = React.useState(false);
  const { register, handleSubmit, reset } = useForm<{ title: string; report_type: string; start_date: string; end_date: string }>();

  const createMut = useMutation((payload: any) => analyticsAPI.createReport(payload), {
    onSuccess: () => {
      qc.invalidateQueries('reports');
      setOpen(false);
      reset();
    },
  });

  const onSubmit = (form: any) => createMut.mutate(form);

  const download = async (id: number) => {
    try {
      const r = await analyticsAPI.downloadReport(id);
      const path = r?.data?.file_path;
      if (!path) return;
      // For demo, just save a text file indicating the path
      const blob = new Blob([`Report file at: ${path}`], { type: 'text/plain;charset=utf-8' });
      saveAs(blob, `report-${id}.txt`);
    } catch (err) {
      console.error('Error downloading report:', err);
    }
  };

  if (isLoading) return <LoadingSpinner />;
  if (error) return <Typography color="error">Error loading reports</Typography>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h5">Reports</Typography>
        <Button variant="contained" onClick={() => setOpen(true)}>Create Report</Button>
      </Box>

      {items.length === 0 ? (
        <Typography variant="body2" color="text.secondary">No reports found</Typography>
      ) : (
        <Grid container spacing={2}>
          {items.map((it: any, idx: number) => (
          <Grid item xs={12} md={6} key={idx}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1">{it.title} • {it.report_type}</Typography>
                <Typography variant="body2">{it.start_date} → {it.end_date}</Typography>
                <Box mt={1}>
                  <Button size="small" variant="outlined" onClick={() => download(it.id)}>Download</Button>
                </Box>
              </CardContent>
            </Card>
          </Grid>
          ))}
        </Grid>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create Report</DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ mt: 1 }}>
            <TextField fullWidth label="Title" margin="normal" {...register('title')} />
            <TextField select fullWidth label="Report Type" margin="normal" defaultValue="monthly" {...register('report_type')}>
              <MenuItem value="daily">Daily</MenuItem>
              <MenuItem value="monthly">Monthly</MenuItem>
              <MenuItem value="yearly">Yearly</MenuItem>
              <MenuItem value="custom">Custom</MenuItem>
            </TextField>
            <TextField type="date" fullWidth label="Start Date" margin="normal" InputLabelProps={{ shrink: true }} {...register('start_date')} />
            <TextField type="date" fullWidth label="End Date" margin="normal" InputLabelProps={{ shrink: true }} {...register('end_date')} />
            <DialogActions sx={{ px: 0 }}>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={createMut.isLoading}>Create</Button>
            </DialogActions>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default Reports;
