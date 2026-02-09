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
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                        Admin Command Center
                    </h1>
                    <p className="text-muted-foreground mt-2">Monitor organization performance and manage personnel.</p>
                </div>
                <div className="flex items-center gap-2 bg-background/50 backdrop-blur px-4 py-2 rounded-full border shadow-sm">
                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                    <span className="text-sm font-medium">System Online</span>
                </div>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card className="border-l-4 border-l-blue-500 shadow-md hover:shadow-lg transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Employees</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{loading ? "..." : stats.totalEmployees}</div>
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            {stats.activeAdmins} Admins, {stats.totalEmployees - stats.activeAdmins} Staff
                        </p>
                    </CardContent>
                </Card>
                
                <Card className="border-l-4 border-l-purple-500 shadow-md hover:shadow-lg transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Department Structures</CardTitle>
                        <Briefcase className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">General</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Standard Organization
                        </p>
                    </CardContent>
                </Card>
                
                <Card className="border-l-4 border-l-green-500 shadow-md hover:shadow-lg transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Attendance Today</CardTitle>
                        <Activity className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{loading ? "..." : `${stats.attendanceRate}%`}</div>
                        <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" />
                            {stats.attendanceToday} employees present
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-7 ">
                <Card className="md:col-span-4 shadow-md">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Settings className="h-5 w-5 text-primary" />
                            Quick Management
                        </CardTitle>
                        <CardDescription>
                            Common administrative actions and tools.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                        <Button className="h-auto py-4 flex flex-col items-center gap-2 text-center hover:scale-105 transition-transform" onClick={() => navigate('/dashboard/admin/register')}>
                            <UserPlus className="h-6 w-6 mb-1" />
                            <span>Create Employee Account</span>
                        </Button>
                        <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2 text-center hover:bg-secondary/50 hover:scale-105 transition-transform" onClick={() => navigate('/dashboard/admin/tasks')}>
                            <ClipboardList className="h-6 w-6 mb-1" />
                            <span>Assign New Tasks</span>
                        </Button>
                        <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2 text-center hover:bg-secondary/50 hover:scale-105 transition-transform" onClick={() => navigate('/dashboard/admin/manage')}>
                            <Settings className="h-6 w-6 mb-1" />
                            <span>Manage All Staff</span>
                        </Button>
                        <Button variant="outline" className="h-auto py-4 flex flex-col items-center gap-2 text-center hover:bg-secondary/50 hover:scale-105 transition-transform" onClick={() => navigate('/dashboard/attendance-logs')}>
                            <FileText className="h-6 w-6 mb-1" />
                            <span>View Attendance History</span>
                        </Button>
                    </CardContent>
                </Card>
                
                <Card className="md:col-span-3 shadow-md">
                    <CardHeader>
                        <CardTitle>Recent Activity</CardTitle>
                        <CardDescription>
                            Latest system events and updates.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        {stats.recentActivity.map((item, i) => (
                            <div key={i} className="flex items-center gap-4 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                                <item.icon className={`h-5 w-5 ${item.color}`} />
                                <div className="flex-1 space-y-1">
                                    <p className="text-sm font-medium leading-none">{item.msg}</p>
                                    <p className="text-xs text-muted-foreground">{item.time}</p>
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default AdminDashboard;
