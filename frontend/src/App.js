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
  CheckCircle, Clock, Star, Target, PieChart, Bell,
  Sun, Moon, Construction, Activity, Zap, AlertCircle,
  FileText, UserPlus, Calendar as Cal, TrendingDown
} from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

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
          alt="Modern Construction" 
          className="hero-image"
        />
        <div className="hero-overlay">
          <div className="logo-container">
            <Construction className="logo-icon" />
            <h1 className="hero-title">Rich Men Dream</h1>
          </div>
          <p className="hero-subtitle">Premium Construction & Real Estate CRM</p>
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
            <Construction className="logo-icon" />
            <div>
              <h2 className="text-xl font-bold text-white">Rich Men Dream</h2>
              <p className="text-sm text-slate-300">Construction CRM</p>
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

// Enhanced Dashboard Component
const Dashboard = () => {
  const [stats, setStats] = useState({});
  const [recentLeads, setRecentLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salesData, setSalesData] = useState([]);
  const [performanceData, setPerformanceData] = useState([]);
  const [propertyTypeData, setPropertyTypeData] = useState([]);
  const { toast } = useToast();
  const { theme } = useTheme();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [statsResponse, leadsResponse] = await Promise.all([
          axios.get(`${API}/dashboard/stats`),
          axios.get(`${API}/leads?limit=5`)
        ]);
        
        setStats(statsResponse.data);
        setRecentLeads(leadsResponse.data);

        // Generate mock chart data based on real stats
        const generateSalesData = () => {
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
          return months.map((month, index) => ({
            name: month,
            sales: Math.floor(Math.random() * 100000) + 50000,
            commissions: Math.floor(Math.random() * 10000) + 5000,
            leads: Math.floor(Math.random() * 20) + 10,
          }));
        };

        const generatePerformanceData = () => {
          return [
            { name: 'Leads Generated', value: statsResponse.data.total_leads || 0 },
            { name: 'Active Deals', value: statsResponse.data.total_deals || 0 },
            { name: 'Properties Listed', value: statsResponse.data.total_properties || 0 },
            { name: 'Closed Deals', value: Math.floor((statsResponse.data.total_deals || 0) * 0.3) },
          ];
        };

        const generatePropertyTypeData = () => {
          return [
            { name: 'Apartments', value: 35, fill: '#3b82f6' },
            { name: 'Houses', value: 25, fill: '#10b981' },
            { name: 'Condos', value: 20, fill: '#f59e0b' },
            { name: 'Commercial', value: 15, fill: '#ef4444' },
            { name: 'Townhouses', value: 5, fill: '#8b5cf6' },
          ];
        };

        setSalesData(generateSalesData());
        setPerformanceData(generatePerformanceData());
        setPropertyTypeData(generatePropertyTypeData());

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
    { title: 'Total Leads', value: stats.total_leads || 0, icon: Users, color: 'blue', change: '+12%', trend: 'up' },
    { title: 'Active Properties', value: stats.available_properties || 0, icon: Building, color: 'green', change: '+8%', trend: 'up' },
    { title: 'Total Commission', value: `$${(stats.total_commission || 0).toLocaleString()}`, icon: DollarSign, color: 'orange', change: '+24%', trend: 'up' },
    { title: 'Deals Closed', value: Math.floor((stats.total_deals || 0) * 0.3), icon: CheckCircle, color: 'purple', change: '+18%', trend: 'up' },
  ];

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back to your CRM overview</p>
        </div>
        <div className="dashboard-actions">
          <Button variant="outline" className="gap-2">
            <FileText className="w-4 h-4" />
            Generate Report
          </Button>
          <Button className="gap-2">
            <UserPlus className="w-4 h-4" />
            Add New Lead
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="stat-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <div className={`flex items-center gap-1 mt-2 text-sm ${stat.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                      {stat.trend === 'up' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      <span>{stat.change}</span>
                    </div>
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

      {/* Charts Section */}
      <div className="charts-grid">
        <Card className="chart-card sales-chart">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Sales Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={salesData}>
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
                <Area 
                  type="monotone" 
                  dataKey="sales" 
                  stroke="#3b82f6" 
                  fill="#3b82f6" 
                  fillOpacity={0.6}
                  name="Sales ($)"
                />
                <Area 
                  type="monotone" 
                  dataKey="commissions" 
                  stroke="#10b981" 
                  fill="#10b981" 
                  fillOpacity={0.6}
                  name="Commissions ($)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="chart-card performance-chart">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Performance Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={performanceData}>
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
                <Bar dataKey="value" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="chart-card property-types">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="w-5 h-5" />
              Property Types
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={propertyTypeData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {propertyTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity and Leads */}
      <div className="dashboard-bottom">
        <Card className="recent-leads-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Recent Leads
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentLeads.length === 0 ? (
              <div className="empty-state-small">
                <Users className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground text-center">No leads found</p>
                <Button variant="outline" size="sm" className="mt-2">Add First Lead</Button>
              </div>
            ) : (
              <div className="space-y-4">
                {recentLeads.map((lead) => (
                  <div key={lead.id} className="lead-item">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{lead.first_name} {lead.last_name}</p>
                        <p className="text-sm text-muted-foreground">{lead.email}</p>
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

        <Card className="recent-activity">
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
                  <p className="text-sm text-muted-foreground">Manhattan apartment - $750,000</p>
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
                  <p className="text-sm text-muted-foreground">Jane Doe - Looking for condo</p>
                  <span className="text-xs text-muted-foreground">6 hours ago</span>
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
                    <div className="page-placeholder">
                      <Building className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <h2 className="text-2xl font-bold mb-2">Property Management</h2>
                      <p className="text-muted-foreground">Property management features coming next...</p>
                    </div>
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/viewings" element={
                <ProtectedRoute>
                  <Layout>
                    <div className="page-placeholder">
                      <CalendarIcon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <h2 className="text-2xl font-bold mb-2">Viewing Scheduler</h2>
                      <p className="text-muted-foreground">Viewing scheduler features coming next...</p>
                    </div>
                  </Layout>
                </ProtectedRoute>
              } />
              <Route path="/pipeline" element={
                <ProtectedRoute>
                  <Layout>
                    <div className="page-placeholder">
                      <TrendingUp className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                      <h2 className="text-2xl font-bold mb-2">Sales Pipeline</h2>
                      <p className="text-muted-foreground">Sales pipeline features coming next...</p>
                    </div>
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

export default App;