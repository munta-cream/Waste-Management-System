import axios, { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios';

// CRA normally provides Node typings, but if they are missing we declare
// the minimal shape we rely on so TypeScript does not complain.
declare const process: {
  env: Record<string, string | undefined>;
};

// Always use localhost:8000 when running in browser (even in Docker)
// The browser makes requests from the user's machine, not from inside the container
const baseURL =
  process.env.REACT_APP_API_URL ||
  process.env.REACT_APP_API_BASE_BROWSER ||
  'http://localhost:8000/api';

// eslint-disable-next-line no-console
console.log('[api] baseURL =', baseURL);

const api = axios.create({
  baseURL,
  withCredentials: false,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config: AxiosRequestConfig) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    } else if (config.headers && 'Authorization' in config.headers) {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      const hadToken =
        typeof window !== 'undefined' ? Boolean(localStorage.getItem('token')) : false;
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('refresh_token');
      }

      // Avoid endless reloads when we're already on the login page
      if (hadToken && typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.replace('/login');
      }
    }
    return Promise.reject(error);
  }
);

const unwrap = <T = any>(p: Promise<any>): Promise<T> => p.then(res => res.data);

export { api, unwrap };

// Auth endpoints
export const authAPI = {
  login: (a: any, b?: any) => {
    const payload = typeof a === 'string' ? { username: a, password: b } : a;
    return unwrap(api.post('/auth/login/', payload));
  },
  logout: () => unwrap(api.post('/auth/logout/')),
  register: (payload: any) => unwrap(api.post('/auth/register/', payload)),
  getProfile: () => unwrap(api.get('/auth/profile/')),
};

export const clientAPI = {
  getDashboard: () => unwrap(api.get('/clients/dashboard/')),
  getPickupRequests: () => unwrap(api.get('/clients/pickup-requests/')),
  createPickupRequest: (payload: any) => unwrap(api.post('/clients/pickup-requests/create/', payload)),
  cancelPickupRequest: (id: number) => unwrap(api.post(`/clients/pickup-requests/${id}/cancel/`)),
  getWasteBags: () => unwrap(api.get('/clients/waste-bags/')),
  createWasteBag: (payload: any) => unwrap(api.post('/clients/waste-bags/create/', payload)),
};

export const employeeAPI = {
  getDashboard: () => unwrap(api.get('/employees/dashboard/')),
  getProfile: () => unwrap(api.get('/employees/profile/')),
  getLeaveApprovals: () => unwrap(api.get('/employees/leave-approvals/')),
  approveLeave: (id: number) => unwrap(api.post(`/employees/leave-approvals/${id}/approve/`)),
  rejectLeave: (id: number) => unwrap(api.post(`/employees/leave-approvals/${id}/reject/`)),
  createSortingRecord: (payload: any) => unwrap(api.post('/employees/sorting-records/create/', payload)),
  createInventory: (payload: any) => unwrap(api.post('/employees/inventory/create/', payload)),
  completePickup: (id: number, payload?: any) =>
    unwrap(api.post(`/employees/pickup-requests/${id}/complete/`, payload || {})),
  getBiogasProduction: () => unwrap(api.get('/waste/biogas/')),
  createBiogasProduction: (payload: any) => unwrap(api.post('/waste/biogas/create/', payload)),
  getFertilizerProduction: () => unwrap(api.get('/waste/fertilizer/')),
  createFertilizerProduction: (payload: any) => unwrap(api.post('/waste/fertilizer/create/', payload)),
  createLeaveRequest: (payload: any) => unwrap(api.post('/employees/leave-requests/create/', payload)),
  getAttendance: () => unwrap(api.get('/employees/attendance/')),
  checkIn: () => unwrap(api.post('/employees/check-in/')),
  checkOut: () => unwrap(api.post('/employees/check-out/')),
};

export const adminAPI = {
  getAreas: () => unwrap(api.get('/accounts/areas/')),
  listEmployees: () => unwrap(api.get('/employees/admin/employees/')),
  createEmployee: (payload: any) => unwrap(api.post('/employees/admin/create/', payload)),
  updateEmployee: (id: number, payload: any) =>
    unwrap(api.patch(`/employees/admin/employees/${id}/`, payload)),
  deleteEmployee: (id: number) => unwrap(api.delete(`/employees/admin/employees/${id}/delete/`)),
};

export const ecommerceAPI = {
  getProducts: () => unwrap(api.get('/ecommerce/products/')),
  getDashboard: () => unwrap(api.get('/ecommerce/dashboard/')),
  createProduct: (payload: any) => unwrap(api.post('/ecommerce/products/create/', payload)),
  updateProduct: (id: number, payload: any) => unwrap(api.put(`/ecommerce/products/${id}/`, payload)),
  deleteProduct: (id: number) => unwrap(api.delete(`/ecommerce/products/${id}/`)),
  getOrders: () => unwrap(api.get('/ecommerce/orders/')),
  getCart: () => unwrap(api.get('/ecommerce/cart/')),
  addToCart: (payload: any) => unwrap(api.post('/ecommerce/cart/add/', payload)),
  removeFromCart: (payload: any) => unwrap(api.post('/ecommerce/cart/remove/', payload)),
  updateCartItem: (payload: any) => unwrap(api.post('/ecommerce/cart/update/', payload)),
  getManageProducts: () => unwrap(api.get('/ecommerce/manage/products/')),
  getInventory: () => unwrap(api.get('/ecommerce/manage/inventory/')),
};

export const wasteAPI = {
  getWasteTypes: () => unwrap(api.get('/waste/types/')),
  createInventory: (payload: any) => unwrap(api.post('/waste/inventory/create/', payload)),
  getInventory: () => unwrap(api.get('/waste/inventory/')),
};

export const analyticsAPI = {
  getStats: () => unwrap(api.get('/analytics/stats/')),
  getDashboard: () => unwrap(api.get('/analytics/dashboard/')),
  getReports: () => unwrap(api.get('/analytics/reports/')),
  createReport: (payload: any) => unwrap(api.post('/analytics/reports/create/', payload)),
  downloadReport: (id: number) => unwrap(api.get(`/analytics/reports/${id}/download/`)),
};
