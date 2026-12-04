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
  Tabs,
  Tab,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Alert,
} from '@mui/material';
import { Add, Science, Timeline, Refresh } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { employeeAPI, wasteAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const RecordProduction: React.FC = () => {
  const queryClient = useQueryClient();
  const [tabValue, setTabValue] = useState(0);
  const [openBiogasDialog, setOpenBiogasDialog] = useState(false);
  const [openFertilizerDialog, setOpenFertilizerDialog] = useState(false);
  const [biogasData, setBiogasData] = useState({
    area: '',
    production_date: '',
    biogas_volume: '',
    methane_percentage: '',
    energy_generated: '',
    notes: '',
  });
  const [fertilizerData, setFertilizerData] = useState({
    area: '',
    production_date: '',
    fertilizer_type: 'compost',
    quantity_produced: '',
    quality_grade: 'A',
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // load employee dashboard/profile
  const { data: employeeData } = useQuery('employee-dashboard', () => employeeAPI.getDashboard());
  const employeeAny: any = employeeData || {};

  const employeeType = employeeAny?.employee?.employee_type || employeeAny?.employee_type || '';
  const employeeAreaId =
    typeof employeeAny?.employee?.area === 'object'
      ? employeeAny?.employee?.area?.id
      : employeeAny?.employee?.area || employeeAny?.area || '';
  const employeeAreaName =
    employeeAny?.employee?.area_name || employeeAny?.area_name || 'Your Area';
  const numericAreaId = Number(employeeAreaId);

  // biogas records query
  const { data: biogasQueryData, isLoading: biogasLoading } = useQuery(
    'biogas-production',
    () => employeeAPI.getBiogasProduction()
  );
  const biogasRecords: any[] = Array.isArray(biogasQueryData) ? biogasQueryData : biogasQueryData?.results || biogasQueryData?.data || [];

  // fertilizer records query
  const { data: fertilizerQueryData, isLoading: fertilizerLoading } = useQuery(
    'fertilizer-production',
    () => employeeAPI.getFertilizerProduction()
  );
  const fertilizerRecords: any[] = Array.isArray(fertilizerQueryData) ? fertilizerQueryData : fertilizerQueryData?.results || fertilizerQueryData?.data || [];

  // mutations for creating records
  const createBiogasMutation = useMutation(
    async (payload: any) => employeeAPI.createBiogasProduction(payload),
    {
      onSuccess: () => {
        setSuccess('Biogas production recorded successfully!');
        setOpenBiogasDialog(false);
        setBiogasData({
          area: numericAreaId.toString(),
          production_date: new Date().toISOString().split('T')[0],
          biogas_volume: '',
          methane_percentage: '',
          energy_generated: '',
          notes: '',
        });
        queryClient.invalidateQueries('biogas-production');
        queryClient.invalidateQueries('employee-dashboard');
        setTimeout(() => setSuccess(null), 3000);
      },
      onError: (err: any) => {
        console.error('[RecordProduction] Biogas creation error:', err);
        const errorMsg = 
          err?.response?.data?.detail ||
          err?.response?.data?.error ||
          err?.response?.data?.message ||
          (Array.isArray(err?.response?.data) ? err.response.data.join(', ') : null) ||
          err?.message ||
          'Failed to record biogas production. Please check your inputs and try again.';
        setError(errorMsg);
        setTimeout(() => setError(null), 5000);
      },
    }
  );

  const createFertilizerMutation = useMutation(
    async (payload: any) => employeeAPI.createFertilizerProduction(payload),
    {
      onSuccess: () => {
        setSuccess('Fertilizer production recorded successfully!');
        setOpenFertilizerDialog(false);
        setFertilizerData({
          area: numericAreaId.toString(),
          production_date: new Date().toISOString().split('T')[0],
          fertilizer_type: 'compost',
          quantity_produced: '',
          quality_grade: 'A',
          notes: '',
        });
        queryClient.invalidateQueries('fertilizer-production');
        queryClient.invalidateQueries('employee-dashboard');
        setTimeout(() => setSuccess(null), 3000);
      },
      onError: (err: any) => {
        console.error('[RecordProduction] Fertilizer creation error:', err);
        const errorMsg = 
          err?.response?.data?.detail ||
          err?.response?.data?.error ||
          err?.response?.data?.message ||
          (Array.isArray(err?.response?.data) ? err.response.data.join(', ') : null) ||
          err?.message ||
          'Failed to record fertilizer production. Please check your inputs and try again.';
        setError(errorMsg);
        setTimeout(() => setError(null), 5000);
      },
    }
  );

  if (employeeType !== 'monitor') {
    return (
      <Box>
        <Alert severity="warning">This page is only accessible to monitors.</Alert>
      </Box>
    );
  }

  if (biogasLoading || fertilizerLoading) return <LoadingSpinner />;

  const handleOpenBiogasDialog = () => {
    if (!numericAreaId) {
      setError('Area information not available. Please contact administrator.');
      return;
    }
    setBiogasData({
      area: numericAreaId.toString(),
      production_date: new Date().toISOString().split('T')[0],
      biogas_volume: '',
      methane_percentage: '',
      energy_generated: '',
      notes: '',
    });
    setOpenBiogasDialog(true);
    setError(null);
  };

  const handleOpenFertilizerDialog = () => {
    if (!numericAreaId) {
      setError('Area information not available. Please contact administrator.');
      return;
    }
    setFertilizerData({
      area: numericAreaId.toString(),
      production_date: new Date().toISOString().split('T')[0],
      fertilizer_type: 'compost',
      quantity_produced: '',
      quality_grade: 'A',
      notes: '',
    });
    setOpenFertilizerDialog(true);
    setError(null);
  };

  const handleSubmitBiogas = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccess(null);
    
    const volume = parseFloat(biogasData.biogas_volume);
    const methane = parseFloat(biogasData.methane_percentage);
    const energy = parseFloat(biogasData.energy_generated);

    if (!biogasData.area || !biogasData.production_date) {
      setError('Please fill in all required fields (area and production date)');
      return;
    }

    if (!biogasData.biogas_volume || isNaN(volume) || volume <= 0) {
      setError('Please enter a valid biogas volume (greater than 0)');
      return;
    }

    const payload = {
      area: Number(biogasData.area),
      production_date: biogasData.production_date,
      biogas_volume: volume,
      methane_percentage: isNaN(methane) ? 0 : methane,
      energy_generated: isNaN(energy) ? 0 : energy,
      notes: biogasData.notes || '',
    };

    console.log('[RecordProduction] Submitting biogas production:', payload);
    createBiogasMutation.mutate(payload);
  };

  const handleSubmitFertilizer = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setSuccess(null);
    
    const quantity = parseFloat(fertilizerData.quantity_produced);

    if (!fertilizerData.area || !fertilizerData.production_date) {
      setError('Please fill in all required fields (area and production date)');
      return;
    }

    if (!fertilizerData.quantity_produced || isNaN(quantity) || quantity <= 0) {
      setError('Please enter a valid quantity (greater than 0)');
      return;
    }

    const payload = {
      area: Number(fertilizerData.area),
      production_date: fertilizerData.production_date,
      fertilizer_type: fertilizerData.fertilizer_type,
      quantity_produced: quantity,
      quality_grade: fertilizerData.quality_grade,
      notes: fertilizerData.notes || '',
    };

    console.log('[RecordProduction] Submitting fertilizer production:', payload);
    createFertilizerMutation.mutate(payload);
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Record Production</Typography>
        <Button startIcon={<Refresh />} onClick={() => {
          queryClient.invalidateQueries('biogas-production');
          queryClient.invalidateQueries('fertilizer-production');
        }}>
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
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
            <Tab label="Biogas Production" icon={<Science />} iconPosition="start" />
            <Tab label="Fertilizer Production" icon={<Timeline />} iconPosition="start" />
          </Tabs>
        </Box>

        <CardContent>
          {tabValue === 0 && (
            <Box>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">Biogas Production Records</Typography>
                <Button variant="contained" startIcon={<Add />} onClick={handleOpenBiogasDialog}>
                  Record Biogas Production
                </Button>
              </Box>
              {!biogasRecords || biogasRecords.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No biogas production records yet.
                </Typography>
              ) : (
                <Box>
                  {biogasRecords.slice(0, 10).map((record: any) => (
                    <Card key={record.id} sx={{ mb: 2 }}>
                      <CardContent>
                        <Typography variant="subtitle1">
                          {record.area_name || 'Area'} • {record.production_date}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Volume: {record.biogas_volume} m³ • Methane: {record.methane_percentage}% • Energy: {record.energy_generated} kWh
                        </Typography>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              )}
            </Box>
          )}

          {tabValue === 1 && (
            <Box>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Typography variant="h6">Fertilizer Production Records</Typography>
                <Button variant="contained" startIcon={<Add />} onClick={handleOpenFertilizerDialog}>
                  Record Fertilizer Production
                </Button>
              </Box>
              {!fertilizerRecords || fertilizerRecords.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No fertilizer production records yet.
                </Typography>
              ) : (
                <Box>
                  {fertilizerRecords.slice(0, 10).map((record: any) => (
                    <Card key={record.id} sx={{ mb: 2 }}>
                      <CardContent>
                        <Typography variant="subtitle1">
                          {record.area_name || 'Area'} • {record.production_date} • {record.fertilizer_type}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Quantity: {record.quantity_produced} kg • Quality: {record.quality_grade}
                        </Typography>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Biogas Dialog */}
      <Dialog open={openBiogasDialog} onClose={() => setOpenBiogasDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Record Biogas Production</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel>Area</InputLabel>
            <Select
              value={biogasData.area}
              onChange={(e) => setBiogasData({ ...biogasData, area: e.target.value })}
              label="Area"
              disabled
            >
              <MenuItem value={employeeAreaId}>
                {employeeAreaName}
              </MenuItem>
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Production Date"
            type="date"
            value={biogasData.production_date}
            onChange={(e) => setBiogasData({ ...biogasData, production_date: e.target.value })}
            margin="normal"
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            fullWidth
            label="Biogas Volume (m³)"
            type="number"
            value={biogasData.biogas_volume}
            onChange={(e) => setBiogasData({ ...biogasData, biogas_volume: e.target.value })}
            margin="normal"
            inputProps={{ min: 0, step: 0.01 }}
            required
          />
          <TextField
            fullWidth
            label="Methane Percentage (%)"
            type="number"
            value={biogasData.methane_percentage}
            onChange={(e) => setBiogasData({ ...biogasData, methane_percentage: e.target.value })}
            margin="normal"
            inputProps={{ min: 0, max: 100, step: 0.01 }}
          />
          <TextField
            fullWidth
            label="Energy Generated (kWh)"
            type="number"
            value={biogasData.energy_generated}
            onChange={(e) => setBiogasData({ ...biogasData, energy_generated: e.target.value })}
            margin="normal"
            inputProps={{ min: 0, step: 0.01 }}
          />
          <TextField
            fullWidth
            label="Notes (Optional)"
            multiline
            rows={3}
            value={biogasData.notes}
            onChange={(e) => setBiogasData({ ...biogasData, notes: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenBiogasDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={(e) => handleSubmitBiogas(e)}
            disabled={createBiogasMutation.isLoading}
            startIcon={<Science />}
            type="button"
          >
            {createBiogasMutation.isLoading ? 'Recording...' : 'Record Production'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Fertilizer Dialog */}
      <Dialog open={openFertilizerDialog} onClose={() => setOpenFertilizerDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Record Fertilizer Production</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel>Area</InputLabel>
            <Select
              value={fertilizerData.area}
              onChange={(e) => setFertilizerData({ ...fertilizerData, area: e.target.value })}
              label="Area"
              disabled
            >
              <MenuItem value={employeeAreaId}>
                {employeeAreaName}
              </MenuItem>
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Production Date"
            type="date"
            value={fertilizerData.production_date}
            onChange={(e) => setFertilizerData({ ...fertilizerData, production_date: e.target.value })}
            margin="normal"
            InputLabelProps={{ shrink: true }}
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Fertilizer Type</InputLabel>
            <Select
              value={fertilizerData.fertilizer_type}
              onChange={(e) => setFertilizerData({ ...fertilizerData, fertilizer_type: e.target.value })}
              label="Fertilizer Type"
            >
              <MenuItem value="compost">Compost</MenuItem>
              <MenuItem value="organic">Organic Fertilizer</MenuItem>
              <MenuItem value="bio_fertilizer">Bio Fertilizer</MenuItem>
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Quantity Produced (kg)"
            type="number"
            value={fertilizerData.quantity_produced}
            onChange={(e) => setFertilizerData({ ...fertilizerData, quantity_produced: e.target.value })}
            margin="normal"
            inputProps={{ min: 0, step: 0.01 }}
            required
          />
          <FormControl fullWidth margin="normal">
            <InputLabel>Quality Grade</InputLabel>
            <Select
              value={fertilizerData.quality_grade}
              onChange={(e) => setFertilizerData({ ...fertilizerData, quality_grade: e.target.value })}
              label="Quality Grade"
            >
              <MenuItem value="A">A (Excellent)</MenuItem>
              <MenuItem value="B">B (Good)</MenuItem>
              <MenuItem value="C">C (Average)</MenuItem>
            </Select>
          </FormControl>
          <TextField
            fullWidth
            label="Notes (Optional)"
            multiline
            rows={3}
            value={fertilizerData.notes}
            onChange={(e) => setFertilizerData({ ...fertilizerData, notes: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenFertilizerDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={(e) => handleSubmitFertilizer(e)}
            disabled={createFertilizerMutation.isLoading}
            startIcon={<Timeline />}
            type="button"
          >
            {createFertilizerMutation.isLoading ? 'Recording...' : 'Record Production'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RecordProduction;

