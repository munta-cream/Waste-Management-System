import React from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Paper,
} from '@mui/material';
import {
  Dashboard,
  Assignment,
  Schedule,
  Analytics,
  ShoppingCart,
  Person,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const SimpleDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const getDashboardData = () => {
    if (user?.user_type === 'admin') {
      return {
        title: 'Admin Dashboard',
        stats: [
          { title: 'Total Users', value: 150, icon: <Person />, color: '#1976d2' },
          { title: 'Active Employees', value: 25, icon: <Assignment />, color: '#2e7d32' },
          { title: 'Pending Requests', value: 8, icon: <Schedule />, color: '#ed6c02' },
          { title: 'System Analytics', value: 'Live', icon: <Analytics />, color: '#9c27b0' },
        ],
        quickActions: [
          { title: 'View Analytics', action: () => navigate('/admin/analytics') },
          { title: 'Manage Users', action: () => navigate('/admin/users') },
          { title: 'Generate Reports', action: () => navigate('/admin/reports') },
        ]
      };
    } else if (user?.user_type === 'client') {
      return {
        title: 'Client Dashboard',
        stats: [
          { title: 'Waste Bags', value: 12, icon: <Assignment />, color: '#2e7d32' },
          { title: 'Pickup Requests', value: 3, icon: <Schedule />, color: '#1976d2' },
          { title: 'Points Earned', value: 450, icon: <Analytics />, color: '#ed6c02' },
          { title: 'This Month', value: 'Active', icon: <Person />, color: '#9c27b0' },
        ],
        quickActions: [
          { title: 'Add Waste Bag', action: () => navigate('/client/waste-bags') },
          { title: 'Schedule Pickup', action: () => navigate('/client/pickup') },
          { title: 'View History', action: () => navigate('/client/history') },
        ]
      };
    } else if (user?.user_type === 'employee') {
      return {
        title: 'Employee Dashboard',
        stats: [
          { title: 'Today\'s Tasks', value: 5, icon: <Assignment />, color: '#2e7d32' },
          { title: 'Hours Worked', value: '8.5', icon: <Schedule />, color: '#1976d2' },
          { title: 'Collections', value: 23, icon: <Analytics />, color: '#ed6c02' },
          { title: 'Status', value: 'Active', icon: <Person />, color: '#9c27b0' },
        ],
        quickActions: [
          { title: 'Check In/Out', action: () => navigate('/employee/attendance') },
          { title: 'View Shifts', action: () => navigate('/employee/shifts') },
          { title: 'Request Leave', action: () => navigate('/employee/leave') },
        ]
      };
    }
    return {
      title: 'Dashboard',
      stats: [],
      quickActions: []
    };
  };

  const dashboardData = getDashboardData();

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        {dashboardData.title}
      </Typography>
      
      <Grid container spacing={3}>
        {/* Statistics Cards */}
        {dashboardData.stats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  <Box
                    sx={{
                      backgroundColor: stat.color,
                      color: 'white',
                      borderRadius: '50%',
                      p: 1,
                      mr: 2,
                    }}
                  >
                    {stat.icon}
                  </Box>
                  <Typography variant="h6">{stat.title}</Typography>
                </Box>
                <Typography variant="h3" color="primary">
                  {stat.value}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}

        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box display="flex" flexDirection="column" gap={2}>
                {dashboardData.quickActions.map((action, index) => (
                  <Button
                    key={index}
                    variant="contained"
                    fullWidth
                    onClick={action.action}
                    sx={{ justifyContent: 'flex-start' }}
                  >
                    {action.title}
                  </Button>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* E-commerce Access */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                E-commerce Store
              </Typography>
              <Typography variant="body2" color="text.secondary" mb={2}>
                Browse and purchase waste by-products like biogas and fertilizer
              </Typography>
              <Button
                variant="outlined"
                startIcon={<ShoppingCart />}
                fullWidth
                onClick={() => navigate('/ecommerce/dashboard')}
              >
                Visit Store
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent Activity */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Activity
              </Typography>
              <List>
                <ListItem>
                  <ListItemIcon>
                    <Assignment color="primary" />
                  </ListItemIcon>
                  <ListItemText
                    primary="System initialized successfully"
                    secondary="Just now"
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <Schedule color="success" />
                  </ListItemIcon>
                  <ListItemText
                    primary="Welcome to the Waste Management System"
                    secondary="Today"
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <Analytics color="warning" />
                  </ListItemIcon>
                  <ListItemText
                    primary="All systems operational"
                    secondary="Today"
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SimpleDashboard;

