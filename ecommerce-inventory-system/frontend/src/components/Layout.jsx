import { Link, useLocation } from 'react-router-dom';
import { Package, AlertTriangle, BarChart3, Warehouse, Home } from 'lucide-react';

export default function Layout({ children }) {
  const location = useLocation();
  
  const isActive = (path) => location.pathname === path;
  
  const navItems = [
    { path: '/', label: 'الرئيسية', icon: Home },
    { path: '/inventory', label: 'المخزون', icon: Package },
    { path: '/alerts', label: 'التنبيهات', icon: AlertTriangle },
    { path: '/analytics', label: 'التحليلات', icon: BarChart3 },
    { path: '/warehouses', label: 'المستودعات', icon: Warehouse },
  ];

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* Navbar */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <Package className="h-8 w-8 text-primary-600" />
                <span className="mr-2 text-xl font-bold text-gray-900">
                  نظام إدارة المخزون
                </span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4 space-x-reverse">
              <div className="text-sm text-gray-600">
                مرحباً، المسؤول
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-l min-h-screen">
          <nav className="mt-5 px-2">
            {navItems.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className={`group flex items-center px-4 py-3 text-sm font-medium rounded-md mb-1 ${
                  isActive(path)
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon className={`ml-3 h-5 w-5 ${
                  isActive(path) ? 'text-primary-600' : 'text-gray-400'
                }`} />
                {label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
