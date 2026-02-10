import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { taskService, attendanceService } from '../services';
import LoadingSpinner from './LoadingSpinner';
import {
  Users,
  ClipboardList,
  MapPin,
  UserPlus,
  Settings,
  FileText,
  Activity,
  CheckCircle,
  Shield,
  ArrowUpRight,
  Briefcase
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        totalEmployees: 0,
        activeAdmins: 0,
        attendanceToday: 0,
        attendanceRate: 0,
        recentActivity: []
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Parallel fetch
                const [employees, logs] = await Promise.all([
                    taskService.getAllEmployees(),
                    attendanceService.getLogs()
                ]);

                // Process Employees
                const totalEmployees = employees.length;
                const activeAdmins = employees.filter(e => e.role === 'admin').length;

                // Process Attendance (Today)
                const today = new Date().toDateString();
                const todaysLogs = logs.filter(log => 
                    new Date(log.check_in_time).toDateString() === today
                );
                
                // Count unique employees who checked in today
                const uniquePresentEmployees = new Set(todaysLogs.map(log => log.employee)).size;
                const attendanceRate = totalEmployees > 0 
                    ? Math.round((uniquePresentEmployees / totalEmployees) * 100) 
                    : 0;

                // Generate Mock Recent Activity based on real data timestamps if possible, 
                // or just static for now as we don't have an "audit log" endpoint.
                // We'll simulate some based on latest employee/log
                const recentActivities = [
                    ...employees.slice(0, 2).map(e => ({
                        msg: `New employee ${e.first_name} registered`,
                        time: 'Recently',
                        icon: UserPlus,
                        color: 'text-blue-500'
                    })),
                    ...todaysLogs.slice(0, 2).map(l => ({
                        msg: `${l.employee_details?.first_name || 'Staff'} checked in`,
                        time: new Date(l.check_in_time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
                        icon: MapPin, 
                        color: 'text-green-500'
                    }))
                ].slice(0, 5); // Keep top 5

                setStats({
                    totalEmployees,
                    activeAdmins,
                    attendanceToday: uniquePresentEmployees,
                    attendanceRate,
                    recentActivity: recentActivities.length > 0 ? recentActivities : [
                         { msg: 'System initialized', time: 'Just now', icon: Shield, color: 'text-purple-500' }
                    ]
                });

            } catch (err) {
                console.error("Failed to load dashboard data", err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return <LoadingSpinner message="Initializing command center..." fullPage />;
    }

    return (
        <div className="space-y-8 pb-10">
            {/* Premium Hero Section - Clean */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-900 to-purple-900 p-8 md:p-12 text-white shadow-xl">
                {/* Subtle Background Elements */}
                <div className="absolute top-0 right-0 -m-20 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 -m-20 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl" />
                
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
                    <div className="space-y-4 max-w-2xl">
                        <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border border-white/20">
                            <Shield className="h-3.5 w-3.5" />
                            Admin Control Panel
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tight">
                            Command Center
                        </h1>
                        <p className="text-lg text-white/80 font-medium max-w-lg">
                            Monitor organization performance and manage personnel
                        </p>
                    </div>
                    
                    <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm px-6 py-4 rounded-2xl border border-white/20">
                        <span className="w-3 h-3 bg-emerald-400 rounded-full animate-pulse" />
                        <div>
                            <div className="text-xs font-bold uppercase tracking-wide opacity-70">Status</div>
                            <div className="text-lg font-black">All Systems Online</div>
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Stats Grid - Clean & Premium */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Card className="border-none shadow-lg hover:shadow-xl transition-shadow rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Total Employees</CardTitle>
                        <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-xl">
                            <Users className="h-5 w-5 text-blue-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-4xl font-black text-foreground">{stats.totalEmployees}</div>
                        <p className="text-xs text-muted-foreground mt-2 font-medium flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900 rounded-md">{stats.activeAdmins} Admins</span>
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">{stats.totalEmployees - stats.activeAdmins} Staff</span>
                        </p>
                    </CardContent>
                </Card>
                
                <Card className="border-none shadow-lg hover:shadow-xl transition-shadow rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Organization</CardTitle>
                        <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-xl">
                            <Briefcase className="h-5 w-5 text-purple-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-4xl font-black text-foreground">General</div>
                        <p className="text-xs text-muted-foreground mt-2 font-medium">
                            Standard Organization Structure
                        </p>
                    </CardContent>
                </Card>
                
                <Card className="border-none shadow-lg hover:shadow-xl transition-shadow rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Attendance Today</CardTitle>
                        <div className="p-3 bg-emerald-100 dark:bg-emerald-900 rounded-xl">
                            <Activity className="h-5 w-5 text-emerald-600" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-4xl font-black text-foreground">{stats.attendanceRate}%</div>
                        <p className="text-xs text-emerald-600 mt-2 font-bold flex items-center gap-1">
                            <CheckCircle className="h-3.5 w-3.5" />
                            {stats.attendanceToday} employees present
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-8 md:grid-cols-7">
                <Card className="md:col-span-4 border-none shadow-xl rounded-[32px] overflow-hidden bg-card">
                    <CardHeader className="bg-muted/20 pb-6">
                        <CardTitle className="text-2xl font-black flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-xl">
                                <Settings className="h-6 w-6 text-primary" />
                            </div>
                            Quick Management
                        </CardTitle>
                        <CardDescription className="font-medium">
                            Common administrative actions and tools at your fingertips.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2 pt-6">
                        <Button 
                            className="h-auto py-6 flex flex-col items-center gap-3 text-center hover:scale-105 transition-all rounded-2xl shadow-lg hover:shadow-xl bg-gradient-to-br from-primary to-blue-600 group" 
                            onClick={() => navigate('/dashboard/admin/register')}
                        >
                            <div className="p-3 bg-white/20 rounded-2xl group-hover:rotate-12 transition-transform">
                                <UserPlus className="h-7 w-7" />
                            </div>
                            <span className="font-bold">Create Employee Account</span>
                        </Button>
                        <Button 
                            variant="outline" 
                            className="h-auto py-6 flex flex-col items-center gap-3 text-center hover:bg-secondary/50 hover:scale-105 transition-all rounded-2xl border-2 group" 
                            onClick={() => navigate('/dashboard/admin/tasks')}
                        >
                            <div className="p-3 bg-amber-100 dark:bg-amber-900 rounded-2xl group-hover:rotate-12 transition-transform">
                                <ClipboardList className="h-7 w-7 text-amber-600" />
                            </div>
                            <span className="font-bold">Assign New Tasks</span>
                        </Button>
                        <Button 
                            variant="outline" 
                            className="h-auto py-6 flex flex-col items-center gap-3 text-center hover:bg-secondary/50 hover:scale-105 transition-all rounded-2xl border-2 group" 
                            onClick={() => navigate('/dashboard/admin/manage')}
                        >
                            <div className="p-3 bg-indigo-100 dark:bg-indigo-900 rounded-2xl group-hover:rotate-12 transition-transform">
                                <Settings className="h-7 w-7 text-indigo-600" />
                            </div>
                            <span className="font-bold">Manage All Staff</span>
                        </Button>
                        <Button 
                            variant="outline" 
                            className="h-auto py-6 flex flex-col items-center gap-3 text-center hover:bg-secondary/50 hover:scale-105 transition-all rounded-2xl border-2 group" 
                            onClick={() => navigate('/dashboard/attendance-logs')}
                        >
                            <div className="p-3 bg-emerald-100 dark:bg-emerald-900 rounded-2xl group-hover:rotate-12 transition-transform">
                                <FileText className="h-7 w-7 text-emerald-600" />
                            </div>
                            <span className="font-bold">View Attendance History</span>
                        </Button>
                    </CardContent>
                </Card>
                
                <Card className="md:col-span-3 border-none shadow-xl rounded-[32px] overflow-hidden bg-card">
                    <CardHeader className="bg-muted/20 pb-6">
                        <CardTitle className="text-xl font-black flex items-center gap-3">
                            <div className="p-2 bg-amber-100 dark:bg-amber-900 rounded-xl">
                                <Activity className="h-5 w-5 text-amber-600" />
                            </div>
                            Recent Activity
                        </CardTitle>
                        <CardDescription className="font-medium">
                            Latest system events and updates.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-3 pt-6">
                        {stats.recentActivity.map((item, i) => (
                            <div 
                                key={i} 
                                className="flex items-center gap-4 p-4 rounded-2xl bg-muted/30 hover:bg-muted/60 transition-all border border-border/50 group cursor-default"
                                style={{ animationDelay: `${i * 50}ms` }}
                            >
                                <div className={`p-2.5 rounded-xl bg-background shadow-sm group-hover:scale-110 transition-transform`}>
                                    <item.icon className={`h-5 w-5 ${item.color}`} />
                                </div>
                                <div className="flex-1 space-y-1">
                                    <p className="text-sm font-bold leading-none">{item.msg}</p>
                                    <p className="text-xs text-muted-foreground font-medium">{item.time}</p>
                                </div>
                                <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default AdminDashboard;
