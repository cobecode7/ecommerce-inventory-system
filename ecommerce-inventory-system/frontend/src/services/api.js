import axios from 'axios';

// إنشاء instance من axios مع إعدادات أمنية
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor للتحقق والأمان
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    console.log(`[API Request] ${config.method.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('[API Request Error]', error);
    return Promise.reject(error);
  }
);

// Response interceptor لمعالجة الأخطاء
api.interceptors.response.use(
  (response) => {
    console.log(`[API Response] ${response.config.url} - ${response.status}`);
    return response;
  },
  (error) => {
    if (error.response) {
      console.error(`[API Error] ${error.response.status}:`, error.response.data);
      
      if (error.response.status === 401) {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    } else if (error.request) {
      console.error('[API Error] No response received:', error.request);
    } else {
      console.error('[API Error]', error.message);
    }
    
    return Promise.reject(error);
  }
);

// API methods
export const inventoryAPI = {
  getInventory: (productId, warehouseId) => {
    const params = warehouseId ? `?warehouseId=${warehouseId}` : '';
    return api.get(`/api/inventory/${productId}${params}`);
  },
  
  updateInventory: (data) => {
    return api.post('/api/inventory/update', data);
  },
  
  reserveStock: (data) => {
    return api.post('/api/inventory/reserve', data);
  },
};

export const analyticsAPI = {
  getKPIs: () => api.get('/api/analytics/kpis'),
  getDailyReport: () => api.get('/api/analytics/daily-report'),
  getCriticalProducts: (limit = 10) => 
    api.get(`/api/analytics/critical-products?limit=${limit}`),
  getABCAnalysis: () => api.get('/api/analytics/abc-analysis'),
};

export const alertsAPI = {
  checkAlerts: () => api.get('/api/alerts/check'),
  getAlerts: (priority) => {
    const params = priority ? `?priority=${priority}` : '';
    return api.get(`/api/alerts${params}`);
  },
  updateAlert: (alertId, status) => 
    api.put(`/api/alerts/${alertId}`, { status }),
};

export const warehouseAPI = {
  getTransferSuggestions: () => api.get('/api/warehouse/transfer-suggestions'),
  createTransfer: (data) => api.post('/api/warehouse/transfer', data),
  completeTransfer: (transferId) => 
    api.put(`/api/warehouse/transfer/${transferId}/complete`),
  getWarehouseStats: (warehouseId) => 
    api.get(`/api/warehouse/${warehouseId}/statistics`),
};

export const healthAPI = {
  check: () => api.get('/health'),
};

export default api;
