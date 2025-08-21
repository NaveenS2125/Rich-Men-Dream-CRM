import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import './App.css';

// Components
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from './components/ui/card';
import { Badge } from './components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Textarea } from './components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Calendar } from './components/ui/calendar';
import { Avatar, AvatarImage, AvatarFallback } from './components/ui/avatar';
import { Separator } from './components/ui/separator';
import { useToast } from './hooks/use-toast';
import { Toaster } from './components/ui/toaster';

// Icons
import { 
  Home, Users, Building, Calendar as CalendarIcon, TrendingUp, 
  BarChart3, Settings, LogOut, Plus, Search, Filter, Eye,
  Phone, Mail, MapPin, DollarSign, User, Edit, Trash2,
  CheckCircle, Clock, Star, Target, PieChart
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth context
const AuthContext = React.createContext();

const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const login = async (email, password) => {
    const response = await axios.post(`${API}/auth/login`, { email, password });
    const { access_token } = response.data;
    localStorage.setItem('token', access_token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
    
    const userResponse = await axios.get(`${API}/auth/me`);
    setUser(userResponse.data);
    return userResponse.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      axios.get(`${API}/auth/me`)
        .then(response => setUser(response.data))
        .catch(() => {
          localStorage.removeItem('token');
          delete axios.defaults.headers.common['Authorization'];
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }
  
  return user ? children : <Navigate to="/login" />;
};

// Login Component
const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
      toast({
        title: "Login successful",
        description: "Welcome to Rich Men Dream CRM",
      });
    } catch (error) {
      toast({
        title: "Login failed",
        description: error.response?.data?.detail || "Invalid credentials",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  return (
    <div className="login-container">
      <div className="login-hero">
        <img 
          src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjByZWFsJTIwZXN0YXRlfGVufDB8fHx8MTc1NTc4MzExMHww&ixlib=rb-4.1.0&q=85" 
          alt="Luxury Property" 
          className="hero-image"
        />
        <div className="hero-overlay">
          <h1 className="hero-title">Rich Men Dream</h1>
          <p className="hero-subtitle">Premium Real Estate CRM</p>
        </div>
      </div>
      
      <Card className="login-card">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold text-slate-800">Welcome Back</CardTitle>
          <p className="text-slate-600 mt-2">Sign in to your account to continue</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-12"
              />
            </div>
            <Button type="submit" className="w-full h-12" disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>
          <p className="text-center text-sm text-slate-600 mt-6">
            Demo Account: admin@demo.com / password: demo123
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

// Layout Component
const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Leads', href: '/leads', icon: Users },
    { name: 'Properties', href: '/properties', icon: Building },
    { name: 'Viewings', href: '/viewings', icon: CalendarIcon },
    { name: 'Sales Pipeline', href: '/pipeline', icon: TrendingUp },
    { name: 'Reports', href: '/reports', icon: BarChart3 },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  return (
    <div className="dashboard-layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h2 className="text-xl font-bold text-white">Rich Men Dream</h2>
          <p className="text-sm text-slate-300">Premium CRM</p>
        </div>
        
        <div className="nav-items">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href;
            return (
              <button
                key={item.name}
                onClick={() => navigate(item.href)}
                className={`nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        <div className="sidebar-footer">
          <div className="user-info">
            <Avatar className="w-8 h-8">
              <AvatarFallback>{user?.name?.charAt(0) || 'U'}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="text-sm font-medium text-white">{user?.name}</p>
              <p className="text-xs text-slate-300">{user?.role}</p>
            </div>
          </div>
          <Button onClick={logout} variant="ghost" size="sm" className="text-white hover:bg-slate-700">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </nav>
      
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

// Dashboard Component
const Dashboard = () => {
  const [stats, setStats] = useState({});
  const [recentLeads, setRecentLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsResponse, leadsResponse] = await Promise.all([
          axios.get(`${API}/dashboard/stats`),
          axios.get(`${API}/leads?limit=5`)
        ]);
        setStats(statsResponse.data);
        setRecentLeads(leadsResponse.data);
      } catch (error) {
        toast({
          title: "Error loading dashboard",
          description: "Failed to load dashboard data",
          variant: "destructive",
        });
      }
      setLoading(false);
    };

    fetchDashboardData();
  }, [toast]);

  if (loading) return <div className="loading">Loading dashboard...</div>;

  const statCards = [
    { title: 'Total Leads', value: stats.total_leads, icon: Users, color: 'blue' },
    { title: 'Active Leads', value: stats.active_leads, icon: Target, color: 'green' },
    { title: 'Properties', value: stats.total_properties, icon: Building, color: 'purple' },
    { title: 'Total Commission', value: `$${stats.total_commission?.toLocaleString() || 0}`, icon: DollarSign, color: 'orange' },
  ];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back to your CRM overview</p>
      </div>

      <div className="stats-grid">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="stat-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">{stat.title}</p>
                    <p className="text-2xl font-bold text-slate-900">{stat.value || 0}</p>
                  </div>
                  <div className={`stat-icon ${stat.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="dashboard-grid">
        <Card className="recent-leads-card">
          <CardHeader>
            <CardTitle>Recent Leads</CardTitle>
          </CardHeader>
          <CardContent>
            {recentLeads.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No leads found. Add your first lead to get started!</p>
            ) : (
              <div className="space-y-4">
                {recentLeads.map((lead) => (
                  <div key={lead.id} className="lead-item">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{lead.first_name} {lead.last_name}</p>
                        <p className="text-sm text-slate-600">{lead.email}</p>
                      </div>
                      <Badge variant={
                        lead.status === 'new' ? 'default' :
                        lead.status === 'qualified' ? 'secondary' :
                        lead.status === 'closed_won' ? 'success' : 'secondary'
                      }>
                        {lead.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="property-showcase">
          <CardHeader>
            <CardTitle>Featured Properties</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="property-grid">
              <div className="property-preview">
                <img 
                  src="https://images.unsplash.com/photo-1613490493576-7fde63acd811?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwyfHxsdXh1cnklMjByZWFsJTIwZXN0YXRlfGVufDB8fHx8MTc1NTc4MzExMHww&ixlib=rb-4.1.0&q=85" 
                  alt="Featured Property" 
                  className="property-image"
                />
                <div className="property-info">
                  <p className="font-medium">Modern Luxury Home</p>
                  <p className="text-sm text-slate-600">Add properties to showcase</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Main App Component
const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="App">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<Navigate to="/dashboard" />} />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } />
            {/* Placeholder routes for other pages */}
            <Route path="/leads" element={
              <ProtectedRoute>
                <Layout>
                  <div className="page-placeholder">
                    <Users className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-slate-600 mb-2">Leads Management</h2>
                    <p className="text-slate-500">Lead management features coming next...</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/properties" element={
              <ProtectedRoute>
                <Layout>
                  <div className="page-placeholder">
                    <Building className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-slate-600 mb-2">Property Management</h2>
                    <p className="text-slate-500">Property management features coming next...</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/viewings" element={
              <ProtectedRoute>
                <Layout>
                  <div className="page-placeholder">
                    <CalendarIcon className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-slate-600 mb-2">Viewing Scheduler</h2>
                    <p className="text-slate-500">Viewing scheduler features coming next...</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/pipeline" element={
              <ProtectedRoute>
                <Layout>
                  <div className="page-placeholder">
                    <TrendingUp className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-slate-600 mb-2">Sales Pipeline</h2>
                    <p className="text-slate-500">Sales pipeline features coming next...</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/reports" element={
              <ProtectedRoute>
                <Layout>
                  <div className="page-placeholder">
                    <BarChart3 className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-slate-600 mb-2">Reports & Analytics</h2>
                    <p className="text-slate-500">Reports and analytics features coming next...</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute>
                <Layout>
                  <div className="page-placeholder">
                    <Settings className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-slate-600 mb-2">Settings</h2>
                    <p className="text-slate-500">Settings features coming next...</p>
                  </div>
                </Layout>
              </ProtectedRoute>
            } />
          </Routes>
          <Toaster />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;