import React, { useState } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  Person,
  Assignment,
  Analytics,
  ShoppingCart,
  Settings,
  Logout,
  Notifications,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from 'react-query';
import { employeeAPI } from '../../services/api';

const drawerWidth = 240;

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const { data: employeeData } = useQuery(
    'employee-dashboard-for-layout',
    async () => {
      if (user?.user_type === 'employee') {
        const res = await employeeAPI.getDashboard();
        return res || {};
      }
      return null;
    },
    { enabled: user?.user_type === 'employee' }
  );

  const getMenuItems = () => {
    if (user?.user_type === 'client') {
      return [
        { text: 'Dashboard', icon: <Dashboard />, path: '/client/dashboard' },
        { text: 'Waste Bags', icon: <Assignment />, path: '/client/waste-bags' },
        { text: 'Pickup Requests', icon: <Assignment />, path: '/client/pickup-requests' },
        { text: 'Profile', icon: <Person />, path: '/client/profile' },
      ];
    }
    if (user?.user_type === 'employee') {
      // When reading employeeData, coerce to any to avoid TS property errors from unknown payload
      const employeeAny: any = employeeData || {};
      const employeeType =
        employeeAny?.employee?.employee_type || employeeAny?.employee_type || '';
      // use employeeType for menu logic
      const baseItems = [
        { text: 'Dashboard', icon: <Dashboard />, path: '/employee/dashboard' },
        { text: 'Shifts', icon: <Assignment />, path: '/employee/shifts' },
        { text: 'Attendance', icon: <Assignment />, path: '/employee/attendance' },
        { text: 'Leave Requests', icon: <Assignment />, path: '/employee/leave-requests' },
      ];
      
      if (employeeType === 'collector') {
        baseItems.push({ text: 'Complete Pickup', icon: <Assignment />, path: '/employee/complete-pickup' });
      } else if (employeeType === 'sorter') {
        baseItems.push({ text: 'Create Sorting', icon: <Assignment />, path: '/employee/create-sorting' });
      } else if (employeeType === 'lister') {
        baseItems.push({ text: 'Create Inventory', icon: <Assignment />, path: '/employee/create-inventory' });
      } else if (employeeType === 'monitor') {
        baseItems.push(
          { text: 'Record Production', icon: <Assignment />, path: '/employee/record-production' },
          { text: 'Manage Products', icon: <ShoppingCart />, path: '/ecommerce/manage-products' }
        );
      }
      
      baseItems.push({ text: 'Profile', icon: <Person />, path: '/employee/profile' });
      return baseItems;
    }
    if (user?.user_type === 'admin') {
      return [
        { text: 'Dashboard', icon: <Dashboard />, path: '/admin/dashboard' },
        { text: 'Analytics', icon: <Analytics />, path: '/admin/analytics' },
        { text: 'Reports', icon: <Assignment />, path: '/admin/reports' },
        { text: 'Approvals', icon: <Assignment />, path: '/admin/approvals' },
        { text: 'E-commerce', icon: <ShoppingCart />, path: '/ecommerce/dashboard' },
        { text: 'Settings', icon: <Settings />, path: '/admin/settings' },
      ];
    }
    return [{ text: 'Dashboard', icon: <Dashboard />, path: '/' }];
  };

  const drawer = (
    <Box>
      <Toolbar>
        <Typography variant="h6" noWrap component="div">
          Waste Management
        </Typography>
      </Toolbar>
      <Divider />
      <List>
        {getMenuItems().map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              selected={location.pathname === item.path}
              onClick={() => {
                navigate(item.path);
                if (isMobile) {
                  setMobileOpen(false);
                }
              }}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      {(() => {
        const employeeProfile = (user as any)?.employee_profile;
        const showEcommerceMenu =
          user?.user_type === 'admin' ||
          (user?.user_type === 'employee' && employeeProfile?.employee_type === 'monitor');

        if (!showEcommerceMenu) {
          return null;
        }

        return (
          <>
            <Divider />
            <List>
              <ListItem disablePadding>
                <ListItemButton onClick={() => navigate('/ecommerce/dashboard')}>
                  <ListItemIcon>
                    <ShoppingCart />
                  </ListItemIcon>
                  <ListItemText primary="E-commerce" />
                </ListItemButton>
              </ListItem>
            </List>
          </>
        );
      })()}
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            {user?.user_type === 'client' && 'Client Portal'}
            {user?.user_type === 'employee' && 'Employee Portal'}
            {user?.user_type === 'admin' && 'Admin Portal'}
          </Typography>
          <IconButton color="inherit" sx={{ mr: 2 }}>
            <Notifications />
          </IconButton>
          <IconButton
            size="large"
            edge="end"
            aria-label="account of current user"
            aria-controls="primary-search-account-menu"
            aria-haspopup="true"
            onClick={handleProfileMenuOpen}
            color="inherit"
          >
            <Avatar sx={{ width: 32, height: 32 }}>
              {user?.first_name?.charAt(0) || user?.username?.charAt(0)}
            </Avatar>
          </IconButton>
        </Toolbar>
      </AppBar>
      
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleProfileMenuClose}
        onClick={handleProfileMenuClose}
      >
        <MenuItem onClick={() => navigate('/profile')}>
          <ListItemIcon>
            <Person fontSize="small" />
          </ListItemIcon>
          Profile
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <ListItemIcon>
            <Logout fontSize="small" />
          </ListItemIcon>
          Logout
        </MenuItem>
      </Menu>

      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        aria-label="mailbox folders"
      >
        <Drawer
          variant={isMobile ? 'temporary' : 'permanent'}
          open={isMobile ? mobileOpen : true}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
            },
          }}
        >
          {drawer}
        </Drawer>
      </Box>
      
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { md: `calc(100% - ${drawerWidth}px)` },
          mt: 8,
        }}
      >
        {children}
      </Box>
    </Box>
  );
};

export default Layout;
