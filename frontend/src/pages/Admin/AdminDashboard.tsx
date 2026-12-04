import React, { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import SaveIcon from '@mui/icons-material/Save';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import { adminAPI, analyticsAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

const AdminDashboard: React.FC = () => {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery('admin-analytics-dashboard', async () => {
    const res = await analyticsAPI.getDashboard();
    return res || {};
  });

  const {
    data: employeesData,
    isLoading: employeesLoading,
    error: employeesError,
  } = useQuery('admin-employees', adminAPI.listEmployees);
  const { data: areasData } = useQuery('admin-areas', adminAPI.getAreas);

  const [newEmployee, setNewEmployee] = useState({
    username: '',
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    password: 'DemoPass123!',
    password_confirm: 'DemoPass123!',
    employee_type: 'collector',
    area_id: '',
    salary: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const summary = data?.summary || {};
  const employees = Array.isArray(employeesData) ? employeesData : employeesData?.results || employeesData?.data || [];
  const areas = Array.isArray(areasData) ? areasData : areasData?.results || areasData?.data || [];

  const stats = [
    { 
      title: 'Total Waste Collected', 
      value: `${summary.total_waste_collected ?? 0} kg`, 
      color: '#2e7d32' 
    },
    { 
      title: 'Biogas Produced', 
      value: `${summary.biogas_produced ?? 0} m³`, 
      color: '#1976d2' 
    },
    { 
      title: 'Fertilizer Produced', 
      value: `${summary.fertilizer_produced ?? 0} kg`, 
      color: '#ed6c02' 
    },
    { 
      title: 'Efficiency Rate', 
      value: `${summary.efficiency_rate ?? 0}%`, 
      color: '#9c27b0' 
    },
  ];

  const createEmployeeMutation = useMutation(adminAPI.createEmployee, {
    onSuccess: () => {
      setFormSuccess('Employee created successfully.');
      setFormError(null);
      setNewEmployee({
        username: '',
        first_name: '',
        last_name: '',
        email: '',
        phone_number: '',
        password: 'DemoPass123!',
        password_confirm: 'DemoPass123!',
        employee_type: 'collector',
        area_id: '',
        salary: '',
      });
      queryClient.invalidateQueries('admin-employees');
      setTimeout(() => setFormSuccess(null), 3000);
    },
    onError: (err: any) => {
      setFormError(err?.response?.data?.error || 'Failed to create employee');
      setTimeout(() => setFormError(null), 4000);
    },
  });

  const updateEmployeeMutation = useMutation(
    ({ id, updates }: { id: number; updates: any }) => adminAPI.updateEmployee(id, updates),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-employees');
      },
    }
  );

  const deleteEmployeeMutation = useMutation(
    (id: number) => adminAPI.deleteEmployee(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries('admin-employees');
      },
    }
  );

  const handleCreateEmployee = () => {
    setFormError(null);
    if (!newEmployee.area_id) {
      setFormError('Please select an area for the new employee.');
      return;
    }
    if (newEmployee.password !== newEmployee.password_confirm) {
      setFormError('Passwords do not match.');
      return;
    }

    createEmployeeMutation.mutate({
      ...newEmployee,
      area_id: Number(newEmployee.area_id),
      salary: newEmployee.salary ? Number(newEmployee.salary) : undefined,
    });
  };

  const handleUpdateEmployee = (id: number, updates: Record<string, any>) => {
    updateEmployeeMutation.mutate({ id, updates });
  };

  const handleDeleteEmployee = (id: number) => {
    deleteEmployeeMutation.mutate(id);
  };

  if (isLoading) return <LoadingSpinner />;
  if (error) return <div>Error loading analytics</div>;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Admin Dashboard
      </Typography>

      <Grid container spacing={3}>
        {stats.map((s, i) => (
          <Grid item xs={12} sm={6} md={3} key={i}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>{s.title}</Typography>
                <Typography variant="h4" color="primary">{s.value}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                System Overview
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h5" color="primary">95%</Typography>
                    <Typography variant="body2" color="text.secondary">Collection Efficiency</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h5" color="success.main">88%</Typography>
                    <Typography variant="body2" color="text.secondary">Processing Rate</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h5" color="warning.main">92%</Typography>
                    <Typography variant="body2" color="text.secondary">Employee Attendance</Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} md={3}>
                  <Paper sx={{ p: 2, textAlign: 'center' }}>
                    <Typography variant="h5" color="info.main">76%</Typography>
                    <Typography variant="body2" color="text.secondary">Waste Reduction</Typography>
                  </Paper>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Metrics (last 30 days)
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Metric</TableCell>
                    <TableCell align="right">Value</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(data?.performance_metrics || []).map((m: any, idx: number) => (
                    <TableRow key={idx}>
                      <TableCell>{m?.date}</TableCell>
                      <TableCell>{m?.metric_type}</TableCell>
                      <TableCell align="right">
                        {m?.value} {m?.unit}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12}>
  <Card>
    <CardContent>
      <>
        <Typography variant="h6" gutterBottom>
          Staff Management
        </Typography>

        {formError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setFormError(null)}>
            {formError}
          </Alert>
        )}

        {formSuccess && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setFormSuccess(null)}>
            {formSuccess}
          </Alert>
        )}

        <Box
          component="form"
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' },
            gap: 2,
            mb: 3,
          }}
          onSubmit={(e) => {
            e.preventDefault();
            handleCreateEmployee();
          }}
        >
          <TextField
            label="Username"
            value={newEmployee.username}
            onChange={(e) => setNewEmployee((prev) => ({ ...prev, username: e.target.value }))}
            required
          />
          <TextField
            label="Email"
            type="email"
            value={newEmployee.email}
            onChange={(e) => setNewEmployee((prev) => ({ ...prev, email: e.target.value }))}
            required
          />
          <TextField
            label="First Name"
            value={newEmployee.first_name}
            onChange={(e) => setNewEmployee((prev) => ({ ...prev, first_name: e.target.value }))}
            required
          />
          <TextField
            label="Last Name"
            value={newEmployee.last_name}
            onChange={(e) => setNewEmployee((prev) => ({ ...prev, last_name: e.target.value }))}
            required
          />
          <TextField
            label="Phone Number"
            value={newEmployee.phone_number}
            onChange={(e) => setNewEmployee((prev) => ({ ...prev, phone_number: e.target.value }))}
            required
          />
          <FormControl>
            <InputLabel>Role</InputLabel>
            <Select
              label="Role"
              value={newEmployee.employee_type}
              onChange={(e) =>
                setNewEmployee((prev) => ({ ...prev, employee_type: e.target.value as string }))
              }
            >
              <MenuItem value="collector">Collector</MenuItem>
              <MenuItem value="sorter">Sorter</MenuItem>
              <MenuItem value="lister">Lister</MenuItem>
              <MenuItem value="monitor">Monitor</MenuItem>
            </Select>
          </FormControl>
          <FormControl>
            <InputLabel>Area</InputLabel>
            <Select
              label="Area"
              value={newEmployee.area_id}
              onChange={(e) =>
                setNewEmployee((prev) => ({ ...prev, area_id: e.target.value as string }))
              }
            >
              {areas.map((area: any) => (
                <MenuItem key={area.id} value={area.id}>
                  {area.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Salary (optional)"
            type="number"
            value={newEmployee.salary}
            onChange={(e) => setNewEmployee((prev) => ({ ...prev, salary: e.target.value }))}
          />
          <TextField
            label="Password"
            type="password"
            value={newEmployee.password}
            onChange={(e) => setNewEmployee((prev) => ({ ...prev, password: e.target.value }))}
          />
          <TextField
            label="Confirm Password"
            type="password"
            value={newEmployee.password_confirm}
            onChange={(e) =>
              setNewEmployee((prev) => ({ ...prev, password_confirm: e.target.value }))
            }
          />
          <Box display="flex" alignItems="center">
            <Button
              type="submit"
              variant="contained"
              startIcon={<PersonAddAlt1Icon />}
              disabled={createEmployeeMutation.isLoading}
            >
              {createEmployeeMutation.isLoading ? 'Adding...' : 'Add Employee'}
            </Button>
          </Box>
        </Box>

        {employeesError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Unable to load employees.
          </Alert>
        )}

        {employeesLoading ? (
          <LoadingSpinner />
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>Area</TableCell>
                <TableCell>Salary</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {employees.map((emp: any) => (
                <TableRow key={emp.id}>
                  <TableCell>
                    {emp.user?.first_name} {emp.user?.last_name}
                    <Typography variant="caption" color="text.secondary" display="block">
                      {emp.user?.email}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Select
                      size="small"
                      value={emp.employee_type}
                      onChange={(e) =>
                        handleUpdateEmployee(emp.id, { employee_type: e.target.value })
                      }
                    >
                      <MenuItem value="collector">Collector</MenuItem>
                      <MenuItem value="sorter">Sorter</MenuItem>
                      <MenuItem value="lister">Lister</MenuItem>
                      <MenuItem value="monitor">Monitor</MenuItem>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Select
                      size="small"
                      value={emp.area || ''}
                      onChange={(e) =>
                        handleUpdateEmployee(emp.id, { area: Number(e.target.value) })
                      }
                    >
                      {areas.map((area: any) => (
                        <MenuItem key={area.id} value={area.id}>
                          {area.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell>{emp.salary ?? '—'}</TableCell>
                  <TableCell>
                    <Chip
                      label={emp.is_active ? 'Active' : 'Inactive'}
                      color={emp.is_active ? 'success' : 'default'}
                      size="small"
                      sx={{ mr: 1 }}
                    />
                    <Button
                      size="small"
                      startIcon={<SaveIcon />}
                      onClick={() =>
                        handleUpdateEmployee(emp.id, { is_active: !emp.is_active })
                      }
                    >
                      Toggle
                    </Button>
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      color="error"
                      onClick={() => handleDeleteEmployee(emp.id)}
                      disabled={deleteEmployeeMutation.isLoading}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </>
    </CardContent>
  </Card>
</Grid>

      </Grid>
    </Box>
  );
};

export default AdminDashboard;
