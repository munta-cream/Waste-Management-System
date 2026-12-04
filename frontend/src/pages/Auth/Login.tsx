import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  Link,
  Container,
  Paper,
} from '@mui/material';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import toast from 'react-hot-toast';

interface LoginForm {
  username: string;
  password: string;
}

const Login: React.FC = () => {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    setError('');

    try {
      console.log('[Login] Attempting login with:', data.username);
      const loginResponse = await login(data.username, data.password);
      console.log('[Login] Login successful, response:', loginResponse);
      
      // Get user data from response
      const userData = loginResponse?.user;
      const userType = userData?.user_type;
      
      console.log('[Login] User type detected:', userType);
      
      // Navigate based on user type - explicit routing for admin
      let redirectPath = '/';
      if (userType === 'admin') {
        redirectPath = '/admin/dashboard';
      } else if (userType === 'employee') {
        redirectPath = '/employee/dashboard';
      } else if (userType === 'client') {
        redirectPath = '/client/dashboard';
      }
      
      // If user_type is missing, navigate to root and let App.tsx handle routing
      // App.tsx will use the user from AuthContext to determine the correct dashboard
      console.log('[Login] Navigating to:', redirectPath, '(userType:', userType, ')');
      toast.success('Login successful!');
      navigate(redirectPath, { replace: true });
    } catch (err: any) {
      console.error('[Login] Error object:', err);
      const status = err?.response?.status;
      const respData = err?.response?.data;
      const errorMsg =
        respData?.detail ||
        respData?.message ||
        (typeof respData === 'object' ? JSON.stringify(respData) : respData) ||
        err?.message ||
        'Login failed';
      setError(`(${status || 'no-status'}) ${errorMsg}`);
      toast.error(errorMsg);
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
            Waste Management System
          </Typography>
          <Typography component="h2" variant="h5" gutterBottom>
            Sign In
          </Typography>

          {error && (
            <Alert severity="error" sx={{ width: '100%', mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ width: '100%' }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="username"
              label="Username"
              autoComplete="username"
              autoFocus
              {...register('username', { required: 'Username is required' })}
              error={!!errors.username}
              helperText={errors.username?.message}
            />
            <TextField
              margin="normal"
              required
              fullWidth
              label="Password"
              type="password"
              id="password"
              autoComplete="current-password"
              {...register('password', { required: 'Password is required' })}
              error={!!errors.password}
              helperText={errors.password?.message}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              disabled={loading}
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </Button>
            <Box textAlign="center">
              <Typography variant="body2">
                Don't have an account?{' '}
                <Link component={RouterLink} to="/register">
                  Sign up here
                </Link>
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default Login;
