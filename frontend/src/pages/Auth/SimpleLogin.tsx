import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Alert,
  Container,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const SimpleLogin: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userType, setUserType] = useState('admin');

  const handleLogin = async () => {
    setLoading(true);
    setError('');

    try {
      // Simple login with predefined users
      const credentials = {
        admin: { username: 'admin', password: 'admin123' },
        client: { username: 'client', password: 'client123' },
        employee: { username: 'employee', password: 'employee123' }
      };

      const { username, password } = credentials[userType as keyof typeof credentials];
      await login(username, password);
      toast.success('Login successful!');
      navigate('/');
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="sm">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper
          elevation={3}
          sx={{
            padding: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <Typography component="h1" variant="h4" gutterBottom>
            🗑️ Waste Management System
          </Typography>
          <Typography component="h2" variant="h5" gutterBottom>
            Quick Login
          </Typography>

          {error && (
            <Alert severity="error" sx={{ width: '100%', mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box sx={{ width: '100%', mb: 3 }}>
            <FormControl fullWidth>
              <InputLabel id="user-type-label">Login As</InputLabel>
              <Select
                labelId="user-type-label"
                value={userType}
                label="Login As"
                onChange={(e) => setUserType(e.target.value)}
              >
                <MenuItem value="admin">Admin (Full Access)</MenuItem>
                <MenuItem value="client">Client (Waste Contributor)</MenuItem>
                <MenuItem value="employee">Employee (Worker)</MenuItem>
              </Select>
            </FormControl>
          </Box>

          <Button
            onClick={handleLogin}
            fullWidth
            variant="contained"
            sx={{ mt: 3, mb: 2 }}
            disabled={loading}
            size="large"
          >
            {loading ? 'Logging In...' : 'Quick Login'}
          </Button>

          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            <strong>Demo Credentials:</strong><br />
            Admin: admin/admin123<br />
            Client: client/client123<br />
            Employee: employee/employee123
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};

export default SimpleLogin;
