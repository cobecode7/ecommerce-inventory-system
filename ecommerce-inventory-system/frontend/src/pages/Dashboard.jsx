import { useEffect, useState } from 'react';
import { healthAPI, analyticsAPI, alertsAPI } from '../services/api';
import { TrendingUp, TrendingDown, Package, AlertTriangle, DollarSign, Activity } from 'lucide-react';

export default function Dashboard() {
  const [health, setHealth] = useState(null);
  const [kpis, setKPIs] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [healthRes, alertsRes] = await Promise.all([
        healthAPI.check(),
        alertsAPI.getAlerts()
      ]);
      
      setHealth(healthRes.data);
      
      if (alertsRes.data.success) {
        setAlerts(alertsRes.data.data || []);
      }
      
      // Try to get KPIs (might fail if DB not initialized)
      try {
        const kpisRes = await analyticsAPI.getKPIs();
        if (kpisRes.data.success) {
          setKPIs(kpisRes.data.data);
        }
      } catch (err) {
        console.log('KPIs not available (DB might not be initialized)');
      }
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon: Icon, trend, color = 'blue' }) => (
    <div className="card">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value || '--'}</p>
          {trend && (
            <div className={`flex items-center mt-2 text-sm ${
              trend > 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {trend > 0 ? <TrendingUp className="h-4 w-4 ml-1" /> : <TrendingDown className="h-4 w-4 ml-1" />}
              <span>{Math.abs(trend)}%</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-full bg-${color}-100`}>
          <Icon className={`h-6 w-6 text-${color}-600`} />
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">لوحة التحكم</h1>
        <p className="text-gray-600 mt-1">نظرة عامة على حالة المخزون</p>
      </div>

      {/* System Status */}
      <div className="mb-6 card">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Activity className="h-5 w-5 ml-2 text-gray-600" />
            <span className="font-medium">حالة النظام:</span>
          </div>
          <div className="flex items-center">
            <div className={`h-3 w-3 rounded-full ml-2 ${
              health?.status === 'healthy' ? 'bg-green-500' : 'bg-yellow-500'
            }`}></div>
            <span className={health?.status === 'healthy' ? 'text-green-600' : 'text-yellow-600'}>
              {health?.status === 'healthy' ? 'يعمل بشكل جيد' : 'قاعدة البيانات غير متصلة'}
            </span>
          </div>
        </div>
        {health?.database === 'disconnected' && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              📋 لتفعيل جميع الميزات، يرجى تهيئة قاعدة البيانات:
            </p>
            <code className="block mt-2 p-2 bg-yellow-100 rounded text-xs">
              npm run init-db
            </code>
          </div>
        )}
      </div>

      {/* KPIs */}
      {kpis ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <StatCard 
            title="إجمالي قيمة المخزون" 
            value={`${kpis.total_value || 0} ر.س`}
            icon={DollarSign}
            color="green"
          />
          <StatCard 
            title="عدد المنتجات" 
            value={kpis.total_products || 0}
            icon={Package}
            color="blue"
          />
          <StatCard 
            title="نسبة النفاد" 
            value={`${kpis.stockout_rate || 0}%`}
            icon={AlertTriangle}
            trend={-2.5}
            color="red"
          />
          <StatCard 
            title="معدل دوران المخزون" 
            value={kpis.turnover_rate || '--'}
            icon={Activity}
            trend={1.2}
            color="purple"
          />
        </div>
      ) : (
        <div className="card mb-6 text-center py-8">
          <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">قم بتهيئة قاعدة البيانات لعرض الإحصائيات</p>
        </div>
      )}

      {/* Recent Alerts */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">التنبيهات الأخيرة</h2>
          <span className="text-sm text-gray-500">{alerts.length} تنبيه</span>
        </div>
        
        {alerts.length > 0 ? (
          <div className="space-y-3">
            {alerts.slice(0, 5).map((alert, index) => (
              <div key={index} className={`p-3 rounded-lg border-r-4 ${
                alert.priority === 'CRITICAL' ? 'bg-red-50 border-red-500' :
                alert.priority === 'HIGH' ? 'bg-orange-50 border-orange-500' :
                alert.priority === 'MEDIUM' ? 'bg-yellow-50 border-yellow-500' :
                'bg-blue-50 border-blue-500'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <AlertTriangle className={`h-5 w-5 ml-2 ${
                      alert.priority === 'CRITICAL' ? 'text-red-600' :
                      alert.priority === 'HIGH' ? 'text-orange-600' :
                      alert.priority === 'MEDIUM' ? 'text-yellow-600' :
                      'text-blue-600'
                    }`} />
                    <div>
                      <p className="font-medium text-gray-900">{alert.message || alert.type}</p>
                      <p className="text-sm text-gray-600">{alert.product_name || 'منتج'}</p>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    alert.priority === 'CRITICAL' ? 'bg-red-200 text-red-800' :
                    alert.priority === 'HIGH' ? 'bg-orange-200 text-orange-800' :
                    alert.priority === 'MEDIUM' ? 'bg-yellow-200 text-yellow-800' :
                    'bg-blue-200 text-blue-800'
                  }`}>
                    {alert.priority}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">لا توجد تنبيهات حالياً</p>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800">خطأ: {error}</p>
        </div>
      )}
    </div>
  );
}
