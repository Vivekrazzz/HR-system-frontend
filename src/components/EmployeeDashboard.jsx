import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { taskService, attendanceService, projectService } from '../services';
import { useLocation } from '../hooks/useLocation';
import LoadingSpinner from './LoadingSpinner';
import { toast } from 'sonner';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle2,
  Clock,
  Calendar,
  AlertCircle,
  MapPin,
  Briefcase,
  TrendingUp,
  Activity,
  Bell,
  ArrowRight,
  Timer,
  CheckCircle,
  XCircle,
  Loader2,
  LogOut,
  ChevronDown,
  ArrowUpDown,
  Check,
  X
} from "lucide-react";

const EmployeeDashboard = () => {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('user') || '{}');
        } catch {
            return {};
        }
    });
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    
    useEffect(() => {
        const handleUserUpdate = () => {
            try {
                setUser(JSON.parse(localStorage.getItem('user') || '{}'));
            } catch (error) {
                console.error("Failed to update user", error);
            }
        };
        window.addEventListener('user-update', handleUserUpdate);
        window.addEventListener('storage', handleUserUpdate);
        return () => {
            window.removeEventListener('user-update', handleUserUpdate);
            window.removeEventListener('storage', handleUserUpdate);
        };
    }, []);

    // Attendance State
    const { lat, lng, error: geoError, refresh: refreshLocation } = useLocation();
    const [attendanceMode, setAttendanceMode] = useState('in'); // 'in' or 'out'
    const [attendanceNote, setAttendanceNote] = useState('');
    const [submittingAttendance, setSubmittingAttendance] = useState(false);
    const [attendanceStatus, setAttendanceStatus] = useState(null);
    const [invitations, setInvitations] = useState([]);
    const [checkInTime, setCheckInTime] = useState(null);
    const [elapsedTime, setElapsedTime] = useState(0);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [tasksData, statusData, invitesData] = await Promise.all([
                    taskService.getMyTasks(),
                    attendanceService.getStatus(),
                    projectService.getInvitations()
                ]);
                setTasks(tasksData);
                setAttendanceStatus(statusData);
                setInvitations(invitesData);
                if (statusData.is_checked_in) {
                    setAttendanceMode('out');
                    // Set check-in time from active entry
                    const activeEntry = statusData.attendance?.entries?.find(e => !e.check_out);
                    if (activeEntry) {
                        setCheckInTime(new Date(activeEntry.check_in));
                    }
                } else {
                    setAttendanceMode('in');
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Timer effect for elapsed time
    useEffect(() => {
        if (!checkInTime) return;
        
        const interval = setInterval(() => {
            const now = new Date();
            const diff = Math.floor((now - checkInTime) / 1000); // seconds
            setElapsedTime(diff);
        }, 1000);

        return () => clearInterval(interval);
    }, [checkInTime]);

    const handleAcceptInvite = async (inviteId) => {
        try {
            await projectService.acceptInvitation(inviteId);
            // Refresh counts and lists
            const [tasksData, statusData, invitesData] = await Promise.all([
                taskService.getMyTasks(),
                attendanceService.getStatus(),
                projectService.getInvitations()
            ]);
            setTasks(tasksData);
            setAttendanceStatus(statusData);
            setInvitations(invitesData);
            alert("Invitation Accepted!");
        } catch (err) {
            alert("Failed to accept invitation");
        }
    };

    const handleRejectInvite = async (inviteId) => {
        if (!window.confirm("Are you sure you want to reject this invitation?")) return;
        try {
            await projectService.rejectInvitation(inviteId);
            setInvitations(invitations.filter(i => i.id !== inviteId));
            alert("Invitation Rejected");
        } catch (err) {
            alert("Failed to reject invitation");
        }
    };

    const handleStatusUpdate = async (taskId, newStatus) => {
        try {
            await taskService.updateTask(taskId, { status: newStatus });
            setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
        } catch (err) {
            console.error(err);
            alert('Failed to update status');
        }
    };

    const handleAttendanceSubmit = async () => {
        if (!lat || !lng) {
            refreshLocation();
            return;
        }

        setSubmittingAttendance(true);
        try {
            // Get city name from coordinates
            let cityName = 'Unknown Location';
            try {
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`, {
                    headers: { 'User-Agent': 'HR-System-V1' }
                });
                const data = await response.json();
                cityName = data.address?.city || data.address?.town || data.address?.suburb || 'Kathmandu';
            } catch (e) {
                console.error('Geo lookup failed', e);
            }

            if (attendanceMode === 'in') {
                await attendanceService.checkIn({
                    check_in_lat: lat,
                    check_in_lng: lng,
                    location_in: cityName,
                    check_in_note: attendanceNote
                });
                
                // Show success toast with green theme
                toast.success('Checked in successfully!', {
                    description: `Welcome! Your session has started at ${cityName}`,
                    duration: 4000,
                    style: {
                        background: '#10b981',
                        color: 'white',
                        border: 'none'
                    }
                });
                
                // Set check-in time to start timer
                setCheckInTime(new Date());
                setAttendanceMode('out');
            } else {
                await attendanceService.checkOut({
                    check_out_lat: lat,
                    check_out_lng: lng,
                    location_out: cityName,
                    check_out_note: attendanceNote
                });
                
                // Format elapsed time
                const hours = Math.floor(elapsedTime / 3600);
                const minutes = Math.floor((elapsedTime % 3600) / 60);
                const timeWorked = `${hours}h ${minutes}m`;
                
                toast.success('Checked out successfully!', {
                    description: `Great work! You worked for ${timeWorked} today`,
                    duration: 4000,
                    style: {
                        background: '#10b981',
                        color: 'white',
                        border: 'none'
                    }
                });
                
                setCheckInTime(null);
                setElapsedTime(0);
                setAttendanceMode('in');
            }
            setAttendanceNote('');
            
            // Refresh attendance status
            const updatedStatus = await attendanceService.getStatus();
            setAttendanceStatus(updatedStatus);
        } catch (err) {
            toast.error(err.response?.data?.error || 'Attendance submission failed');
        } finally {
            setSubmittingAttendance(false);
        }
    };

    const getStatusConfig = (status) => {
        switch (status) {
            case 'completed': 
                return { 
                    label: 'Completed', 
                    color: 'bg-green-500', 
                    lightColor: 'bg-green-50', 
                    textColor: 'text-green-700', 
                    borderColor: 'border-green-200',
                    icon: <CheckCircle2 className="h-3 w-3" />
                };
            case 'in_progress': 
                return { 
                    label: 'Active', 
                    color: 'bg-blue-500', 
                    lightColor: 'bg-blue-50', 
                    textColor: 'text-blue-700', 
                    borderColor: 'border-blue-200',
                    icon: <Timer className="h-3 w-3" />
                };
            default: 
                return { 
                    label: 'Pending', 
                    color: 'bg-amber-500', 
                    lightColor: 'bg-amber-50', 
                    textColor: 'text-amber-700', 
                    borderColor: 'border-amber-200',
                    icon: <Clock className="h-3 w-3" />
                };
        }
    };

    const stats = [
        {
            label: 'Active Tasks',
            value: tasks.filter(t => t.status !== 'completed').length,
            icon: Briefcase,
            color: 'text-blue-600',
            bg: 'bg-blue-100/50'
        },
        {
            label: 'Completed',
            value: tasks.filter(t => t.status === 'completed').length,
            icon: CheckCircle2,
            color: 'text-green-600',
            bg: 'bg-green-100/50'
        },
        {
            label: 'Efficiency',
            value: tasks.length > 0 ? `${Math.round((tasks.filter(t => t.status === 'completed').length / tasks.length) * 100)}%` : '0%',
            icon: TrendingUp,
            color: 'text-purple-600',
            bg: 'bg-purple-100/50'
        }
    ];

    return (
        <div className="space-y-8 pb-10">
            {invitations.length > 0 && (
                <div className="grid gap-4">
                    {invitations.map(invite => (
                        <div key={invite.id} className="bg-primary/5 border border-primary/20 p-5 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-4 animate-in slide-in-from-top-4 duration-500">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary/10 rounded-2xl ring-4 ring-primary/5">
                                    <Bell className="h-6 w-6 text-primary" />
                                </div>
                                <div>
                                    <h4 className="font-black text-base tracking-tight">Project Invitation</h4>
                                    <p className="text-sm text-muted-foreground font-medium">You've been invited to join <span className="font-black text-foreground">{invite.project_details?.name || 'a new project'}</span></p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 w-full md:w-auto">
                                <Button 
                                    size="sm" 
                                    onClick={() => handleAcceptInvite(invite.id)} 
                                    className="flex-1 md:flex-none rounded-2xl gap-2 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
                                >
                                    <Check className="h-4 w-4" /> Accept
                                </Button>
                                <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => handleRejectInvite(invite.id)} 
                                    className="flex-1 md:flex-none rounded-2xl gap-2 border-destructive/20 text-destructive hover:bg-destructive/10 hover:border-destructive/30"
                                >
                                    <X className="h-4 w-4" /> Decline
                                </Button>
                                <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => navigate(`/dashboard/projects/${invite.project}`)} 
                                    className="hidden md:flex rounded-2xl gap-2 font-bold"
                                >
                                    Details <ArrowRight className="h-3 w-3" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
            {/* Clean Premium Hero */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-10 text-white shadow-lg">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/5 rounded-full blur-3xl" />
                
                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div className="space-y-3">
                        <h1 className="text-3xl md:text-4xl font-bold">
                            Welcome back, {user.first_name || 'Team Member'}!
                        </h1>
                        <p className="text-white/90">
                            You have <span className="font-semibold">{tasks.filter(t => t.status !== 'completed').length}</span> active tasks
                        </p>
                    </div>
                    
                    <div className="flex items-center gap-3 bg-white/10 px-5 py-3 rounded-xl backdrop-blur-sm">
                        <Calendar className="h-6 w-6" />
                        <div>
                            <div className="text-xs opacity-80">Today</div>
                            <div className="font-bold">
                                {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>


            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {stats.map((stat, i) => (
                    <Card key={i} className="border-none shadow-md hover:shadow-lg transition-shadow rounded-xl">
                        <CardContent className="p-5 flex items-center justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase text-muted-foreground mb-1">{stat.label}</p>
                                <p className="text-2xl font-bold">{stat.value}</p>
                            </div>
                            <div className={`p-3 ${stat.bg} ${stat.color} rounded-lg`}>
                                <stat.icon className="h-5 w-5" />
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {/* Tasks Column */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                            <h2 className="text-2xl font-black flex items-center gap-3 tracking-tight">
                                <div className="p-2 bg-primary/10 rounded-xl">
                                    <Briefcase className="h-5 w-5 text-primary" />
                                </div>
                                Priority Operations
                            </h2>
                            <p className="text-sm text-muted-foreground font-medium">Tasks explicitly assigned to your role.</p>
                        </div>
                        <Button variant="ghost" onClick={() => navigate('/dashboard/tasks')} className="text-primary font-bold hover:bg-primary/5 group">
                            Full View <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    </div>

                    {loading ? (
                        <LoadingSpinner message="Syncing workspace..." />
                    ) : tasks.length > 0 ? (
                        <div className="grid gap-5">
                            {tasks.slice(0, 4).map(task => { // Show first 4 tasks
                                const status = getStatusConfig(task.status);
                                return (
                                    <Card key={task.id} className="relative group border-none shadow-sm hover:shadow-2xl hover:shadow-primary/5 transition-all duration-300 rounded-[28px] overflow-hidden bg-card border-t-[1.5px] border-primary/5">
                                        <div className={`absolute top-0 left-0 w-1.5 h-full ${status.color} opacity-70`} />
                                        <CardHeader className="pb-3 pt-6 pl-8">
                                            <div className="flex justify-between items-start">
                                                <div className="space-y-2">
                                                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] uppercase font-black tracking-widest ${status.lightColor} ${status.textColor} border ${status.borderColor}`}>
                                                        {status.icon}
                                                        {status.label}
                                                    </div>
                                                    <CardTitle className="text-xl font-bold group-hover:text-primary transition-colors">
                                                        {task.title}
                                                    </CardTitle>
                                                </div>
                                                <div className="text-[10px] font-black uppercase text-muted-foreground bg-muted/50 px-2 py-1 rounded-md">
                                                    ID: #{task.id.slice(-4)}
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="pb-6 pl-8 pr-8">
                                            <p className="text-sm text-muted-foreground/90 font-medium line-clamp-2 leading-relaxed">
                                                {task.description}
                                            </p>
                                            <div className="mt-5 flex items-center gap-4">
                                                <div className="flex items-center gap-2 text-[11px] font-bold text-muted-foreground bg-secondary/30 px-3 py-1.5 rounded-xl border border-border/50">
                                                    <Calendar className="h-3.5 w-3.5 text-primary" />
                                                    Due {new Date(task.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                </div>
                                            </div>
                                        </CardContent>
                                        <CardFooter className="pt-0 pb-6 pl-8 pr-6 flex items-center gap-3">
                                            <div className="flex-1">
                                                <Select 
                                                    defaultValue={task.status} 
                                                    onValueChange={(value) => handleStatusUpdate(task.id, value)}
                                                >
                                                    <SelectTrigger className="w-full h-10 text-[11px] font-black rounded-xl bg-muted/30 border-none hover:bg-muted/50 transition-colors focus:ring-0 uppercase tracking-wider">
                                                        <SelectValue placeholder="Update Status" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-xl border-none shadow-xl font-bold">
                                                        <SelectItem value="pending">⏳ Pending</SelectItem>
                                                        <SelectItem value="in_progress">🔄 In Progress</SelectItem>
                                                        <SelectItem value="completed">✅ Completed</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <Button size="sm" variant="outline" className="h-10 px-4 rounded-xl border-primary/10 font-bold text-[11px] uppercase tracking-wider" onClick={() => navigate('/dashboard/tasks')}>
                                                Details
                                            </Button>
                                        </CardFooter>
                                    </Card>
                                )
                            })}
                            {tasks.length > 4 && (
                                <Button variant="outline" className="w-full h-14 rounded-3xl border-dashed border-2 font-bold text-muted-foreground hover:bg-muted/30" onClick={() => navigate('/dashboard/tasks')}>
                                    Show all {tasks.length} tasks
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="bg-muted/20 border-2 border-dashed rounded-[32px] p-20 text-center flex flex-col items-center gap-6">
                            <div className="p-6 bg-primary/5 rounded-full ring-8 ring-primary/[0.02]">
                                <CheckCircle2 className="h-16 w-16 text-primary/40" />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-2xl font-black text-foreground/80">Inbox Zero!</h3>
                                <p className="text-muted-foreground max-w-xs mx-auto font-medium leading-relaxed">
                                    You have no pending assignments. Everything is under control.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar Column */}
                <div className="space-y-10">
                    <Card className={`relative overflow-hidden transition-all duration-500 rounded-[32px] border-none shadow-2xl ${attendanceMode === 'in' ? 'bg-gradient-to-br from-indigo-600 to-blue-800' : 'bg-gradient-to-br from-pink-600 to-rose-800'} text-white`}>
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
                        <CardHeader className="pt-8 px-8">
                            <div className="flex justify-between items-start mb-4">
                                <div className="p-3 bg-white/10 rounded-2xl border border-white/10">
                                    {attendanceMode === 'in' ? <Clock className="h-8 w-8" /> : <LogOut className="h-8 w-8" />}
                                </div>
                                <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    onClick={() => setAttendanceMode(attendanceMode === 'in' ? 'out' : 'in')}
                                    className="text-white hover:bg-white/10 rounded-xl font-bold uppercase tracking-tighter text-[10px]"
                                >
                                    <ArrowUpDown className="mr-2 h-3 w-3" /> Toggle {attendanceMode === 'in' ? 'Check-Out' : 'Check-In'}
                                </Button>
                            </div>
                            <CardTitle className="text-2xl font-black leading-tight">
                                {attendanceMode === 'in' ? 'Check-In' : 'Check-Out'}
                            </CardTitle>
                            <CardDescription className="text-indigo-100/70 font-medium font-bold">
                                {attendanceMode === 'in' ? 'Mark your presence for today.' : 'Save your report and leave for the day.'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-8 pb-4 space-y-4">
                            {/* Current Session Status - Show when checked in */}
                            {attendanceStatus?.is_checked_in && attendanceStatus?.attendance?.entries?.length > 0 && (
                                <div className="bg-white/5 rounded-2xl p-4 border border-white/10 space-y-3 mb-4">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-white/60">Current Session</div>
                                    {(() => {
                                        const activeEntry = attendanceStatus.attendance.entries.find(e => !e.check_out);
                                        if (!activeEntry) return null;
                                        
                                        // Format elapsed time
                                        const hours = Math.floor(elapsedTime / 3600);
                                        const minutes = Math.floor((elapsedTime % 3600) / 60);
                                        const seconds = elapsedTime % 60;
                                        
                                        return (
                                            <>
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="h-4 w-4 text-green-300" />
                                                        <span className="text-xs font-bold text-white/90">Checked In</span>
                                                    </div>
                                                    <span className="text-sm font-black text-white">
                                                        {new Date(activeEntry.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                                
                                                {/* Timer Countdown */}
                                                {checkInTime && (
                                                    <div className="flex items-center justify-between bg-white/10 rounded-xl p-3 border border-white/20">
                                                        <div className="flex items-center gap-2">
                                                            <Timer className="h-4 w-4 text-emerald-300 animate-pulse" />
                                                            <span className="text-xs font-bold text-white/90">Time Elapsed</span>
                                                        </div>
                                                        <span className="text-lg font-black text-white tabular-nums">
                                                            {String(hours).padStart(2, '0')}:{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                                                        </span>
                                                    </div>
                                                )}
                                                
                                                {activeEntry.location_in && (
                                                    <div className="flex items-center gap-2 text-xs text-white/70">
                                                        <MapPin className="h-3 w-3" />
                                                        <span className="font-medium">{activeEntry.location_in}</span>
                                                    </div>
                                                )}
                                            </>
                                        );
                                    })()}
                                </div>
                            )}
                            
                            {/* Geo Status */}
                            <div className="bg-black/10 rounded-2xl p-3 border border-white/5 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`p-1.5 rounded-full ${lat ? 'bg-green-400' : 'bg-white/20'}`}>
                                        <MapPin className="h-3 w-3 text-indigo-900" />
                                    </div>
                                    <div className="text-[10px] font-bold">
                                        {lat ? `Location Locked (${lat.toFixed(4)})` : geoError ? 'Location Access Required' : 'Requesting Location...'}
                                    </div>
                                </div>
                                {!lat && !geoError && <div className="h-3 w-3 rounded-full border-2 border-white/40 border-t-white animate-spin" />}
                            </div>

                            <div className="space-y-2">
                                <Label className="text-[10px] font-black uppercase tracking-widest text-white/60">Session Note</Label>
                                <Textarea 
                                    placeholder={attendanceMode === 'in' ? "Ready for work..." : "Finished today's goals..."}
                                    value={attendanceNote}
                                    onChange={(e) => setAttendanceNote(e.target.value)}
                                    className="bg-white/10 border-white/10 text-white placeholder:text-white/40 focus:ring-0 rounded-xl resize-none min-h-[80px] text-xs font-semibold"
                                />
                            </div>
                        </CardContent>
                        <CardFooter className="px-8 pb-8 pt-0">
                            <Button 
                                className="w-full bg-white text-indigo-700 hover:bg-blue-50 h-14 rounded-[20px] font-black text-sm shadow-xl shadow-black/10 transition-all hover:scale-[1.02] active:scale-95 group"
                                size="lg"
                                disabled={submittingAttendance || !lat}
                                onClick={handleAttendanceSubmit}
                            >
                                {submittingAttendance ? (
                                    <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Verifying...</>
                                ) : (
                                    <>
                                        <CheckCircle className="mr-2 h-5 w-5" /> 
                                        Confirm {attendanceMode === 'in' ? 'Check-In' : 'Check-Out'}
                                    </>
                                )}
                            </Button>
                        </CardFooter>
                    </Card>

                    <Card className="rounded-[32px] border-primary/10 overflow-hidden bg-card shadow-sm border-t-[1.5px]">
                        <CardHeader className="bg-muted/10 pb-4">
                            <CardTitle className="text-xl font-black flex items-center gap-3">
                                <div className="p-2 bg-amber-100/50 rounded-xl">
                                    <Bell className="h-5 w-5 text-amber-600" />
                                </div>
                                Bulletins
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 pt-6">
                            <div className="group relative p-4 rounded-2xl bg-muted/20 border border-border/50 hover:bg-muted/40 transition-all cursor-default overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-amber-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                <h4 className="text-sm font-black text-foreground flex items-center gap-2 uppercase tracking-wide">
                                    <span className="text-lg">🎉</span> Office Holiday
                                </h4>
                                <p className="text-xs text-muted-foreground mt-2 font-medium leading-relaxed">
                                    Friday is the company retreat. All offices remain closed.
                                </p>
                            </div>
                            <div className="group relative p-4 rounded-2xl bg-muted/20 border border-border/50 hover:bg-muted/40 transition-all cursor-default overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                <h4 className="text-sm font-black text-foreground flex items-center gap-2 uppercase tracking-wide">
                                    <span className="text-lg">📢</span> System Sync
                                </h4>
                                <p className="text-xs text-muted-foreground mt-2 font-medium leading-relaxed">
                                    Routine maintenance on building Saturday, 10 PM.
                                </p>
                            </div>
                        </CardContent>
                        <CardFooter className="bg-muted/5 border-t py-4">
                            <Button variant="ghost" className="w-full text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                                Archive
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default EmployeeDashboard;
