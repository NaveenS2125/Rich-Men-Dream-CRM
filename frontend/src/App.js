import React, { useState, useEffect, useContext, createContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import './App.css';

// Charts
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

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
import { Switch } from './components/ui/switch';

// Icons
import { 
  Home, Users, Building, Calendar as CalendarIcon, TrendingUp, 
  BarChart3, Settings, LogOut, Plus, Search, Filter, Eye,
  Phone, Mail, MapPin, DollarSign, User, Edit, Trash2,
  CheckCircle, Clock, Star, Target, Bell,
  Sun, Moon, Activity, Zap, AlertCircle,
  FileText, UserPlus, Calendar as Cal, TrendingDown,
  Building2, Handshake, PhoneCall, MessageSquare,
  Camera, Upload, X, Heart, Share, Bed, Bath,
  Square, Calendar as CalIcon, Tag, Info, ExternalLink,
  Trophy, Award, Banknote
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Modern Real Estate Logo Component
const RealEstateLogo = ({ size = "2rem", className = "" }) => (
  <div className={`logo-wrapper ${className}`} style={{ width: size, height: size }}>
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <rect x="3" y="11" width="18" height="11" rx="2" className="logo-building" />
      <path d="m7 21 0-6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v6" className="logo-door" />
      <path d="m14 21v-6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v6" className="logo-window" />
      <path d="M5 11 12 3l7 8" className="logo-roof" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="7" r="1" className="logo-accent" />
    </svg>
  </div>
);

// Theme Context
const ThemeContext = createContext();

const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    return savedTheme || 'light';
  });

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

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
  const { theme, toggleTheme } = useTheme();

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
    <div className={`login-container ${theme}`}>
      <div className="theme-toggle-login">
        <Button
          variant="outline"
          size="sm"
          onClick={toggleTheme}
          className="theme-toggle-btn"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </Button>
      </div>

      <div className="login-hero">
        <img 
          src="https://images.unsplash.com/photo-1602354949094-d4a7286c8f6b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwxfHxnZW9tZXRyaWMlMjBidWlsZGluZ3xlbnwwfHx8fDE3NTU4MDI4NDV8MA&ixlib=rb-4.1.0&q=85" 
          alt="Modern Architecture" 
          className="hero-image"
        />
        <div className="hero-overlay">
          <div className="logo-container">
            <RealEstateLogo size="3rem" />
            <h1 className="hero-title">Rich Men Dream</h1>
          </div>
          <p className="hero-subtitle">Premium Real Estate CRM</p>
        </div>
      </div>
      
      <Card className="login-card">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Welcome Back</CardTitle>
          <p className="text-muted-foreground mt-2">Sign in to your account to continue</p>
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
          <p className="text-center text-sm text-muted-foreground mt-6">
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
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Leads', href: '/leads', icon: Users },
    { name: 'Properties', href: '/properties', icon: Building },
    { name: 'Viewings', href: '/viewings', icon: CalendarIcon },
    { name: 'Sales Pipeline', href: '/pipeline', icon: TrendingUp },
    { name: 'Commission', href: '/commission', icon: DollarSign },
    { name: 'Communications', href: '/communications', icon: MessageSquare },
    { name: 'Documents', href: '/documents', icon: FileText },
    { name: 'Agent Tracking', href: '/agents', icon: Users },
    { name: 'Reports', href: '/reports', icon: BarChart3 },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  // Mock notifications for demo
  useEffect(() => {
    setNotifications([
      { id: 1, title: 'New Lead Added', message: 'John Smith has been added to leads', time: '2 minutes ago', type: 'info' },
      { id: 2, title: 'Viewing Scheduled', message: 'Property viewing scheduled for tomorrow', time: '1 hour ago', type: 'success' },
      { id: 3, title: 'Deal Closed', message: 'Manhattan apartment deal closed - $750k', time: '3 hours ago', type: 'success' },
    ]);
  }, []);

  return (
    <div className={`dashboard-layout ${theme}`}>
      <nav className="sidebar">
        <div className="sidebar-header">
          <div className="logo-container">
            <RealEstateLogo size="2rem" />
            <div>
              <h2 className="text-xl font-bold text-white">Rich Men Dream</h2>
              <p className="text-sm text-slate-300">Real Estate CRM</p>
            </div>
          </div>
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
          <div className="footer-actions">
            <Button onClick={toggleTheme} variant="ghost" size="sm" className="text-white hover:bg-slate-700">
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </Button>
            <Button onClick={logout} variant="ghost" size="sm" className="text-white hover:bg-slate-700">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </nav>
      
      <main className="main-content">
        <div className="top-bar">
          <div className="breadcrumb">
            <h1 className="page-title-small">
              {navigation.find(item => item.href === location.pathname)?.name || 'Dashboard'}
            </h1>
          </div>
          <div className="top-bar-actions">
            <div className="notifications-dropdown">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="notification-badge">{notifications.length}</span>
                )}
              </Button>
              {showNotifications && (
                <div className="notifications-panel">
                  <div className="notifications-header">
                    <h3 className="font-semibold">Notifications</h3>
                    <Button variant="ghost" size="sm" onClick={() => setShowNotifications(false)}>×</Button>
                  </div>
                  <div className="notifications-list">
                    {notifications.map(notification => (
                      <div key={notification.id} className="notification-item">
                        <div className={`notification-icon ${notification.type}`}>
                          <Bell className="w-4 h-4" />
                        </div>
                        <div className="notification-content">
                          <h4 className="notification-title">{notification.title}</h4>
                          <p className="notification-message">{notification.message}</p>
                          <span className="notification-time">{notification.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
};

// Enhanced Dashboard Component with Real Data
const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState({});
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/dashboard/stats`);
      setDashboardData(response.data);
    } catch (error) {
      toast({
        title: "Error loading dashboard",
        description: "Failed to load dashboard data",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDashboardData();
    // Set up polling for real-time updates every 30 seconds
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;

  // Enhanced Summary Cards
  const summaryCards = [
    { 
      title: 'Total Leads', 
      value: dashboardData.total_leads || 0, 
      icon: Users, 
      color: 'blue', 
      change: dashboardData.total_leads > 0 ? '+12%' : '0%', 
      trend: 'up' 
    },
    { 
      title: 'Active Sales', 
      value: dashboardData.active_leads || 0, 
      icon: TrendingUp, 
      color: 'green', 
      change: dashboardData.active_leads > 0 ? '+8%' : '0%', 
      trend: 'up' 
    },
    { 
      title: 'Closed Deals', 
      value: dashboardData.closed_deals || 0, 
      icon: CheckCircle, 
      color: 'purple', 
      change: dashboardData.closed_deals > 0 ? '+18%' : '0%', 
      trend: 'up' 
    },
    { 
      title: 'Total Revenue', 
      value: `$${(dashboardData.total_revenue || 0).toLocaleString()}`, 
      icon: DollarSign, 
      color: 'orange', 
      change: dashboardData.total_revenue > 0 ? '+24%' : '0%', 
      trend: 'up' 
    },
    { 
      title: 'Active Properties', 
      value: dashboardData.available_properties || 0, 
      icon: Building2, 
      color: 'indigo', 
      change: dashboardData.available_properties > 0 ? '+5%' : '0%', 
      trend: 'up' 
    },
    { 
      title: 'Emails Sent', 
      value: dashboardData.emails_sent || 0, 
      icon: Mail, 
      color: 'pink', 
      change: dashboardData.emails_sent > 0 ? '+15%' : '0%', 
      trend: 'up' 
    }
  ];

  // Prepare chart data from real API data
  const monthlyData = dashboardData.monthly_data || [];
  
  const propertyTypesData = Object.entries(dashboardData.properties_by_type || {}).map(([type, count], index) => ({
    name: type.charAt(0).toUpperCase() + type.slice(1),
    value: count,
    fill: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]
  })).filter(item => item.value > 0);

  const leadVsDealsData = [{
    name: 'Performance',
    'Leads Generated': dashboardData.total_leads || 0,
    'Closed Deals': dashboardData.closed_deals || 0,
    'Active Properties': dashboardData.available_properties || 0
  }];

  const agentActivityData = [{
    name: 'Activities',
    'Calls Made': dashboardData.calls_made || 0,
    'Emails Sent': dashboardData.emails_sent || 0,
    'Meetings': dashboardData.meetings_scheduled || 0
  }];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back to your CRM overview</p>
        </div>
        <div className="dashboard-actions">
          <Button variant="outline" className="gap-2" onClick={fetchDashboardData}>
            <Activity className="w-4 h-4" />
            Refresh Data
          </Button>
          <Button className="gap-2" onClick={() => navigate('/leads')}>
            <UserPlus className="w-4 h-4" />
            Add New Lead
          </Button>
        </div>
      </div>

      {/* Enhanced Summary Cards */}
      <div className="summary-cards-grid">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title} className="summary-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{card.title}</p>
                    <p className="text-2xl font-bold">{card.value}</p>
                    <div className={`flex items-center gap-1 mt-2 text-sm ${card.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                      {card.trend === 'up' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      <span>{card.change}</span>
                    </div>
                  </div>
                  <div className={`summary-icon ${card.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Enhanced Charts Grid */}
      <div className="charts-container">
        {/* Sales Performance Chart */}
        <Card className="chart-card sales-performance-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Sales Performance (Monthly)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#3b82f6" 
                  fill="#3b82f6" 
                  fillOpacity={0.6}
                  name="Revenue ($)"
                />
                <Area 
                  type="monotone" 
                  dataKey="commission" 
                  stroke="#10b981" 
                  fill="#10b981" 
                  fillOpacity={0.6}
                  name="Commission ($)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Property Types Distribution */}
        <Card className="chart-card property-types-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Property Types Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              {propertyTypesData.length > 0 ? (
                <PieChart>
                  <Pie
                    data={propertyTypesData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {propertyTypesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <Building2 className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>No properties added yet</p>
                  </div>
                </div>
              )}
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Leads vs Closed Deals */}
        <Card className="chart-card leads-deals-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5" />
              Leads Generated vs Closed Deals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={leadVsDealsData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Bar dataKey="Leads Generated" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Closed Deals" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Active Properties" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Agent Activity */}
        <Card className="chart-card agent-activity-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Agent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={agentActivityData}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: theme === 'dark' ? '#1e293b' : '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px'
                  }}
                />
                <Legend />
                <Bar dataKey="Calls Made" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Emails Sent" fill="#ec4899" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Meetings" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity Section */}
      <div className="dashboard-bottom">
        <Card className="recent-activity-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="activity-list">
              <div className="activity-item">
                <div className="activity-icon success">
                  <CheckCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium">Deal closed</p>
                  <p className="text-sm text-muted-foreground">Manhattan apartment - ${(dashboardData.total_revenue || 750000).toLocaleString()}</p>
                  <span className="text-xs text-muted-foreground">2 hours ago</span>
                </div>
              </div>
              <div className="activity-item">
                <div className="activity-icon info">
                  <Cal className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium">Viewing scheduled</p>
                  <p className="text-sm text-muted-foreground">Brooklyn townhouse with John Smith</p>
                  <span className="text-xs text-muted-foreground">4 hours ago</span>
                </div>
              </div>
              <div className="activity-item">
                <div className="activity-icon warning">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium">New lead added</p>
                  <p className="text-sm text-muted-foreground">{dashboardData.total_leads || 0} leads in system</p>
                  <span className="text-xs text-muted-foreground">6 hours ago</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="quick-stats-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Quick Stats
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="quick-stats-list">
              <div className="stat-item">
                <PhoneCall className="w-5 h-5 text-blue-500" />
                <div>
                  <p className="font-semibold">{dashboardData.calls_made || 0}</p>
                  <p className="text-sm text-muted-foreground">Calls Made</p>
                </div>
              </div>
              <div className="stat-item">
                <MessageSquare className="w-5 h-5 text-green-500" />
                <div>
                  <p className="font-semibold">{dashboardData.emails_sent || 0}</p>
                  <p className="text-sm text-muted-foreground">Emails Sent</p>
                </div>
              </div>
              <div className="stat-item">
                <Handshake className="w-5 h-5 text-purple-500" />
                <div>
                  <p className="font-semibold">{dashboardData.meetings_scheduled || 0}</p>
                  <p className="text-sm text-muted-foreground">Meetings</p>
                </div>
              </div>
              <div className="stat-item">
                <Building2 className="w-5 h-5 text-orange-500" />
                <div>
                  <p className="font-semibold">{dashboardData.total_properties || 0}</p>
                  <p className="text-sm text-muted-foreground">Properties</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Leads Management Component (keeping existing functionality)
const LeadsPage = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    budget_min: '',
    budget_max: '',
    preferred_location: '',
    property_type: '',
    notes: ''
  });

  const statusOptions = [
    { value: 'new', label: 'New', color: 'bg-blue-100 text-blue-800' },
    { value: 'contacted', label: 'Contacted', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'qualified', label: 'Qualified', color: 'bg-green-100 text-green-800' },
    { value: 'viewing_scheduled', label: 'Viewing Scheduled', color: 'bg-purple-100 text-purple-800' },
    { value: 'offer_made', label: 'Offer Made', color: 'bg-indigo-100 text-indigo-800' },
    { value: 'closed_won', label: 'Closed Won', color: 'bg-green-100 text-green-800' },
    { value: 'closed_lost', label: 'Closed Lost', color: 'bg-red-100 text-red-800' }
  ];

  const propertyTypes = [
    { value: 'apartment', label: 'Apartment' },
    { value: 'house', label: 'House' },
    { value: 'condo', label: 'Condo' },
    { value: 'townhouse', label: 'Townhouse' },
    { value: 'commercial', label: 'Commercial' }
  ];

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/leads`);
      setLeads(response.data);
    } catch (error) {
      toast({
        title: "Error loading leads",
        description: "Failed to fetch leads data",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const leadData = {
        ...formData,
        budget_min: formData.budget_min ? parseFloat(formData.budget_min) : null,
        budget_max: formData.budget_max ? parseFloat(formData.budget_max) : null,
      };

      if (editingLead) {
        await axios.put(`${API}/leads/${editingLead.id}`, leadData);
        toast({
          title: "Lead updated",
          description: "Lead has been updated successfully",
        });
      } else {
        await axios.post(`${API}/leads`, leadData);
        toast({
          title: "Lead created",
          description: "New lead has been added successfully",
        });
      }

      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        budget_min: '',
        budget_max: '',
        preferred_location: '',
        property_type: '',
        notes: ''
      });
      setShowAddForm(false);
      setEditingLead(null);
      fetchLeads();
    } catch (error) {
      toast({
        title: editingLead ? "Error updating lead" : "Error creating lead",
        description: error.response?.data?.detail || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (lead) => {
    setEditingLead(lead);
    setFormData({
      first_name: lead.first_name || '',
      last_name: lead.last_name || '',
      email: lead.email || '',
      phone: lead.phone || '',
      budget_min: lead.budget_min || '',
      budget_max: lead.budget_max || '',
      preferred_location: lead.preferred_location || '',
      property_type: lead.property_type || '',
      notes: lead.notes || ''
    });
    setShowAddForm(true);
  };

  const handleDelete = async (leadId) => {
    if (!window.confirm('Are you sure you want to delete this lead?')) return;
    
    try {
      await axios.delete(`${API}/leads/${leadId}`);
      toast({
        title: "Lead deleted",
        description: "Lead has been deleted successfully",
      });
      fetchLeads();
    } catch (error) {
      toast({
        title: "Error deleting lead",
        description: "Failed to delete lead",
        variant: "destructive",
      });
    }
  };

  const handleStatusUpdate = async (leadId, newStatus) => {
    try {
      await axios.put(`${API}/leads/${leadId}`, { status: newStatus });
      toast({
        title: "Status updated",
        description: "Lead status has been updated",
      });
      fetchLeads();
    } catch (error) {
      toast({
        title: "Error updating status",
        description: "Failed to update lead status",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = 
      lead.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lead.email && lead.email.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  if (loading) return <div className="loading">Loading leads...</div>;

  return (
    <div className="leads-page">
      <div className="leads-header">
        <div>
          <h1 className="page-title">Lead Management</h1>
          <p className="page-subtitle">Manage and track your real estate leads</p>
        </div>
        <Button 
          onClick={() => {
            setEditingLead(null);
            setFormData({
              first_name: '',
              last_name: '',
              email: '',
              phone: '',
              budget_min: '',
              budget_max: '',
              preferred_location: '',
              property_type: '',
              notes: ''
            });
            setShowAddForm(true);
          }}
          className="add-lead-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add New Lead
        </Button>
      </div>

      <div className="leads-filters">
        <div className="search-filter">
          <Search className="w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search leads by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="status-filter">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {statusOptions.map(status => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="leads-grid">
        {filteredLeads.length === 0 ? (
          <div className="empty-state">
            <Users className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">No leads found</h3>
            <p className="text-slate-500 mb-4">
              {searchTerm || statusFilter !== 'all' 
                ? 'Try adjusting your search or filters'
                : 'Start by adding your first lead to the system'
              }
            </p>
            <Button onClick={() => setShowAddForm(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Lead
            </Button>
          </div>
        ) : (
          filteredLeads.map((lead) => {
            const statusOption = statusOptions.find(s => s.value === lead.status) || statusOptions[0];
            return (
              <Card key={lead.id} className="lead-card">
                <CardContent className="p-6">
                  <div className="lead-header">
                    <div>
                      <h3 className="text-lg font-semibold">{lead.first_name} {lead.last_name}</h3>
                      <div className="lead-contact">
                        {lead.email && (
                          <div className="contact-item">
                            <Mail className="w-4 h-4" />
                            <span>{lead.email}</span>
                          </div>
                        )}
                        {lead.phone && (
                          <div className="contact-item">
                            <Phone className="w-4 h-4" />
                            <span>{lead.phone}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="lead-actions">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(lead)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(lead.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="lead-details">
                    <Select
                      value={lead.status}
                      onValueChange={(value) => handleStatusUpdate(lead.id, value)}
                    >
                      <SelectTrigger className="status-select">
                        <Badge className={statusOption.color}>
                          {statusOption.label}
                        </Badge>
                      </SelectTrigger>
                      <SelectContent>
                        {statusOptions.map(status => (
                          <SelectItem key={status.value} value={status.value}>
                            {status.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {(lead.budget_min || lead.budget_max) && (
                      <div className="budget-info">
                        <DollarSign className="w-4 h-4" />
                        <span>
                          ${lead.budget_min?.toLocaleString() || '0'} - ${lead.budget_max?.toLocaleString() || 'No max'}
                        </span>
                      </div>
                    )}

                    {lead.preferred_location && (
                      <div className="location-info">
                        <MapPin className="w-4 h-4" />
                        <span>{lead.preferred_location}</span>
                      </div>
                    )}

                    {lead.property_type && (
                      <Badge variant="outline">
                        {propertyTypes.find(t => t.value === lead.property_type)?.label || lead.property_type}
                      </Badge>
                    )}
                  </div>

                  {lead.notes && (
                    <div className="lead-notes">
                      <p className="text-sm text-muted-foreground">{lead.notes}</p>
                    </div>
                  )}

                  <div className="lead-footer">
                    <span className="text-xs text-muted-foreground">
                      Added {new Date(lead.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Add/Edit Lead Dialog */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent className="lead-dialog">
          <DialogHeader>
            <DialogTitle>
              {editingLead ? 'Edit Lead' : 'Add New Lead'}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="lead-form">
            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="first_name">First Name *</Label>
                <Input
                  id="first_name"
                  value={formData.first_name}
                  onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="last_name">Last Name *</Label>
                <Input
                  id="last_name"
                  value={formData.last_name}
                  onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
              </div>
              <div className="form-group">
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="budget_min">Budget Min</Label>
                <Input
                  id="budget_min"
                  type="number"
                  value={formData.budget_min}
                  onChange={(e) => setFormData({...formData, budget_min: e.target.value})}
                />
              </div>
              <div className="form-group">
                <Label htmlFor="budget_max">Budget Max</Label>
                <Input
                  id="budget_max"
                  type="number"
                  value={formData.budget_max}
                  onChange={(e) => setFormData({...formData, budget_max: e.target.value})}
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="preferred_location">Preferred Location</Label>
                <Input
                  id="preferred_location"
                  value={formData.preferred_location}
                  onChange={(e) => setFormData({...formData, preferred_location: e.target.value})}
                />
              </div>
              <div className="form-group">
                <Label htmlFor="property_type">Property Type</Label>
                <Select 
                  value={formData.property_type} 
                  onValueChange={(value) => setFormData({...formData, property_type: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select property type" />
                  </SelectTrigger>
                  <SelectContent>
                    {propertyTypes.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="form-group">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Additional notes about this lead..."
                rows={3}
              />
            </div>

            <div className="form-actions">
              <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editingLead ? 'Update Lead' : 'Add Lead'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Main App Component
const App = () => {
  return (
    <BrowserRouter>
      <ThemeProvider>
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
              <Route path="/leads" element={
                <ProtectedRoute>
                  <Layout>
                    <LeadsPage />
                  </Layout>
                </ProtectedRoute>
              } />
              {/* Placeholder routes for other pages */}
              <Route path="/properties" element={
                <ProtectedRoute>
                  <Layout>
                    <PropertiesPage />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/viewings" element={
                <ProtectedRoute>
                  <Layout>
                    <ViewingsPage />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/pipeline" element={
                <ProtectedRoute>
                  <Layout>
                    <SalesPipelinePage />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/commission" element={
                <ProtectedRoute>
                  <Layout>
                    <CommissionTrackingPage />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/communications" element={
                <ProtectedRoute>
                  <Layout>
                    <CommunicationsPage />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/documents" element={
                <ProtectedRoute>
                  <Layout>
                    <DocumentsPage />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/agents" element={
                <ProtectedRoute>
                  <Layout>
                    <AgentTrackingPage />
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/reports" element={
                <ProtectedRoute>
                  <Layout>
                    <div className="page-placeholder">
                      <BarChart3 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <h2 className="text-2xl font-bold mb-2">Reports & Analytics</h2>
                      <p className="text-muted-foreground">Reports and analytics features coming next...</p>
                    </div>
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/settings" element={
                <ProtectedRoute>
                  <Layout>
                    <div className="page-placeholder">
                      <Settings className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <h2 className="text-2xl font-bold mb-2">Settings</h2>
                      <p className="text-muted-foreground">Settings features coming next...</p>
                    </div>
                  </Layout>
                </ProtectedRoute>
              } />
            </Routes>
            <Toaster />
          </div>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

// Property Management Component
const PropertiesPage = () => {
  const [properties, setProperties] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [showMatchingLeads, setShowMatchingLeads] = useState(null);
  const [matchedLeads, setMatchedLeads] = useState([]);
  const { toast } = useToast();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    property_type: '',
    price: '',
    address: '',
    city: '',
    state: '',
    zip_code: '',
    bedrooms: '',
    bathrooms: '',
    square_feet: '',
    lot_size: '',
    year_built: '',
    features: []
  });

  const propertyTypes = [
    { value: 'apartment', label: 'Apartment' },
    { value: 'house', label: 'House' },
    { value: 'condo', label: 'Condo' },
    { value: 'townhouse', label: 'Townhouse' },
    { value: 'commercial', label: 'Commercial' }
  ];

  const propertyStatuses = [
    { value: 'available', label: 'Available', color: 'bg-green-100 text-green-800' },
    { value: 'under_contract', label: 'Under Contract', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'sold', label: 'Sold', color: 'bg-gray-100 text-gray-800' }
  ];

  const commonFeatures = [
    'Swimming Pool', 'Garage', 'Garden', 'Balcony', 'Terrace', 
    'Fireplace', 'Gym', 'Security System', 'Air Conditioning', 
    'Heating', 'Dishwasher', 'Washer/Dryer', 'Walk-in Closet', 
    'Hardwood Floors', 'Updated Kitchen', 'Master Suite'
  ];

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/properties`);
      setProperties(response.data);
    } catch (error) {
      toast({
        title: "Error loading properties",
        description: "Failed to fetch properties data",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const fetchLeads = async () => {
    try {
      const response = await axios.get(`${API}/leads`);
      setLeads(response.data);
    } catch (error) {
      console.error('Error fetching leads:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const propertyData = {
        ...formData,
        price: formData.price ? parseFloat(formData.price) : 0,
        bedrooms: formData.bedrooms ? parseInt(formData.bedrooms) : 0,
        bathrooms: formData.bathrooms ? parseFloat(formData.bathrooms) : 0,
        square_feet: formData.square_feet ? parseInt(formData.square_feet) : null,
        lot_size: formData.lot_size ? parseFloat(formData.lot_size) : null,
        year_built: formData.year_built ? parseInt(formData.year_built) : null,
      };

      if (editingProperty) {
        await axios.put(`${API}/properties/${editingProperty.id}`, propertyData);
        toast({
          title: "Property updated",
          description: "Property has been updated successfully",
        });
      } else {
        await axios.post(`${API}/properties`, propertyData);
        toast({
          title: "Property created",
          description: "New property has been added successfully",
        });
      }

      resetForm();
      fetchProperties();
    } catch (error) {
      toast({
        title: editingProperty ? "Error updating property" : "Error creating property",
        description: error.response?.data?.detail || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      property_type: '',
      price: '',
      address: '',
      city: '',
      state: '',
      zip_code: '',
      bedrooms: '',
      bathrooms: '',
      square_feet: '',
      lot_size: '',
      year_built: '',
      features: []
    });
    setShowAddForm(false);
    setEditingProperty(null);
  };

  const handleEdit = (property) => {
    setEditingProperty(property);
    setFormData({
      title: property.title || '',
      description: property.description || '',
      property_type: property.property_type || '',
      price: property.price || '',
      address: property.address || '',
      city: property.city || '',
      state: property.state || '',
      zip_code: property.zip_code || '',
      bedrooms: property.bedrooms || '',
      bathrooms: property.bathrooms || '',
      square_feet: property.square_feet || '',
      lot_size: property.lot_size || '',
      year_built: property.year_built || '',
      features: property.features || []
    });
    setShowAddForm(true);
  };

  const handleDelete = async (propertyId) => {
    if (!window.confirm('Are you sure you want to delete this property?')) return;
    
    try {
      await axios.delete(`${API}/properties/${propertyId}`);
      toast({
        title: "Property deleted",
        description: "Property has been deleted successfully",
      });
      fetchProperties();
    } catch (error) {
      toast({
        title: "Error deleting property",
        description: "Failed to delete property",
        variant: "destructive",
      });
    }
  };

  const handleStatusUpdate = async (propertyId, newStatus) => {
    try {
      await axios.put(`${API}/properties/${propertyId}`, { status: newStatus });
      toast({
        title: "Status updated",
        description: "Property status has been updated",
      });
      fetchProperties();
    } catch (error) {
      toast({
        title: "Error updating status",
        description: "Failed to update property status",
        variant: "destructive",
      });
    }
  };

  const handleShowMatchingLeads = async (property) => {
    try {
      const response = await axios.get(`${API}/properties/match-leads/${property.id}`);
      setMatchedLeads(response.data);
      setShowMatchingLeads(property);
    } catch (error) {
      toast({
        title: "Error finding matching leads",
        description: "Failed to find matching leads for this property",
        variant: "destructive",
      });
    }
  };

  const handleFeatureToggle = (feature) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.includes(feature)
        ? prev.features.filter(f => f !== feature)
        : [...prev.features, feature]
    }));
  };

  useEffect(() => {
    fetchProperties();
    fetchLeads();
  }, []);

  const filteredProperties = properties.filter(property => {
    const matchesSearch = 
      property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      property.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
      property.city.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = typeFilter === 'all' || property.property_type === typeFilter;
    const matchesStatus = statusFilter === 'all' || property.status === statusFilter;
    
    const matchesPrice = 
      (priceRange.min === '' || property.price >= parseFloat(priceRange.min)) &&
      (priceRange.max === '' || property.price <= parseFloat(priceRange.max));
    
    return matchesSearch && matchesType && matchesStatus && matchesPrice;
  });

  if (loading) return <div className="loading">Loading properties...</div>;

  return (
    <div className="properties-page">
      <div className="properties-header">
        <div>
          <h1 className="page-title">Property Management</h1>
          <p className="page-subtitle">Manage your real estate property listings</p>
        </div>
        <Button 
          onClick={() => {
            resetForm();
            setShowAddForm(true);
          }}
          className="add-property-btn"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add New Property
        </Button>
      </div>

      {/* Enhanced Filters */}
      <div className="properties-filters">
        <div className="search-filter">
          <Search className="w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search properties by title, address, or city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="filter-select">
            <SelectValue placeholder="Property Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {propertyTypes.map(type => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="filter-select">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {propertyStatuses.map(status => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="price-filter">
          <Input
            placeholder="Min Price"
            type="number"
            value={priceRange.min}
            onChange={(e) => setPriceRange(prev => ({...prev, min: e.target.value}))}
            className="price-input"
          />
          <Input
            placeholder="Max Price"
            type="number"
            value={priceRange.max}
            onChange={(e) => setPriceRange(prev => ({...prev, max: e.target.value}))}
            className="price-input"
          />
        </div>
      </div>

      {/* Properties Grid */}
      <div className="properties-grid">
        {filteredProperties.length === 0 ? (
          <div className="empty-state">
            <Building2 className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No properties found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm || typeFilter !== 'all' || statusFilter !== 'all' || priceRange.min || priceRange.max
                ? 'Try adjusting your search criteria or filters'
                : 'Start by adding your first property to the system'
              }
            </p>
            <Button onClick={() => setShowAddForm(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Property
            </Button>
          </div>
        ) : (
          filteredProperties.map((property) => {
            const statusOption = propertyStatuses.find(s => s.value === property.status) || propertyStatuses[0];
            return (
              <Card key={property.id} className="property-card">
                <div className="property-image-container">
                  <div className="property-image-placeholder">
                    <Building2 className="w-16 h-16 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Property Image</p>
                  </div>
                  <div className="property-status-badge">
                    <Badge className={statusOption.color}>
                      {statusOption.label}
                    </Badge>
                  </div>
                  <div className="property-actions-overlay">
                    <Button variant="secondary" size="sm" onClick={() => handleEdit(property)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => handleShowMatchingLeads(property)}>
                      <Users className="w-4 h-4" />
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(property.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <CardContent className="p-6">
                  <div className="property-header">
                    <h3 className="text-lg font-semibold">{property.title}</h3>
                    <div className="property-price">
                      <DollarSign className="w-5 h-5" />
                      <span className="text-xl font-bold">{property.price.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="property-location">
                    <MapPin className="w-4 h-4" />
                    <span>{property.address}, {property.city}, {property.state}</span>
                  </div>

                  <div className="property-specs">
                    <div className="spec-item">
                      <Bed className="w-4 h-4" />
                      <span>{property.bedrooms} Bed</span>
                    </div>
                    <div className="spec-item">
                      <Bath className="w-4 h-4" />
                      <span>{property.bathrooms} Bath</span>
                    </div>
                    {property.square_feet && (
                      <div className="spec-item">
                        <Square className="w-4 h-4" />
                        <span>{property.square_feet.toLocaleString()} sq ft</span>
                      </div>
                    )}
                  </div>

                  <div className="property-type">
                    <Badge variant="outline">
                      {propertyTypes.find(t => t.value === property.property_type)?.label || property.property_type}
                    </Badge>
                  </div>

                  {property.description && (
                    <p className="property-description">{property.description}</p>
                  )}

                  {property.features && property.features.length > 0 && (
                    <div className="property-features">
                      <p className="features-title">Features:</p>
                      <div className="features-list">
                        {property.features.slice(0, 3).map((feature, index) => (
                          <span key={index} className="feature-tag">{feature}</span>
                        ))}
                        {property.features.length > 3 && (
                          <span className="feature-more">+{property.features.length - 3} more</span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="property-footer">
                    <div className="property-dates">
                      <span className="text-xs text-muted-foreground">
                        Added {new Date(property.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="property-quick-actions">
                      <Select
                        value={property.status}
                        onValueChange={(value) => handleStatusUpdate(property.id, value)}
                      >
                        <SelectTrigger className="status-select-small">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {propertyStatuses.map(status => (
                            <SelectItem key={status.value} value={status.value}>
                              {status.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Add/Edit Property Dialog */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent className="property-dialog">
          <DialogHeader>
            <DialogTitle>
              {editingProperty ? 'Edit Property' : 'Add New Property'}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="property-form">
            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="title">Property Title *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g., Modern Downtown Condo"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="property_type">Property Type *</Label>
                <Select 
                  value={formData.property_type} 
                  onValueChange={(value) => setFormData({...formData, property_type: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select property type" />
                  </SelectTrigger>
                  <SelectContent>
                    {propertyTypes.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="form-group">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Describe the property features, amenities, etc..."
                rows={3}
              />
            </div>

            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="price">Price *</Label>
                <Input
                  id="price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({...formData, price: e.target.value})}
                  placeholder="450000"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="year_built">Year Built</Label>
                <Input
                  id="year_built"
                  type="number"
                  value={formData.year_built}
                  onChange={(e) => setFormData({...formData, year_built: e.target.value})}
                  placeholder="2020"
                />
              </div>
            </div>

            <div className="form-group">
              <Label htmlFor="address">Address *</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({...formData, address: e.target.value})}
                placeholder="123 Main Street"
                required
              />
            </div>

            <div className="form-grid-three">
              <div className="form-group">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => setFormData({...formData, city: e.target.value})}
                  placeholder="New York"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="state">State *</Label>
                <Input
                  id="state"
                  value={formData.state}
                  onChange={(e) => setFormData({...formData, state: e.target.value})}
                  placeholder="NY"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="zip_code">ZIP Code *</Label>
                <Input
                  id="zip_code"
                  value={formData.zip_code}
                  onChange={(e) => setFormData({...formData, zip_code: e.target.value})}
                  placeholder="10001"
                  required
                />
              </div>
            </div>

            <div className="form-grid-four">
              <div className="form-group">
                <Label htmlFor="bedrooms">Bedrooms *</Label>
                <Input
                  id="bedrooms"
                  type="number"
                  value={formData.bedrooms}
                  onChange={(e) => setFormData({...formData, bedrooms: e.target.value})}
                  placeholder="2"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="bathrooms">Bathrooms *</Label>
                <Input
                  id="bathrooms"
                  type="number"
                  step="0.5"
                  value={formData.bathrooms}
                  onChange={(e) => setFormData({...formData, bathrooms: e.target.value})}
                  placeholder="2.5"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="square_feet">Square Feet</Label>
                <Input
                  id="square_feet"
                  type="number"
                  value={formData.square_feet}
                  onChange={(e) => setFormData({...formData, square_feet: e.target.value})}
                  placeholder="1200"
                />
              </div>
              <div className="form-group">
                <Label htmlFor="lot_size">Lot Size (acres)</Label>
                <Input
                  id="lot_size"
                  type="number"
                  step="0.01"
                  value={formData.lot_size}
                  onChange={(e) => setFormData({...formData, lot_size: e.target.value})}
                  placeholder="0.25"
                />
              </div>
            </div>

            <div className="form-group">
              <Label>Features</Label>
              <div className="features-selector">
                {commonFeatures.map((feature) => (
                  <Button
                    key={feature}
                    type="button"
                    variant={formData.features.includes(feature) ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleFeatureToggle(feature)}
                    className="feature-toggle"
                  >
                    {feature}
                  </Button>
                ))}
              </div>
            </div>

            <div className="form-actions">
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit">
                {editingProperty ? 'Update Property' : 'Add Property'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Matching Leads Dialog */}
      <Dialog open={!!showMatchingLeads} onOpenChange={() => setShowMatchingLeads(null)}>
        <DialogContent className="matching-leads-dialog">
          <DialogHeader>
            <DialogTitle>
              Matching Leads for {showMatchingLeads?.title}
            </DialogTitle>
          </DialogHeader>
          
          {matchedLeads.length === 0 ? (
            <div className="empty-matches">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground text-center">No matching leads found for this property</p>
            </div>
          ) : (
            <div className="matching-leads-list">
              {matchedLeads.map((lead) => (
                <div key={lead.id} className="matching-lead-item">
                  <div className="lead-info">
                    <h4 className="font-medium">{lead.first_name} {lead.last_name}</h4>
                    <p className="text-sm text-muted-foreground">{lead.email}</p>
                    {lead.phone && <p className="text-sm text-muted-foreground">{lead.phone}</p>}
                  </div>
                  <div className="lead-details">
                    {(lead.budget_min || lead.budget_max) && (
                      <div className="budget-match">
                        <DollarSign className="w-4 h-4" />
                        <span className="text-sm">
                          ${lead.budget_min?.toLocaleString() || '0'} - ${lead.budget_max?.toLocaleString() || 'No max'}
                        </span>
                      </div>
                    )}
                    {lead.preferred_location && (
                      <div className="location-match">
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm">{lead.preferred_location}</span>
                      </div>
                    )}
                  </div>
                  <div className="lead-actions">
                    <Button size="sm" variant="outline">
                      Contact
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Viewing Scheduler Component
const ViewingsPage = () => {
  const [viewings, setViewings] = useState([]);
  const [properties, setProperties] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingViewing, setEditingViewing] = useState(null);
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' or 'list'
  const [statusFilter, setStatusFilter] = useState('all');
  const { toast } = useToast();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    lead_id: '',
    property_id: '',
    agent_id: '',
    scheduled_date: '',
    scheduled_time: '',
    notes: ''
  });

  const viewingStatuses = [
    { value: 'scheduled', label: 'Scheduled', color: 'bg-blue-100 text-blue-800' },
    { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-800' },
    { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800' }
  ];

  const fetchViewings = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/viewings`);
      setViewings(response.data);
    } catch (error) {
      toast({
        title: "Error loading viewings",
        description: "Failed to fetch viewings data",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const fetchProperties = async () => {
    try {
      const response = await axios.get(`${API}/properties`);
      setProperties(response.data.filter(p => p.status === 'available'));
    } catch (error) {
      console.error('Error fetching properties:', error);
    }
  };

  const fetchLeads = async () => {
    try {
      const response = await axios.get(`${API}/leads`);
      setLeads(response.data.filter(l => !['closed_won', 'closed_lost'].includes(l.status)));
    } catch (error) {
      console.error('Error fetching leads:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const scheduledDateTime = new Date(`${formData.scheduled_date}T${formData.scheduled_time}`);
      const viewingData = {
        lead_id: formData.lead_id,
        property_id: formData.property_id,
        agent_id: formData.agent_id || user.id,
        scheduled_date: scheduledDateTime.toISOString(),
        notes: formData.notes
      };

      if (editingViewing) {
        await axios.put(`${API}/viewings/${editingViewing.id}`, viewingData);
        toast({
          title: "Viewing updated",
          description: "Viewing has been updated successfully",
        });
      } else {
        await axios.post(`${API}/viewings`, viewingData);
        toast({
          title: "Viewing scheduled",
          description: "Property viewing has been scheduled successfully",
        });
      }

      resetForm();
      fetchViewings();
    } catch (error) {
      toast({
        title: editingViewing ? "Error updating viewing" : "Error scheduling viewing",
        description: error.response?.data?.detail || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      lead_id: '',
      property_id: '',
      agent_id: '',
      scheduled_date: '',
      scheduled_time: '',
      notes: ''
    });
    setShowAddForm(false);
    setEditingViewing(null);
  };

  const handleEdit = (viewing) => {
    setEditingViewing(viewing);
    const scheduledDate = new Date(viewing.scheduled_date);
    setFormData({
      lead_id: viewing.lead_id || '',
      property_id: viewing.property_id || '',
      agent_id: viewing.agent_id || '',
      scheduled_date: scheduledDate.toISOString().split('T')[0],
      scheduled_time: scheduledDate.toTimeString().slice(0, 5),
      notes: viewing.notes || ''
    });
    setShowAddForm(true);
  };

  const handleDelete = async (viewingId) => {
    if (!window.confirm('Are you sure you want to cancel this viewing?')) return;
    
    try {
      await axios.delete(`${API}/viewings/${viewingId}`);
      toast({
        title: "Viewing cancelled",
        description: "Property viewing has been cancelled",
      });
      fetchViewings();
    } catch (error) {
      toast({
        title: "Error cancelling viewing",
        description: "Failed to cancel viewing",
        variant: "destructive",
      });
    }
  };

  const handleStatusUpdate = async (viewingId, newStatus) => {
    try {
      await axios.put(`${API}/viewings/${viewingId}`, { status: newStatus });
      toast({
        title: "Status updated",
        description: "Viewing status has been updated",
      });
      fetchViewings();
    } catch (error) {
      toast({
        title: "Error updating status",
        description: "Failed to update viewing status",
        variant: "destructive",
      });
    }
  };

  const getLeadName = (leadId) => {
    const lead = leads.find(l => l.id === leadId);
    return lead ? `${lead.first_name} ${lead.last_name}` : 'Unknown Lead';
  };

  const getPropertyTitle = (propertyId) => {
    const property = properties.find(p => p.id === propertyId);
    return property ? property.title : 'Unknown Property';
  };

  const getPropertyAddress = (propertyId) => {
    const property = properties.find(p => p.id === propertyId);
    return property ? `${property.address}, ${property.city}` : '';
  };

  useEffect(() => {
    fetchViewings();
    fetchProperties();
    fetchLeads();
  }, []);

  // Calendar helpers
  const getViewingsForDate = (date) => {
    return viewings.filter(viewing => {
      const viewingDate = new Date(viewing.scheduled_date);
      return viewingDate.toDateString() === date.toDateString();
    });
  };

  const filteredViewings = viewings.filter(viewing => {
    const matchesStatus = statusFilter === 'all' || viewing.status === statusFilter;
    return matchesStatus;
  });

  // Get upcoming viewings (next 7 days)
  const upcomingViewings = viewings.filter(viewing => {
    const viewingDate = new Date(viewing.scheduled_date);
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return viewingDate >= now && viewingDate <= nextWeek && viewing.status === 'scheduled';
  }).sort((a, b) => new Date(a.scheduled_date) - new Date(b.scheduled_date));

  if (loading) return <div className="loading">Loading viewings...</div>;

  return (
    <div className="viewings-page">
      <div className="viewings-header">
        <div>
          <h1 className="page-title">Viewing Scheduler</h1>
          <p className="page-subtitle">Schedule and manage property viewings</p>
        </div>
        <div className="viewings-actions">
          <div className="view-toggle">
            <Button 
              variant={viewMode === 'calendar' ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode('calendar')}
            >
              <CalendarIcon className="w-4 h-4 mr-2" />
              Calendar
            </Button>
            <Button 
              variant={viewMode === 'list' ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode('list')}
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              List
            </Button>
          </div>
          <Button 
            onClick={() => {
              resetForm();
              setShowAddForm(true);
            }}
            className="schedule-viewing-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Schedule Viewing
          </Button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="viewings-filters">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="status-filter">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {viewingStatuses.map(status => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <div className="calendar-container">
          <div className="calendar-section">
            <Card className="calendar-card">
              <CardHeader>
                <CardTitle>Select Date</CardTitle>
              </CardHeader>
              <CardContent>
                <Calendar
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="calendar-widget"
                />
              </CardContent>
            </Card>

            <Card className="upcoming-viewings-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Upcoming Viewings
                </CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingViewings.length === 0 ? (
                  <div className="empty-upcoming">
                    <CalendarIcon className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground text-center">No upcoming viewings</p>
                  </div>
                ) : (
                  <div className="upcoming-list">
                    {upcomingViewings.map((viewing) => (
                      <div key={viewing.id} className="upcoming-item">
                        <div className="viewing-time">
                          <CalIcon className="w-4 h-4" />
                          <span>{new Date(viewing.scheduled_date).toLocaleDateString()}</span>
                          <span>{new Date(viewing.scheduled_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                        <div className="viewing-details">
                          <p className="font-medium">{getLeadName(viewing.lead_id)}</p>
                          <p className="text-sm text-muted-foreground">{getPropertyTitle(viewing.property_id)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="day-schedule">
            <Card className="day-schedule-card">
              <CardHeader>
                <CardTitle>
                  Schedule for {selectedDate.toDateString()}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {getViewingsForDate(selectedDate).length === 0 ? (
                  <div className="empty-day">
                    <CalendarIcon className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground text-center">No viewings scheduled for this date</p>
                    <Button onClick={() => setShowAddForm(true)} className="mt-4">
                      Schedule First Viewing
                    </Button>
                  </div>
                ) : (
                  <div className="day-viewings">
                    {getViewingsForDate(selectedDate)
                      .sort((a, b) => new Date(a.scheduled_date) - new Date(b.scheduled_date))
                      .map((viewing) => {
                        const statusOption = viewingStatuses.find(s => s.value === viewing.status) || viewingStatuses[0];
                        return (
                          <div key={viewing.id} className="viewing-time-slot">
                            <div className="time-info">
                              <div className="viewing-time-display">
                                {new Date(viewing.scheduled_date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </div>
                              <Badge className={statusOption.color}>
                                {statusOption.label}
                              </Badge>
                            </div>
                            <div className="viewing-details">
                              <h4 className="font-semibold">{getLeadName(viewing.lead_id)}</h4>
                              <p className="text-sm text-muted-foreground">{getPropertyTitle(viewing.property_id)}</p>
                              <p className="text-xs text-muted-foreground">{getPropertyAddress(viewing.property_id)}</p>
                              {viewing.notes && (
                                <p className="text-sm viewing-notes">{viewing.notes}</p>
                              )}
                            </div>
                            <div className="viewing-actions">
                              <Select
                                value={viewing.status}
                                onValueChange={(value) => handleStatusUpdate(viewing.id, value)}
                              >
                                <SelectTrigger className="status-select-mini">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {viewingStatuses.map(status => (
                                    <SelectItem key={status.value} value={status.value}>
                                      {status.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <Button variant="outline" size="sm" onClick={() => handleEdit(viewing)}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => handleDelete(viewing.id)}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        );
                      })
                    }
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="viewings-list">
          {filteredViewings.length === 0 ? (
            <div className="empty-state">
              <CalendarIcon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No viewings found</h3>
              <p className="text-muted-foreground mb-4">
                Start by scheduling your first property viewing
              </p>
              <Button onClick={() => setShowAddForm(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Schedule First Viewing
              </Button>
            </div>
          ) : (
            <div className="viewings-grid">
              {filteredViewings.map((viewing) => {
                const statusOption = viewingStatuses.find(s => s.value === viewing.status) || viewingStatuses[0];
                const scheduledDate = new Date(viewing.scheduled_date);
                return (
                  <Card key={viewing.id} className="viewing-card">
                    <CardContent className="p-6">
                      <div className="viewing-card-header">
                        <div className="viewing-date-time">
                          <CalendarIcon className="w-5 h-5 text-primary" />
                          <div>
                            <p className="font-semibold">{scheduledDate.toLocaleDateString()}</p>
                            <p className="text-sm text-muted-foreground">
                              {scheduledDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                            </p>
                          </div>
                        </div>
                        <Badge className={statusOption.color}>
                          {statusOption.label}
                        </Badge>
                      </div>

                      <div className="viewing-participants">
                        <div className="participant">
                          <User className="w-4 h-4" />
                          <span className="font-medium">{getLeadName(viewing.lead_id)}</span>
                        </div>
                        <div className="participant">
                          <Building2 className="w-4 h-4" />
                          <div>
                            <p className="font-medium">{getPropertyTitle(viewing.property_id)}</p>
                            <p className="text-sm text-muted-foreground">{getPropertyAddress(viewing.property_id)}</p>
                          </div>
                        </div>
                      </div>

                      {viewing.notes && (
                        <div className="viewing-notes">
                          <p className="text-sm text-muted-foreground">{viewing.notes}</p>
                        </div>
                      )}

                      <div className="viewing-card-actions">
                        <Select
                          value={viewing.status}
                          onValueChange={(value) => handleStatusUpdate(viewing.id, value)}
                        >
                          <SelectTrigger className="status-select-card">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {viewingStatuses.map(status => (
                              <SelectItem key={status.value} value={status.value}>
                                {status.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <div className="card-action-buttons">
                          <Button variant="outline" size="sm" onClick={() => handleEdit(viewing)}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDelete(viewing.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Schedule Viewing Dialog */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent className="viewing-dialog">
          <DialogHeader>
            <DialogTitle>
              {editingViewing ? 'Edit Viewing' : 'Schedule New Viewing'}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="viewing-form">
            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="lead_id">Select Lead *</Label>
                <Select 
                  value={formData.lead_id} 
                  onValueChange={(value) => setFormData({...formData, lead_id: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a lead" />
                  </SelectTrigger>
                  <SelectContent>
                    {leads.map(lead => (
                      <SelectItem key={lead.id} value={lead.id}>
                        {lead.first_name} {lead.last_name} - {lead.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="form-group">
                <Label htmlFor="property_id">Select Property *</Label>
                <Select 
                  value={formData.property_id} 
                  onValueChange={(value) => setFormData({...formData, property_id: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a property" />
                  </SelectTrigger>
                  <SelectContent>
                    {properties.map(property => (
                      <SelectItem key={property.id} value={property.id}>
                        {property.title} - {property.address}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="scheduled_date">Date *</Label>
                <Input
                  id="scheduled_date"
                  type="date"
                  value={formData.scheduled_date}
                  onChange={(e) => setFormData({...formData, scheduled_date: e.target.value})}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="scheduled_time">Time *</Label>
                <Input
                  id="scheduled_time"
                  type="time"
                  value={formData.scheduled_time}
                  onChange={(e) => setFormData({...formData, scheduled_time: e.target.value})}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Any special instructions or notes for the viewing..."
                rows={3}
              />
            </div>

            <div className="form-actions">
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit">
                {editingViewing ? 'Update Viewing' : 'Schedule Viewing'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Agent Tracking & Performance Analytics Component
const AgentTrackingPage = () => {
  const [agentPerformance, setAgentPerformance] = useState({});
  const [agentRankings, setAgentRankings] = useState([]);
  const [agentActivities, setAgentActivities] = useState([]);
  const [analyticsOverview, setAnalyticsOverview] = useState({});
  const [selectedAgent, setSelectedAgent] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState(30);
  const [loading, setLoading] = useState(true);
  const [showAddAgent, setShowAddAgent] = useState(false);
  const [editingAgent, setEditingAgent] = useState(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const [agentForm, setAgentForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    role: 'agent'
  });

  const fetchAgentPerformance = async (agentId = null) => {
    try {
      const token = localStorage.getItem('token');
      const targetAgent = agentId || (user.role === 'admin' ? selectedAgent : user.id);
      
      if (!targetAgent) return;
      
      const response = await axios.get(`${API}/agents/performance/${targetAgent}?period_days=${selectedPeriod}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAgentPerformance(response.data);
    } catch (error) {
      console.error('Error fetching agent performance:', error);
      toast({ title: "Error", description: "Failed to load agent performance" });
    }
  };

  const fetchAgentRankings = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/agents/ranking?period_days=${selectedPeriod}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAgentRankings(response.data);
    } catch (error) {
      console.error('Error fetching agent rankings:', error);
      if (user.role !== 'admin') {
        // Agents can't see rankings - that's expected
        return;
      }
      toast({ title: "Error", description: "Failed to load agent rankings" });
    }
  };

  const fetchAgentActivities = async (agentId = null) => {
    try {
      const token = localStorage.getItem('token');
      const targetAgent = agentId || (user.role === 'admin' ? selectedAgent : user.id);
      
      if (!targetAgent) return;
      
      const response = await axios.get(`${API}/agents/activities/${targetAgent}?limit=20`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAgentActivities(response.data);
    } catch (error) {
      console.error('Error fetching agent activities:', error);
    }
  };

  const fetchAnalyticsOverview = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/agents/analytics/overview`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAnalyticsOverview(response.data);
    } catch (error) {
      console.error('Error fetching analytics overview:', error);
      if (user.role !== 'admin') {
        // Agents can't see overview - that's expected
        return;
      }
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        if (user.role === 'admin') {
          await Promise.all([
            fetchAnalyticsOverview(),
            fetchAgentRankings()
          ]);
          
          if (selectedAgent) {
            await Promise.all([
              fetchAgentPerformance(selectedAgent),
              fetchAgentActivities(selectedAgent)
            ]);
          }
        } else {
          // For agents, load their own data
          await Promise.all([
            fetchAgentPerformance(user.id),
            fetchAgentActivities(user.id)
          ]);
        }
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [selectedAgent, selectedPeriod, user]);

  const formatCurrency = (amount) => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount || 0);

  const addAgent = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      
      if (editingAgent) {
        // Update existing agent
        await axios.put(`${API}/users/${editingAgent.id}`, agentForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast({ title: "Success", description: "Agent updated successfully" });
      } else {
        // Create new agent
        await axios.post(`${API}/auth/register`, agentForm, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast({ title: "Success", description: "Agent added successfully" });
      }

      setShowAddAgent(false);
      setEditingAgent(null);
      setAgentForm({
        first_name: '',
        last_name: '',
        email: '',
        password: '',
        role: 'agent'
      });
      
      // Refresh data
      fetchAgentRankings();
      fetchAnalyticsOverview();
    } catch (error) {
      toast({ title: "Error", description: "Failed to save agent" });
    }
  };

  const deleteAgent = async (agentId, agentName) => {
    if (!window.confirm(`Are you sure you want to delete agent ${agentName}?`)) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/users/${agentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ title: "Success", description: "Agent deleted successfully" });
      
      // Refresh data
      fetchAgentRankings();
      fetchAnalyticsOverview();
      
      // Clear selected agent if it was deleted
      if (selectedAgent === agentId) {
        setSelectedAgent('');
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete agent" });
    }
  };

  const editAgent = (agent) => {
    setEditingAgent(agent);
    setAgentForm({
      first_name: agent.agent_name.split(' ')[0],
      last_name: agent.agent_name.split(' ')[1] || '',
      email: '', // This would need to be fetched from the full agent data
      password: '',
      role: 'agent'
    });
    setShowAddAgent(true);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const getActivityIcon = (activityType) => {
    switch (activityType) {
      case 'lead_created': return User;
      case 'email_sent': return Mail;
      case 'call_made': return Phone;
      case 'deal_closed': return DollarSign;
      case 'property_added': return Home;
      case 'document_uploaded': return FileText;
      default: return Activity;
    }
  };

  const getPerformanceColor = (score) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  if (loading) return <div className="loading">Loading agent data...</div>;

  return (
    <div className="agent-tracking-page page-container">
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">Agent Tracking & Analytics</h1>
          <p className="page-subtitle">Monitor agent performance and team analytics</p>
        </div>
        
        <div className="header-section">
          {user.role === 'admin' && (
            <div className="header-actions">
              <Button onClick={() => setShowAddAgent(true)} className="action-btn primary">
                <Plus className="w-4 h-4" />
                Add Agent
              </Button>
            </div>
          )}
          
          <div className="header-filters">
            <div className="filter-group">
              <Label>Period</Label>
              <Select value={selectedPeriod.toString()} onValueChange={(value) => setSelectedPeriod(parseInt(value))}>
                <SelectTrigger className="period-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 90 days</SelectItem>
                  <SelectItem value="365">Last year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {user.role === 'admin' && (
              <div className="filter-group">
                <Label>Select Agent</Label>
                <Select value={selectedAgent} onValueChange={setSelectedAgent}>
                  <SelectTrigger className="agent-select">
                    <SelectValue placeholder="Choose agent..." />
                  </SelectTrigger>
                  <SelectContent>
                    {agentRankings.map((agent) => (
                      <SelectItem key={agent.agent_id} value={agent.agent_id}>
                        {agent.agent_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Analytics Overview (Admin Only) */}
      {user.role === 'admin' && analyticsOverview.total_agents && (
        <div className="analytics-overview">
          <h2 className="section-title">Team Overview</h2>
          <div className="overview-stats">
            <Card className="stat-card agents">
              <CardHeader className="stat-header">
                <CardTitle className="stat-title">
                  <Users className="w-5 h-5" />
                  Total Agents
                </CardTitle>
              </CardHeader>
              <CardContent className="stat-content">
                <div className="stat-value">{analyticsOverview.total_agents}</div>
                <p className="stat-label">Active team members</p>
              </CardContent>
            </Card>

            <Card className="stat-card activities">
              <CardHeader className="stat-header">
                <CardTitle className="stat-title">
                  <Activity className="w-5 h-5" />
                  Recent Activities
                </CardTitle>
              </CardHeader>
              <CardContent className="stat-content">
                <div className="stat-value">{analyticsOverview.recent_activities}</div>
                <p className="stat-label">Last 24 hours</p>
              </CardContent>
            </Card>

            <Card className="stat-card revenue">
              <CardHeader className="stat-header">
                <CardTitle className="stat-title">
                  <DollarSign className="w-5 h-5" />
                  Total Revenue
                </CardTitle>
              </CardHeader>
              <CardContent className="stat-content">
                <div className="stat-value">{formatCurrency(analyticsOverview.team_metrics?.total_revenue)}</div>
                <p className="stat-label">All time sales</p>
              </CardContent>
            </Card>

            <Card className="stat-card top-agent">
              <CardHeader className="stat-header">
                <CardTitle className="stat-title">
                  <Trophy className="w-5 h-5" />
                  Top Performer
                </CardTitle>
              </CardHeader>
              <CardContent className="stat-content">
                <div className="stat-value">{analyticsOverview.top_agent?.agent_name || 'N/A'}</div>
                <p className="stat-label">Score: {analyticsOverview.top_agent?.score || 0}</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Agent Rankings (Admin Only) */}
      {user.role === 'admin' && agentRankings.length > 0 && (
        <Card className="rankings-card">
          <CardHeader>
            <CardTitle>Agent Performance Rankings</CardTitle>
            <p className="text-sm text-muted-foreground">
              Performance ranking for the last {selectedPeriod} days
            </p>
          </CardHeader>
          <CardContent>
            <div className="rankings-list">
              {agentRankings.map((agent, index) => (
                <div key={agent.agent_id} className="ranking-item">
                  <div className="rank-badge">
                    {index === 0 && <Trophy className="w-4 h-4 text-yellow-500" />}
                    {index === 1 && <Award className="w-4 h-4 text-gray-400" />}
                    {index === 2 && <Award className="w-4 h-4 text-amber-600" />}
                    <span className="rank-number">#{agent.rank}</span>
                  </div>
                  
                  <div className="agent-info">
                    <h4 className="agent-name">{agent.agent_name}</h4>
                    <div className="agent-metrics">
                      <span className="metric">
                        {agent.metrics.deals_closed} deals
                      </span>
                      <span className="metric">
                        {formatCurrency(agent.metrics.total_sales_value)}
                      </span>
                      <span className="metric">
                        {agent.metrics.conversion_rate}% conversion
                      </span>
                    </div>
                  </div>
                  
                  <div className="score-section">
                    <div className={`score ${getPerformanceColor(agent.score)}`}>
                      {agent.score.toFixed(1)}
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedAgent(agent.agent_id)}
                    >
                      View Details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Individual Agent Performance */}
      {agentPerformance.agent_id && (
        <>
          <div className="performance-section">
            <h2 className="section-title">
              Performance Metrics 
              {user.role === 'admin' && selectedAgent && (
                <span className="text-muted-foreground"> - {agentRankings.find(a => a.agent_id === selectedAgent)?.agent_name}</span>
              )}
            </h2>
            
            {/* Performance Scores */}
            <div className="performance-scores">
              <Card className="score-card overall">
                <CardHeader>
                  <CardTitle>Overall Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`score-value ${getPerformanceColor(agentPerformance.overall_score)}`}>
                    {agentPerformance.overall_score}
                  </div>
                  <div className="score-breakdown">
                    <div className="score-item">
                      <span>Activity</span>
                      <span className={getPerformanceColor(agentPerformance.activity_score)}>
                        {agentPerformance.activity_score}
                      </span>
                    </div>
                    <div className="score-item">
                      <span>Conversion</span>
                      <span className={getPerformanceColor(agentPerformance.conversion_score)}>
                        {agentPerformance.conversion_score}
                      </span>
                    </div>
                    <div className="score-item">
                      <span>Communication</span>
                      <span className={getPerformanceColor(agentPerformance.communication_score)}>
                        {agentPerformance.communication_score}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Detailed Metrics */}
            <div className="metrics-grid">
              <Card className="metric-card leads">
                <CardHeader>
                  <CardTitle>
                    <User className="w-4 h-4" />
                    Lead Performance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="metric-row">
                    <span>Leads Created</span>
                    <span className="metric-value">{agentPerformance.leads_created}</span>
                  </div>
                  <div className="metric-row">
                    <span>Leads Converted</span>
                    <span className="metric-value">{agentPerformance.leads_converted}</span>
                  </div>
                  <div className="metric-row">
                    <span>Conversion Rate</span>
                    <span className="metric-value">{agentPerformance.conversion_rate}%</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="metric-card communication">
                <CardHeader>
                  <CardTitle>
                    <MessageSquare className="w-4 h-4" />
                    Communication
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="metric-row">
                    <span>Emails Sent</span>
                    <span className="metric-value">{agentPerformance.emails_sent}</span>
                  </div>
                  <div className="metric-row">
                    <span>Calls Made</span>
                    <span className="metric-value">{agentPerformance.calls_made}</span>
                  </div>
                  <div className="metric-row">
                    <span>Meetings Scheduled</span>
                    <span className="metric-value">{agentPerformance.meetings_scheduled}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="metric-card sales">
                <CardHeader>
                  <CardTitle>
                    <DollarSign className="w-4 h-4" />
                    Sales Performance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="metric-row">
                    <span>Deals Closed</span>
                    <span className="metric-value">{agentPerformance.deals_closed}</span>
                  </div>
                  <div className="metric-row">
                    <span>Total Sales</span>
                    <span className="metric-value">{formatCurrency(agentPerformance.total_sales_value)}</span>
                  </div>
                  <div className="metric-row">
                    <span>Avg Deal Value</span>
                    <span className="metric-value">{formatCurrency(agentPerformance.average_deal_value)}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="metric-card commission">
                <CardHeader>
                  <CardTitle>
                    <Banknote className="w-4 h-4" />
                    Commission
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="metric-row">
                    <span>Total Earned</span>
                    <span className="metric-value">{formatCurrency(agentPerformance.total_commission)}</span>
                  </div>
                  <div className="metric-row">
                    <span>Pending</span>
                    <span className="metric-value">{formatCurrency(agentPerformance.commission_pending)}</span>
                  </div>
                  <div className="metric-row">
                    <span>Paid</span>
                    <span className="metric-value">{formatCurrency(agentPerformance.commission_paid)}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}

      {/* Recent Activities */}
      {agentActivities.length > 0 && (
        <Card className="activities-card">
          <CardHeader>
            <CardTitle>Recent Activities</CardTitle>
            <p className="text-sm text-muted-foreground">
              Latest agent activities and actions
            </p>
          </CardHeader>
          <CardContent>
            <div className="activities-list">
              {agentActivities.map((activity) => {
                const ActivityIcon = getActivityIcon(activity.activity_type);
                return (
                  <div key={activity.id} className="activity-item">
                    <div className="activity-icon">
                      <ActivityIcon className="w-4 h-4" />
                    </div>
                    <div className="activity-content">
                      <p className="activity-description">{activity.description}</p>
                      <p className="activity-time">{formatDateTime(activity.created_at)}</p>
                    </div>
                    <div className="activity-type">
                      <Badge variant="outline">
                        {activity.activity_type.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!loading && !agentPerformance.agent_id && user.role === 'admin' && !selectedAgent && (
        <div className="empty-state">
          <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Select an Agent</h3>
          <p className="text-muted-foreground">Choose an agent from the dropdown to view their performance metrics and analytics.</p>
        </div>
      )}
    </div>
  );
};

// Documents Management Component
const DocumentsPage = () => {
  const [documents, setDocuments] = useState([]);
  const [documentStats, setDocumentStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();
  const { user } = useAuth();

  const [uploadForm, setUploadForm] = useState({
    name: '',
    category: 'other',
    description: '',
    lead_id: '',
    property_id: '',
    deal_id: '',
    is_public: false
  });

  const [selectedFile, setSelectedFile] = useState(null);

  const documentCategories = [
    { value: 'contract', label: 'Contract', icon: FileText },
    { value: 'property_photos', label: 'Property Photos', icon: Camera },
    { value: 'floor_plans', label: 'Floor Plans', icon: Square },
    { value: 'inspection_report', label: 'Inspection Report', icon: Info },
    { value: 'appraisal', label: 'Appraisal', icon: Tag },
    { value: 'legal_documents', label: 'Legal Documents', icon: FileText },
    { value: 'marketing_materials', label: 'Marketing Materials', icon: Share },
    { value: 'client_documents', label: 'Client Documents', icon: User },
    { value: 'other', label: 'Other', icon: FileText }
  ];

  const fetchDocuments = async () => {
    try {
      const token = localStorage.getItem('token');
      const params = selectedCategory !== 'all' ? `?category=${selectedCategory}` : '';
      const response = await axios.get(`${API}/documents${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDocuments(response.data);
    } catch (error) {
      console.error('Error fetching documents:', error);
      toast({ title: "Error", description: "Failed to load documents" });
    }
  };

  const fetchDocumentStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/documents/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDocumentStats(response.data);
    } catch (error) {
      console.error('Error fetching document stats:', error);
    }
  };

  const uploadDocument = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast({ title: "Error", description: "Please select a file to upload" });
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('name', uploadForm.name || selectedFile.name);
    formData.append('category', uploadForm.category);
    formData.append('description', uploadForm.description);
    formData.append('is_public', uploadForm.is_public);
    
    if (uploadForm.lead_id) formData.append('lead_id', uploadForm.lead_id);
    if (uploadForm.property_id) formData.append('property_id', uploadForm.property_id);
    if (uploadForm.deal_id) formData.append('deal_id', uploadForm.deal_id);

    try {
      const token = localStorage.getItem('token');
      setUploadProgress(0);
      
      await axios.post(`${API}/documents/upload`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        }
      });

      toast({ title: "Success", description: "Document uploaded successfully" });
      setShowUpload(false);
      setSelectedFile(null);
      setUploadForm({
        name: '',
        category: 'other',
        description: '',
        lead_id: '',
        property_id: '',
        deal_id: '',
        is_public: false
      });
      setUploadProgress(0);
      fetchDocuments();
      fetchDocumentStats();
    } catch (error) {
      toast({ title: "Error", description: "Failed to upload document" });
      setUploadProgress(0);
    }
  };

  const downloadDocument = async (documentId, filename) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/documents/${documentId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast({ title: "Error", description: "Failed to download document" });
    }
  };

  const deleteDocument = async (documentId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/documents/${documentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ title: "Success", description: "Document deleted successfully" });
      fetchDocuments();
      fetchDocumentStats();
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete document" });
    }
  };

  useEffect(() => {
    Promise.all([fetchDocuments(), fetchDocumentStats()]).finally(() => setLoading(false));
  }, [selectedCategory]);

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getCategoryIcon = (category) => {
    const categoryData = documentCategories.find(cat => cat.value === category);
    return categoryData ? categoryData.icon : FileText;
  };

  if (loading) return <div className="loading">Loading documents...</div>;

  return (
    <div className="documents-page page-container">
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">Document Management</h1>
          <p className="page-subtitle">Manage files, contracts, and property documents</p>
        </div>
        <div className="header-actions">
          <Button onClick={() => setShowUpload(true)} className="action-btn primary">
            <Upload className="w-4 h-4" />
            Upload Document
          </Button>
        </div>
      </div>

      {/* Document Stats */}
      <div className="doc-stats-grid">
        <Card className="stat-card total">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <FileText className="w-5 h-5" />
              Total Documents
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">{documentStats.total_documents || 0}</div>
            <p className="stat-label">Files stored</p>
          </CardContent>
        </Card>

        <Card className="stat-card storage">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <Upload className="w-5 h-5" />
              Storage Used
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">{documentStats.total_size_mb || 0} MB</div>
            <p className="stat-label">Total file size</p>
          </CardContent>
        </Card>

        <Card className="stat-card categories">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <Tag className="w-5 h-5" />
              Categories
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">{Object.keys(documentStats.categories || {}).length}</div>
            <p className="stat-label">Document types</p>
          </CardContent>
        </Card>

        <Card className="stat-card recent">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <Clock className="w-5 h-5" />
              Recent Uploads
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">{documentStats.recent_documents?.length || 0}</div>
            <p className="stat-label">Last 10 documents</p>
          </CardContent>
        </Card>
      </div>

      {/* Category Filter */}
      <div className="doc-filters">
        <Label>Filter by Category</Label>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="category-select">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {documentCategories.map((category) => (
              <SelectItem key={category.value} value={category.value}>
                <div className="flex items-center gap-2">
                  <category.icon className="w-4 h-4" />
                  {category.label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Documents Grid */}
      <Card className="documents-card">
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <p className="text-sm text-muted-foreground">
            {documents.length} document{documents.length !== 1 ? 's' : ''} found
          </p>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <div className="empty-state">
              <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Documents</h3>
              <p className="text-muted-foreground mb-4">Start uploading documents to organize your files.</p>
              <Button onClick={() => setShowUpload(true)}>
                <Upload className="w-4 h-4" />
                Upload First Document
              </Button>
            </div>
          ) : (
            <div className="documents-grid">
              {documents.map((doc) => {
                const CategoryIcon = getCategoryIcon(doc.category);
                return (
                  <div key={doc.id} className="document-card">
                    <div className="doc-header">
                      <div className="doc-icon">
                        <CategoryIcon className="w-6 h-6" />
                      </div>
                      <div className="doc-actions">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => downloadDocument(doc.id, doc.original_filename)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {(user.role === 'admin' || doc.uploaded_by === user.id) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteDocument(doc.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    
                    <div className="doc-content">
                      <h4 className="doc-name">{doc.name}</h4>
                      <p className="doc-filename">{doc.original_filename}</p>
                      
                      {doc.description && (
                        <p className="doc-description">{doc.description}</p>
                      )}
                      
                      <div className="doc-meta">
                        <span className="doc-size">{formatFileSize(doc.file_size)}</span>
                        <span className="doc-date">{formatDate(doc.created_at)}</span>
                      </div>
                      
                      <div className="doc-badges">
                        <Badge className={`category-badge ${doc.category}`}>
                          {documentCategories.find(cat => cat.value === doc.category)?.label || doc.category}
                        </Badge>
                        {doc.is_public && <Badge variant="outline">Public</Badge>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="upload-dialog">
          <DialogHeader>
            <DialogTitle>Upload Document</DialogTitle>
          </DialogHeader>
          <form onSubmit={uploadDocument} className="upload-form">
            <div className="form-group">
              <Label htmlFor="file">Select File</Label>
              <Input
                id="file"
                type="file"
                onChange={(e) => setSelectedFile(e.target.files[0])}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.txt,.csv"
                required
              />
              {selectedFile && (
                <p className="file-info">
                  Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                </p>
              )}
            </div>

            <div className="form-group">
              <Label htmlFor="name">Document Name</Label>
              <Input
                id="name"
                value={uploadForm.name}
                onChange={(e) => setUploadForm({...uploadForm, name: e.target.value})}
                placeholder={selectedFile?.name || "Enter document name"}
              />
            </div>

            <div className="form-group">
              <Label htmlFor="category">Category</Label>
              <Select value={uploadForm.category} onValueChange={(value) => setUploadForm({...uploadForm, category: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {documentCategories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      <div className="flex items-center gap-2">
                        <category.icon className="w-4 h-4" />
                        {category.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="form-group">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                value={uploadForm.description}
                onChange={(e) => setUploadForm({...uploadForm, description: e.target.value})}
                placeholder="Brief description of the document"
                rows={3}
              />
            </div>

            <div className="form-checkbox">
              <div className="flex items-center space-x-2">
                <Switch
                  id="is_public"
                  checked={uploadForm.is_public}
                  onCheckedChange={(checked) => setUploadForm({...uploadForm, is_public: checked})}
                />
                <Label htmlFor="is_public">Make public (visible to all team members)</Label>
              </div>
            </div>

            {uploadProgress > 0 && (
              <div className="upload-progress">
                <div className="progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <span className="progress-text">{uploadProgress}%</span>
              </div>
            )}

            <div className="form-actions">
              <Button type="button" variant="outline" onClick={() => setShowUpload(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!selectedFile || uploadProgress > 0}>
                <Upload className="w-4 h-4" />
                {uploadProgress > 0 ? 'Uploading...' : 'Upload Document'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Communications Component
const CommunicationsPage = () => {
  const [activeTab, setActiveTab] = useState('emails');
  const [emails, setEmails] = useState([]);
  const [callLogs, setCallLogs] = useState([]);
  const [commStats, setCommStats] = useState({});
  const [showEmailCompose, setShowEmailCompose] = useState(false);
  const [showCallLog, setShowCallLog] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  const [emailForm, setEmailForm] = useState({
    recipient_emails: '',
    cc_emails: '',
    subject: '',
    body: '',
    lead_id: ''
  });

  const [callForm, setCallForm] = useState({
    contact_phone: '',
    contact_name: '',
    lead_id: '',
    call_type: 'outbound',
    duration_minutes: '',
    notes: '',
    outcome: 'completed'
  });

  const fetchCommunications = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [emailsRes, callsRes, statsRes] = await Promise.all([
        axios.get(`${API}/emails`, { headers }),
        axios.get(`${API}/calls`, { headers }),
        axios.get(`${API}/communications/stats`, { headers })
      ]);

      setEmails(emailsRes.data);
      setCallLogs(callsRes.data);
      setCommStats(statsRes.data);
    } catch (error) {
      console.error('Error fetching communications:', error);
      toast({ title: "Error", description: "Failed to load communications" });
    }
  };

  const sendEmail = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const emailData = {
        ...emailForm,
        recipient_emails: emailForm.recipient_emails.split(',').map(e => e.trim()),
        cc_emails: emailForm.cc_emails ? emailForm.cc_emails.split(',').map(e => e.trim()) : []
      };

      await axios.post(`${API}/emails`, emailData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast({ title: "Success", description: "Email sent successfully" });
      setShowEmailCompose(false);
      setEmailForm({
        recipient_emails: '',
        cc_emails: '',
        subject: '',
        body: '',
        lead_id: ''
      });
      fetchCommunications();
    } catch (error) {
      toast({ title: "Error", description: "Failed to send email" });
    }
  };

  const logCall = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const callData = {
        ...callForm,
        duration_minutes: callForm.duration_minutes ? parseInt(callForm.duration_minutes) : null
      };

      await axios.post(`${API}/calls`, callData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast({ title: "Success", description: "Call logged successfully" });
      setShowCallLog(false);
      setCallForm({
        contact_phone: '',
        contact_name: '',
        lead_id: '',
        call_type: 'outbound',
        duration_minutes: '',
        notes: '',
        outcome: 'completed'
      });
      fetchCommunications();
    } catch (error) {
      toast({ title: "Error", description: "Failed to log call" });
    }
  };

  useEffect(() => {
    fetchCommunications().finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading communications...</div>;

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const formatDuration = (minutes) => {
    if (!minutes) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  return (
    <div className="communications-page page-container">
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">Communications</h1>
          <p className="page-subtitle">Manage emails, calls, and client communications</p>
        </div>
        <div className="header-actions">
          <Button onClick={() => setShowEmailCompose(true)} className="action-btn primary">
            <Mail className="w-4 h-4" />
            Compose Email
          </Button>
          <Button onClick={() => setShowCallLog(true)} className="action-btn secondary">
            <Phone className="w-4 h-4" />
            Log Call
          </Button>
        </div>
      </div>

      {/* Communication Stats */}
      <div className="comm-stats-grid">
        <Card className="stat-card emails">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <Mail className="w-5 h-5" />
              Emails
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">{commStats.email_stats?.total || 0}</div>
            <p className="stat-label">
              {commStats.email_stats?.sent || 0} sent, {commStats.email_stats?.unread || 0} unread
            </p>
          </CardContent>
        </Card>

        <Card className="stat-card calls">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <Phone className="w-5 h-5" />
              Calls
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">{commStats.call_stats?.total || 0}</div>
            <p className="stat-label">
              {commStats.call_stats?.outbound || 0} outbound, {commStats.call_stats?.missed || 0} missed
            </p>
          </CardContent>
        </Card>

        <Card className="stat-card activity">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <Activity className="w-5 h-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">
              {(commStats.recent_emails?.length || 0) + (commStats.recent_calls?.length || 0)}
            </div>
            <p className="stat-label">Recent communications</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="comm-tabs">
        <TabsList className="tabs-list">
          <TabsTrigger value="emails" className="tab-trigger">
            <Mail className="w-4 h-4" />
            Emails ({emails.length})
          </TabsTrigger>
          <TabsTrigger value="calls" className="tab-trigger">
            <Phone className="w-4 h-4" />
            Call Logs ({callLogs.length})
          </TabsTrigger>
          <TabsTrigger value="activity" className="tab-trigger">
            <Activity className="w-4 h-4" />
            Recent Activity
          </TabsTrigger>
        </TabsList>

        <TabsContent value="emails" className="tab-content">
          <Card>
            <CardHeader>
              <CardTitle>Email Messages</CardTitle>
              <p className="text-sm text-muted-foreground">
                {emails.length} email{emails.length !== 1 ? 's' : ''} found
              </p>
            </CardHeader>
            <CardContent>
              <div className="emails-list">
                {emails.length === 0 ? (
                  <div className="empty-state">
                    <Mail className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Emails</h3>
                    <p className="text-muted-foreground mb-4">Start communicating with your leads and clients.</p>
                    <Button onClick={() => setShowEmailCompose(true)}>
                      <Mail className="w-4 h-4" />
                      Compose First Email
                    </Button>
                  </div>
                ) : (
                  emails.map((email) => (
                    <div key={email.id} className={`email-item ${email.is_read ? 'read' : 'unread'}`}>
                      <div className="email-header">
                        <div className="email-from">
                          <span className="font-medium">{email.sender_email}</span>
                          <span className="email-direction">{email.email_type}</span>
                        </div>
                        <div className="email-date">{formatDateTime(email.created_at)}</div>
                      </div>
                      <div className="email-subject">{email.subject}</div>
                      <div className="email-recipients">
                        To: {email.recipient_emails.join(', ')}
                      </div>
                      <div className="email-body">{email.body.substring(0, 200)}...</div>
                      {!email.is_read && email.email_type === 'inbound' && (
                        <Badge className="unread-badge">Unread</Badge>
                      )}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calls" className="tab-content">
          <Card>
            <CardHeader>
              <CardTitle>Call Logs</CardTitle>
              <p className="text-sm text-muted-foreground">
                {callLogs.length} call log{callLogs.length !== 1 ? 's' : ''} found
              </p>
            </CardHeader>
            <CardContent>
              <div className="calls-list">
                {callLogs.length === 0 ? (
                  <div className="empty-state">
                    <Phone className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Call Logs</h3>
                    <p className="text-muted-foreground mb-4">Keep track of all your client calls.</p>
                    <Button onClick={() => setShowCallLog(true)}>
                      <Phone className="w-4 h-4" />
                      Log First Call
                    </Button>
                  </div>
                ) : (
                  callLogs.map((call) => (
                    <div key={call.id} className="call-item">
                      <div className="call-header">
                        <div className="call-contact">
                          <span className="font-medium">{call.contact_name || call.contact_phone}</span>
                          <Badge className={`call-type-badge ${call.call_type}`}>
                            {call.call_type}
                          </Badge>
                        </div>
                        <div className="call-date">{formatDateTime(call.created_at)}</div>
                      </div>
                      <div className="call-details">
                        <span className="call-phone">{call.contact_phone}</span>
                        <span className="call-duration">{formatDuration(call.duration_minutes)}</span>
                        <Badge className={`outcome-badge ${call.outcome}`}>
                          {call.outcome.replace('_', ' ')}
                        </Badge>
                      </div>
                      {call.notes && (
                        <div className="call-notes">{call.notes}</div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity" className="tab-content">
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <p className="text-sm text-muted-foreground">Latest communications and interactions</p>
            </CardHeader>
            <CardContent>
              <div className="activity-feed">
                {/* Mix recent emails and calls, sorted by date */}
                {[
                  ...(commStats.recent_emails || []).map(e => ({...e, type: 'email'})),
                  ...(commStats.recent_calls || []).map(c => ({...c, type: 'call'}))
                ]
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, 10)
                .map((activity, index) => (
                  <div key={`${activity.type}-${activity.id}`} className="activity-item">
                    <div className="activity-icon">
                      {activity.type === 'email' ? 
                        <Mail className="w-4 h-4" /> : 
                        <Phone className="w-4 h-4" />
                      }
                    </div>
                    <div className="activity-content">
                      <p className="activity-title">
                        {activity.type === 'email' ? 
                          `Email: ${activity.subject}` :
                          `Call: ${activity.contact_name || activity.contact_phone}`
                        }
                      </p>
                      <p className="activity-subtitle">
                        {formatDateTime(activity.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
                
                {(!commStats.recent_emails?.length && !commStats.recent_calls?.length) && (
                  <div className="empty-state">
                    <Activity className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Recent Activity</h3>
                    <p className="text-muted-foreground">Start communicating to see activity here.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Email Compose Dialog */}
      <Dialog open={showEmailCompose} onOpenChange={setShowEmailCompose}>
        <DialogContent className="compose-dialog">
          <DialogHeader>
            <DialogTitle>Compose Email</DialogTitle>
          </DialogHeader>
          <form onSubmit={sendEmail} className="email-form">
            <div className="form-group">
              <Label htmlFor="recipient_emails">To (comma-separated)</Label>
              <Input
                id="recipient_emails"
                value={emailForm.recipient_emails}
                onChange={(e) => setEmailForm({...emailForm, recipient_emails: e.target.value})}
                placeholder="client@example.com, another@example.com"
                required
              />
            </div>
            <div className="form-group">
              <Label htmlFor="cc_emails">CC (optional)</Label>
              <Input
                id="cc_emails"
                value={emailForm.cc_emails}
                onChange={(e) => setEmailForm({...emailForm, cc_emails: e.target.value})}
                placeholder="manager@example.com"
              />
            </div>
            <div className="form-group">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={emailForm.subject}
                onChange={(e) => setEmailForm({...emailForm, subject: e.target.value})}
                placeholder="Email subject"
                required
              />
            </div>
            <div className="form-group">
              <Label htmlFor="body">Message</Label>
              <Textarea
                id="body"
                value={emailForm.body}
                onChange={(e) => setEmailForm({...emailForm, body: e.target.value})}
                placeholder="Your message here..."
                rows={8}
                required
              />
            </div>
            <div className="form-actions">
              <Button type="button" variant="outline" onClick={() => setShowEmailCompose(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Mail className="w-4 h-4" />
                Send Email
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Call Log Dialog */}
      <Dialog open={showCallLog} onOpenChange={setShowCallLog}>
        <DialogContent className="call-dialog">
          <DialogHeader>
            <DialogTitle>Log Call</DialogTitle>
          </DialogHeader>
          <form onSubmit={logCall} className="call-form">
            <div className="form-row">
              <div className="form-group">
                <Label htmlFor="contact_phone">Phone Number</Label>
                <Input
                  id="contact_phone"
                  value={callForm.contact_phone}
                  onChange={(e) => setCallForm({...callForm, contact_phone: e.target.value})}
                  placeholder="+1 (555) 123-4567"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="contact_name">Contact Name</Label>
                <Input
                  id="contact_name"
                  value={callForm.contact_name}
                  onChange={(e) => setCallForm({...callForm, contact_name: e.target.value})}
                  placeholder="John Smith"
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <Label htmlFor="call_type">Call Type</Label>
                <Select value={callForm.call_type} onValueChange={(value) => setCallForm({...callForm, call_type: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="outbound">Outbound</SelectItem>
                    <SelectItem value="inbound">Inbound</SelectItem>
                    <SelectItem value="missed">Missed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="form-group">
                <Label htmlFor="duration_minutes">Duration (minutes)</Label>
                <Input
                  id="duration_minutes"
                  type="number"
                  value={callForm.duration_minutes}
                  onChange={(e) => setCallForm({...callForm, duration_minutes: e.target.value})}
                  placeholder="15"
                />
              </div>
            </div>
            <div className="form-group">
              <Label htmlFor="outcome">Outcome</Label>
              <Select value={callForm.outcome} onValueChange={(value) => setCallForm({...callForm, outcome: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="no_answer">No Answer</SelectItem>
                  <SelectItem value="busy">Busy</SelectItem>
                  <SelectItem value="voicemail">Voicemail</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="form-group">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={callForm.notes}
                onChange={(e) => setCallForm({...callForm, notes: e.target.value})}
                placeholder="Call notes and follow-up actions..."
                rows={4}
              />
            </div>
            <div className="form-actions">
              <Button type="button" variant="outline" onClick={() => setShowCallLog(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Phone className="w-4 h-4" />
                Log Call
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Commission Tracking Component
const CommissionTrackingPage = () => {
  const [commissions, setCommissions] = useState([]);
  const [commissionStats, setCommissionStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddCommission, setShowAddCommission] = useState(false);
  const [editingCommission, setEditingCommission] = useState(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const [commissionForm, setCommissionForm] = useState({
    agent_id: '',
    deal_id: '',
    amount: '',
    rate: '',
    deal_value: '',
    status: 'pending'
  });

  const fetchCommissionStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/commissions/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCommissionStats(response.data);
    } catch (error) {
      console.error('Error fetching commission stats:', error);
    }
  };

  const fetchCommissions = async () => {
    try {
      const token = localStorage.getItem('token');
      const agentId = user.role === 'admin' && selectedAgent !== 'all' ? selectedAgent : user.id;
      const response = await axios.get(`${API}/commissions/agent/${agentId}`, {
        headers: { Authorization: `Bearer ${token}` },
        params: statusFilter !== 'all' ? { status: statusFilter } : {}
      });
      setCommissions(response.data);
    } catch (error) {
      console.error('Error fetching commissions:', error);
    }
  };

  const markCommissionPaid = async (commissionId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API}/commissions/${commissionId}/pay`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ title: "Success", description: "Commission marked as paid" });
      fetchCommissions();
      fetchCommissionStats();
    } catch (error) {
      toast({ title: "Error", description: "Failed to update commission status" });
    }
  };

  const addCommission = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const commissionData = {
        ...commissionForm,
        amount: parseFloat(commissionForm.amount),
        rate: parseFloat(commissionForm.rate),
        deal_value: parseFloat(commissionForm.deal_value)
      };

      if (editingCommission) {
        await axios.put(`${API}/commissions/${editingCommission.id}`, commissionData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast({ title: "Success", description: "Commission updated successfully" });
      } else {
        await axios.post(`${API}/commissions`, commissionData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast({ title: "Success", description: "Commission added successfully" });
      }

      setShowAddCommission(false);
      setEditingCommission(null);
      setCommissionForm({
        agent_id: '',
        deal_id: '',
        amount: '',
        rate: '',
        deal_value: '',
        status: 'pending'
      });
      fetchCommissions();
      fetchCommissionStats();
    } catch (error) {
      toast({ title: "Error", description: "Failed to save commission" });
    }
  };

  const deleteCommission = async (commissionId) => {
    if (!window.confirm('Are you sure you want to delete this commission record?')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/commissions/${commissionId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast({ title: "Success", description: "Commission deleted successfully" });
      fetchCommissions();
      fetchCommissionStats();
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete commission" });
    }
  };

  const editCommission = (commission) => {
    setEditingCommission(commission);
    setCommissionForm({
      agent_id: commission.agent_id,
      deal_id: commission.deal_id,
      amount: commission.amount.toString(),
      rate: commission.rate.toString(),
      deal_value: commission.deal_value.toString(),
      status: commission.status
    });
    setShowAddCommission(true);
  };

  useEffect(() => {
    Promise.all([fetchCommissions(), fetchCommissionStats()]).finally(() => setLoading(false));
  }, [selectedAgent, statusFilter]);

  if (loading) return <div className="loading">Loading commission data...</div>;

  const formatCurrency = (amount) => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount || 0);

  return (
    <div className="commission-tracking-page page-container">
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">Commission Tracking</h1>
          <p className="page-subtitle">Track and manage agent commissions</p>
        </div>
        <div className="header-actions">
          <Button onClick={() => setShowAddCommission(true)} className="action-btn primary">
            <Plus className="w-4 h-4" />
            Add Commission
          </Button>
        </div>
      </div>

      {/* Commission Stats Overview */}
      <div className="commission-stats-grid">
        <Card className="stat-card total">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <DollarSign className="w-5 h-5" />
              Total Commission
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">{formatCurrency(commissionStats.total_commission)}</div>
            <p className="stat-label">All time earnings</p>
          </CardContent>
        </Card>

        <Card className="stat-card pending">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <Clock className="w-5 h-5" />
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">{formatCurrency(commissionStats.total_pending)}</div>
            <p className="stat-label">Awaiting payment</p>
          </CardContent>
        </Card>

        <Card className="stat-card paid">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <CheckCircle className="w-5 h-5" />
              Paid
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">{formatCurrency(commissionStats.total_paid)}</div>
            <p className="stat-label">Already paid out</p>
          </CardContent>
        </Card>

        <Card className="stat-card rate">
          <CardHeader className="stat-header">
            <CardTitle className="stat-title">
              <Target className="w-5 h-5" />
              Avg Rate
            </CardTitle>
          </CardHeader>
          <CardContent className="stat-content">
            <div className="stat-value">3.5%</div>
            <p className="stat-label">Average commission rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Commission Chart */}
      {commissionStats.monthly_data && (
        <Card className="commission-chart-card">
          <CardHeader>
            <CardTitle>Commission Trends</CardTitle>
            <p className="text-sm text-muted-foreground">Monthly commission earnings</p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={commissionStats.monthly_data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Area 
                  type="monotone" 
                  dataKey="commission" 
                  stroke="#8884d8" 
                  fill="url(#commissionGradient)" 
                />
                <defs>
                  <linearGradient id="commissionGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="commission-filters">
        <div className="filter-group">
          <Label>Status Filter</Label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {user.role === 'admin' && (
          <div className="filter-group">
            <Label>Agent Filter</Label>
            <Select value={selectedAgent} onValueChange={setSelectedAgent}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Agents</SelectItem>
                {/* Add actual agents here based on data */}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {/* Commission Records Table */}
      <Card className="commission-table-card">
        <CardHeader>
          <CardTitle>Commission Records</CardTitle>
          <p className="text-sm text-muted-foreground">
            {commissions.length} record{commissions.length !== 1 ? 's' : ''} found
          </p>
        </CardHeader>
        <CardContent>
          <div className="commission-table">
            <div className="table-header">
              <div>Deal</div>
              <div>Amount</div>
              <div>Rate</div>
              <div>Status</div>
              <div>Date</div>
              {user.role === 'admin' && <div>Actions</div>}
            </div>
            
            {commissions.length === 0 ? (
              <div className="table-empty">
                <DollarSign className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Commission Records</h3>
                <p className="text-muted-foreground">Commission records will appear here when deals are closed.</p>
              </div>
            ) : (
              commissions.map((commission) => (
                <div key={commission.id} className="table-row">
                  <div className="commission-deal">
                    <p className="font-medium">Deal #{commission.deal_id.slice(-8)}</p>
                    <p className="text-sm text-muted-foreground">
                      Value: {formatCurrency(commission.deal_value)}
                    </p>
                  </div>
                  
                  <div className="commission-amount">
                    <span className="font-semibold">{formatCurrency(commission.amount)}</span>
                  </div>
                  
                  <div className="commission-rate">
                    {(commission.rate * 100).toFixed(1)}%
                  </div>
                  
                  <div className="commission-status">
                    <Badge 
                      className={`status-badge ${commission.status}`}
                      variant={commission.status === 'paid' ? 'success' : 'secondary'}
                    >
                      {commission.status}
                    </Badge>
                  </div>
                  
                  <div className="commission-date">
                    <p>{new Date(commission.created_at).toLocaleDateString()}</p>
                    {commission.paid_date && (
                      <p className="text-sm text-muted-foreground">
                        Paid: {new Date(commission.paid_date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  
                  {user.role === 'admin' && (
                    <div className="commission-actions">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => editCommission(commission)}
                        className="edit-btn"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      {commission.status === 'pending' && (
                        <Button 
                          size="sm" 
                          onClick={() => markCommissionPaid(commission.id)}
                          className="mark-paid-btn"
                        >
                          Mark Paid
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => deleteCommission(commission.id)}
                        className="delete-btn text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add/Edit Commission Dialog */}
      <Dialog open={showAddCommission} onOpenChange={setShowAddCommission}>
        <DialogContent className="commission-dialog">
          <DialogHeader>
            <DialogTitle>
              {editingCommission ? 'Edit Commission' : 'Add New Commission'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={addCommission} className="commission-form">
            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="agent_id">Agent ID</Label>
                <Input
                  id="agent_id"
                  value={commissionForm.agent_id}
                  onChange={(e) => setCommissionForm({...commissionForm, agent_id: e.target.value})}
                  placeholder="Agent ID"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="deal_id">Deal ID</Label>
                <Input
                  id="deal_id"
                  value={commissionForm.deal_id}
                  onChange={(e) => setCommissionForm({...commissionForm, deal_id: e.target.value})}
                  placeholder="Deal ID"
                  required
                />
              </div>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="deal_value">Deal Value</Label>
                <Input
                  id="deal_value"
                  type="number"
                  step="0.01"
                  value={commissionForm.deal_value}
                  onChange={(e) => setCommissionForm({...commissionForm, deal_value: e.target.value})}
                  placeholder="1000000"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="rate">Commission Rate (%)</Label>
                <Input
                  id="rate"
                  type="number"
                  step="0.001"
                  value={commissionForm.rate}
                  onChange={(e) => setCommissionForm({...commissionForm, rate: e.target.value})}
                  placeholder="0.03"
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <Label htmlFor="amount">Commission Amount</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                value={commissionForm.amount}
                onChange={(e) => setCommissionForm({...commissionForm, amount: e.target.value})}
                placeholder="30000"
                required
              />
            </div>
            <div className="form-group">
              <Label htmlFor="status">Status</Label>
              <Select value={commissionForm.status} onValueChange={(value) => setCommissionForm({...commissionForm, status: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="form-actions">
              <Button type="button" variant="outline" onClick={() => setShowAddCommission(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editingCommission ? 'Update Commission' : 'Add Commission'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// Sales Pipeline Component
const SalesPipelinePage = () => {
  const [deals, setDeals] = useState([]);
  const [leads, setLeads] = useState([]);
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);
  const [draggedDeal, setDraggedDeal] = useState(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    lead_id: '',
    property_id: '',
    agent_id: '',
    value: '',
    commission_rate: '3',
    notes: ''
  });

  const dealStages = [
    { 
      value: 'prospect', 
      label: 'Prospect', 
      color: 'bg-gray-100 border-gray-300',
      textColor: 'text-gray-800',
      description: 'Initial interest'
    },
    { 
      value: 'qualified', 
      label: 'Qualified', 
      color: 'bg-blue-100 border-blue-300',
      textColor: 'text-blue-800',
      description: 'Pre-approved lead'
    },
    { 
      value: 'proposal', 
      label: 'Proposal', 
      color: 'bg-yellow-100 border-yellow-300',
      textColor: 'text-yellow-800',
      description: 'Offer submitted'
    },
    { 
      value: 'negotiation', 
      label: 'Negotiation', 
      color: 'bg-orange-100 border-orange-300',
      textColor: 'text-orange-800',
      description: 'Terms being discussed'
    },
    { 
      value: 'closed_won', 
      label: 'Closed Won', 
      color: 'bg-green-100 border-green-300',
      textColor: 'text-green-800',
      description: 'Deal successful'
    },
    { 
      value: 'closed_lost', 
      label: 'Closed Lost', 
      color: 'bg-red-100 border-red-300',
      textColor: 'text-red-800',
      description: 'Deal unsuccessful'
    }
  ];

  const fetchDeals = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/deals`);
      setDeals(response.data);
    } catch (error) {
      toast({
        title: "Error loading deals",
        description: "Failed to fetch deals data",
        variant: "destructive",
      });
    }
    setLoading(false);
  };

  const fetchLeads = async () => {
    try {
      const response = await axios.get(`${API}/leads`);
      setLeads(response.data);
    } catch (error) {
      console.error('Error fetching leads:', error);
    }
  };

  const fetchProperties = async () => {
    try {
      const response = await axios.get(`${API}/properties`);
      setProperties(response.data);
    } catch (error) {
      console.error('Error fetching properties:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const dealData = {
        lead_id: formData.lead_id,
        property_id: formData.property_id,
        agent_id: formData.agent_id || user.id,
        value: parseFloat(formData.value),
        commission_rate: parseFloat(formData.commission_rate) / 100,
        notes: formData.notes
      };

      if (editingDeal) {
        await axios.put(`${API}/deals/${editingDeal.id}`, dealData);
        toast({
          title: "Deal updated",
          description: "Deal has been updated successfully",
        });
      } else {
        await axios.post(`${API}/deals`, dealData);
        toast({
          title: "Deal created",
          description: "New deal has been added to the pipeline",
        });
      }

      resetForm();
      fetchDeals();
    } catch (error) {
      toast({
        title: editingDeal ? "Error updating deal" : "Error creating deal",
        description: error.response?.data?.detail || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      lead_id: '',
      property_id: '',
      agent_id: '',
      value: '',
      commission_rate: '3',
      notes: ''
    });
    setShowAddForm(false);
    setEditingDeal(null);
  };

  const handleEdit = (deal) => {
    setEditingDeal(deal);
    setFormData({
      lead_id: deal.lead_id || '',
      property_id: deal.property_id || '',
      agent_id: deal.agent_id || '',
      value: deal.value || '',
      commission_rate: ((deal.commission_rate || 0.03) * 100).toString(),
      notes: deal.notes || ''
    });
    setShowAddForm(true);
  };

  const handleDelete = async (dealId) => {
    if (!window.confirm('Are you sure you want to delete this deal?')) return;
    
    try {
      await axios.delete(`${API}/deals/${dealId}`);
      toast({
        title: "Deal deleted",
        description: "Deal has been removed from the pipeline",
      });
      fetchDeals();
    } catch (error) {
      toast({
        title: "Error deleting deal",
        description: "Failed to delete deal",
        variant: "destructive",
      });
    }
  };

  const handleStageUpdate = async (dealId, newStage) => {
    try {
      await axios.put(`${API}/deals/${dealId}`, { stage: newStage });
      toast({
        title: "Deal moved",
        description: `Deal moved to ${dealStages.find(s => s.value === newStage)?.label}`,
      });
      fetchDeals();
    } catch (error) {
      toast({
        title: "Error moving deal",
        description: "Failed to update deal stage",
        variant: "destructive",
      });
    }
  };

  const getLeadName = (leadId) => {
    const lead = leads.find(l => l.id === leadId);
    return lead ? `${lead.first_name} ${lead.last_name}` : 'Unknown Lead';
  };

  const getLeadEmail = (leadId) => {
    const lead = leads.find(l => l.id === leadId);
    return lead ? lead.email : '';
  };

  const getPropertyTitle = (propertyId) => {
    const property = properties.find(p => p.id === propertyId);
    return property ? property.title : 'Unknown Property';
  };

  const getPropertyAddress = (propertyId) => {
    const property = properties.find(p => p.id === propertyId);
    return property ? `${property.address}, ${property.city}` : '';
  };

  const getDealsForStage = (stage) => {
    return deals.filter(deal => deal.stage === stage);
  };

  // Drag and Drop Handlers
  const handleDragStart = (e, deal) => {
    setDraggedDeal(deal);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e, stage) => {
    e.preventDefault();
    if (draggedDeal && draggedDeal.stage !== stage) {
      handleStageUpdate(draggedDeal.id, stage);
    }
    setDraggedDeal(null);
  };

  // Calculate stage statistics
  const getStageStats = () => {
    return dealStages.map(stage => {
      const stageDeals = getDealsForStage(stage.value);
      const totalValue = stageDeals.reduce((sum, deal) => sum + (deal.value || 0), 0);
      const avgDealSize = stageDeals.length > 0 ? totalValue / stageDeals.length : 0;
      return {
        ...stage,
        count: stageDeals.length,
        totalValue,
        avgDealSize
      };
    });
  };

  useEffect(() => {
    fetchDeals();
    fetchLeads();
    fetchProperties();
  }, []);

  if (loading) return <div className="loading">Loading sales pipeline...</div>;

  const stageStats = getStageStats();
  const totalPipelineValue = deals.reduce((sum, deal) => sum + (deal.value || 0), 0);
  const totalCommission = deals
    .filter(deal => deal.stage === 'closed_won')
    .reduce((sum, deal) => sum + (deal.commission_amount || 0), 0);

  return (
    <div className="pipeline-page">
      <div className="pipeline-header">
        <div>
          <h1 className="page-title">Sales Pipeline</h1>
          <p className="page-subtitle">Track and manage your deals through the sales process</p>
        </div>
        <div className="pipeline-actions">
          <div className="pipeline-stats-summary">
            <div className="stat-item">
              <span className="stat-value">${totalPipelineValue.toLocaleString()}</span>
              <span className="stat-label">Pipeline Value</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{deals.length}</span>
              <span className="stat-label">Total Deals</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">${totalCommission.toLocaleString()}</span>
              <span className="stat-label">Commission Earned</span>
            </div>
          </div>
          <Button 
            onClick={() => {
              resetForm();
              setShowAddForm(true);
            }}
            className="add-deal-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Deal
          </Button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="kanban-board">
        {stageStats.map((stage) => {
          const stageDeals = getDealsForStage(stage.value);
          return (
            <div 
              key={stage.value} 
              className={`kanban-column ${stage.color}`}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, stage.value)}
            >
              <div className="kanban-column-header">
                <div className="column-title">
                  <h3 className={`font-semibold ${stage.textColor}`}>{stage.label}</h3>
                  <span className="deal-count">{stage.count}</span>
                </div>
                <div className="column-stats">
                  <p className="text-sm text-muted-foreground">{stage.description}</p>
                  <p className="text-sm font-medium">
                    ${stage.totalValue.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="kanban-deals">
                {stageDeals.length === 0 ? (
                  <div className="empty-stage">
                    <p className="text-muted-foreground text-center text-sm">No deals in this stage</p>
                  </div>
                ) : (
                  stageDeals.map((deal) => (
                    <div
                      key={deal.id}
                      className="deal-card"
                      draggable
                      onDragStart={(e) => handleDragStart(e, deal)}
                    >
                      <div className="deal-header">
                        <h4 className="deal-client">{getLeadName(deal.lead_id)}</h4>
                        <div className="deal-actions">
                          <Button variant="ghost" size="sm" onClick={() => handleEdit(deal)}>
                            <Edit className="w-3 h-3" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleDelete(deal.id)}>
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      <div className="deal-property">
                        <Building2 className="w-4 h-4" />
                        <div>
                          <p className="font-medium">{getPropertyTitle(deal.property_id)}</p>
                          <p className="text-xs text-muted-foreground">{getPropertyAddress(deal.property_id)}</p>
                        </div>
                      </div>

                      <div className="deal-value">
                        <DollarSign className="w-4 h-4" />
                        <span className="font-bold">${deal.value?.toLocaleString() || '0'}</span>
                      </div>

                      {deal.commission_rate && (
                        <div className="deal-commission">
                          <Target className="w-4 h-4" />
                          <span className="text-sm">
                            {(deal.commission_rate * 100).toFixed(1)}% = ${(deal.value * deal.commission_rate).toLocaleString()}
                          </span>
                        </div>
                      )}

                      <div className="deal-contact">
                        <Mail className="w-4 h-4" />
                        <span className="text-sm">{getLeadEmail(deal.lead_id)}</span>
                      </div>

                      {deal.notes && (
                        <div className="deal-notes">
                          <p className="text-sm text-muted-foreground">{deal.notes}</p>
                        </div>
                      )}

                      <div className="deal-footer">
                        <span className="text-xs text-muted-foreground">
                          {new Date(deal.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Deal Dialog */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent className="deal-dialog">
          <DialogHeader>
            <DialogTitle>
              {editingDeal ? 'Edit Deal' : 'Add New Deal'}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="deal-form">
            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="lead_id">Select Lead *</Label>
                <Select 
                  value={formData.lead_id} 
                  onValueChange={(value) => setFormData({...formData, lead_id: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a lead" />
                  </SelectTrigger>
                  <SelectContent>
                    {leads.map(lead => (
                      <SelectItem key={lead.id} value={lead.id}>
                        {lead.first_name} {lead.last_name} - {lead.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="form-group">
                <Label htmlFor="property_id">Select Property *</Label>
                <Select 
                  value={formData.property_id} 
                  onValueChange={(value) => setFormData({...formData, property_id: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a property" />
                  </SelectTrigger>
                  <SelectContent>
                    {properties.map(property => (
                      <SelectItem key={property.id} value={property.id}>
                        {property.title} - ${property.price?.toLocaleString()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="form-grid">
              <div className="form-group">
                <Label htmlFor="value">Deal Value *</Label>
                <Input
                  id="value"
                  type="number"
                  value={formData.value}
                  onChange={(e) => setFormData({...formData, value: e.target.value})}
                  placeholder="750000"
                  required
                />
              </div>
              <div className="form-group">
                <Label htmlFor="commission_rate">Commission Rate (%)</Label>
                <Input
                  id="commission_rate"
                  type="number"
                  step="0.1"
                  value={formData.commission_rate}
                  onChange={(e) => setFormData({...formData, commission_rate: e.target.value})}
                  placeholder="3.0"
                />
              </div>
            </div>

            <div className="form-group">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Deal notes, negotiation details, etc..."
                rows={3}
              />
            </div>

            <div className="commission-preview">
              {formData.value && formData.commission_rate && (
                <div className="preview-info">
                  <Target className="w-4 h-4" />
                  <span>
                    Estimated Commission: ${(parseFloat(formData.value || 0) * parseFloat(formData.commission_rate || 0) / 100).toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            <div className="form-actions">
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
              <Button type="submit">
                {editingDeal ? 'Update Deal' : 'Add Deal'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default App;