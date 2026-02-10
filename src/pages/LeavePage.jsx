// Leave Management Page
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isWithinInterval, parseISO } from "date-fns";
import { 
    Calendar as CalendarIcon, 
    Clock, 
    CheckCircle2, 
    XCircle, 
    AlertCircle,
    Plus,
    Calendar,
    Plane,
    Stethoscope,
    Briefcase,
    MoreVertical,
    Check,
    X,
    ChevronLeft,
    ChevronRight,
    Search
} from "lucide-react";
import { leaveService } from "@/services";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { 
    Form, 
    FormControl, 
    FormDescription, 
    FormField, 
    FormItem, 
    FormLabel, 
    FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getAvatarUrl, cn } from "@/lib/utils";

const leaveSchema = z.object({
    start_date: z.string().min(1, "Start date is required"),
    end_date: z.string().min(1, "End date is required"),
    leave_type: z.string().min(1, "Leave type is required"),
    reason: z.string().min(10, "Reason must be at least 10 characters"),
}).refine(data => {
    const start = new Date(data.start_date);
    const end = new Date(data.end_date);
    return end >= start;
}, {
    message: "End date cannot be before start date",
    path: ["end_date"]
});

const LeavePage = () => {
    const [myLeaves, setMyLeaves] = useState([]);
    const [subordinateLeaves, setSubordinateLeaves] = useState([]);
    const [whosOut, setWhosOut] = useState([]);
    const [allWhosOut, setAllWhosOut] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const isManager = user.role === 'manager' || user.role === 'admin';
    const isAdmin = user.role === 'admin';

    const form = useForm({
        resolver: zodResolver(leaveSchema),
        defaultValues: {
            start_date: format(new Date(), "yyyy-MM-dd"),
            end_date: format(new Date(), "yyyy-MM-dd"),
            leave_type: "casual",
            reason: "",
        },
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [my, out] = await Promise.all([
                leaveService.getMyLeaves(),
                leaveService.getWhosOut()
            ]);
            setMyLeaves(my);
            setAllWhosOut(out);
            
            // Filter by department unless admin
            if (isAdmin) {
                setWhosOut(out);
            } else {
                const userDept = user.department;
                const filtered = out.filter(l => l.employee_details?.department === userDept);
                setWhosOut(filtered);
            }
            
            if (isManager) {
                const subs = await leaveService.getSubordinateLeaves();
                setSubordinateLeaves(subs);
            }
        } catch (error) {
            toast.error("Failed to fetch leave data");
        } finally {
            setLoading(false);
        }
    };

    const startDate = form.watch("start_date");
    const endDate = form.watch("end_date");

    useEffect(() => {
        if (startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            // If start date is moved beyond end date, sync end date to start date
            if (start > end) {
                form.setValue("end_date", startDate);
            }
        }
    }, [startDate, form]);

    useEffect(() => {
        fetchData();
    }, []);

    const onSubmit = async (values) => {
        setSubmitting(true);
        try {
            await leaveService.requestLeave(values);
            toast.success("Leave request submitted successfully");
            form.reset();
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.error || "Failed to submit leave request");
        } finally {
            setSubmitting(false);
        }
    };

    const handleApproval = async (id, status) => {
        try {
            await leaveService.approveLeave(id, status);
            toast.success(`Leave ${status} successfully`);
            fetchData();
        } catch (error) {
            toast.error("Action failed");
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'approved': return <Badge className="bg-green-500">Approved</Badge>;
            case 'rejected': return <Badge variant="destructive">Rejected</Badge>;
            default: return <Badge variant="outline" className="text-yellow-600 border-yellow-600">Pending</Badge>;
        }
    };

    const [currentMonth, setCurrentMonth] = useState(new Date());

    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

    const renderCalendarHeader = () => (
        <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">{format(currentMonth, "MMMM yyyy")}</h2>
            <div className="flex gap-1">
                <Button variant="outline" size="icon" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
            </div>
        </div>
    );

    const renderCalendarDays = () => {
        const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
        return (
            <div className="grid grid-cols-7 mb-2 border-b pb-2">
                {days.map(day => (
                    <div key={day} className="text-center text-xs font-medium text-muted-foreground uppercase">{day}</div>
                ))}
            </div>
        );
    };

    const renderCalendarCells = () => {
        const monthStart = startOfMonth(currentMonth);
        const monthEnd = endOfMonth(monthStart);
        const startDate = startOfWeek(monthStart);
        const endDate = endOfWeek(monthEnd);

        const days = eachDayOfInterval({ start: startDate, end: endDate });

        return (
            <div className="grid grid-cols-7 border-t border-l">
                {days.map((day, i) => {
                    const dayLeaves = whosOut.filter(leave => {
                        const start = parseISO(leave.start_date);
                        const end = parseISO(leave.end_date);
                        return isWithinInterval(day, { start, end });
                    });

                    return (
                        <div 
                            key={i} 
                            className={cn(
                                "min-h-[100px] p-2 border-r border-b transition-colors",
                                !isSameMonth(day, monthStart) ? "bg-muted/30 text-muted-foreground" : "bg-card",
                                isSameDay(day, new Date()) ? "bg-indigo-50/30" : ""
                            )}
                        >
                            <span className={cn(
                                "text-sm font-medium inline-flex items-center justify-center h-6 w-6 rounded-full mb-1",
                                isSameDay(day, new Date()) ? "bg-indigo-600 text-white" : ""
                            )}>
                                {format(day, "d")}
                            </span>
                            <div className="space-y-1">
                                {dayLeaves.slice(0, 3).map((leave, idx) => (
                                    <div 
                                        key={idx} 
                                        className="text-[10px] p-1 rounded bg-indigo-100 text-indigo-700 truncate font-medium"
                                        title={`${leave.employee_details?.first_name} - ${leave.leave_type}`}
                                    >
                                        {leave.employee_details?.first_name} ({leave.leave_type[0]})
                                    </div>
                                ))}
                                {dayLeaves.length > 3 && (
                                    <div className="text-[10px] text-muted-foreground pl-1">
                                        + {dayLeaves.length - 3} more
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    };

    const getLeaveIcon = (type) => {
        switch (type) {
            case 'sick': return <Stethoscope className="h-4 w-4 text-rose-500" />;
            case 'vacation': return <Plane className="h-4 w-4 text-sky-500" />;
            case 'emergency': return <AlertCircle className="h-4 w-4 text-amber-500" />;
            default: return <Briefcase className="h-4 w-4 text-slate-500" />;
        }
    };

    return (
        <div className="space-y-8 max-w-7xl mx-auto">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">Leave Management</h1>
                <p className="text-muted-foreground flex items-center gap-2">
                    <CalendarIcon className="h-4 w-4" />
                    Request, track, and manage employee leaves.
                </p>
            </div>

            <Tabs defaultValue="overview" className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <TabsList className="bg-slate-100/80 p-1 rounded-xl">
                        <TabsTrigger value="overview" className="rounded-lg px-6">Overview</TabsTrigger>
                        <TabsTrigger value="calendar" className="rounded-lg px-6">Leave Calendar</TabsTrigger>
                        <TabsTrigger value="request" className="rounded-lg px-6">{isManager && !user.manager ? "Inform Absence" : "New Request"}</TabsTrigger>
                        {isManager && (
                            <TabsTrigger value="team" className="rounded-lg px-6 relative">
                                Team Requests
                                {subordinateLeaves.filter(l => l.status === 'pending').length > 0 && (
                                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                                        {subordinateLeaves.filter(l => l.status === 'pending').length}
                                    </span>
                                )}
                            </TabsTrigger>
                        )}
                    </TabsList>
                </div>

                <TabsContent value="calendar" className="mt-0">
                    <Card className="border-none shadow-xl bg-white/50 backdrop-blur-sm overflow-hidden">
                        <CardHeader>
                            <CardTitle>Company Leave Calendar</CardTitle>
                            <CardDescription>View approved leaves across all departments.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-6">
                            {renderCalendarHeader()}
                            <div className="border border-border rounded-xl bg-background overflow-hidden">
                                {renderCalendarDays()}
                                {renderCalendarCells()}
                            </div>
                            <div className="mt-4 flex gap-4 text-xs">
                                <div className="flex items-center gap-1">
                                    <div className="h-3 w-3 rounded bg-indigo-100 border border-indigo-200"></div>
                                    <span>Approved Leave</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <div className="h-3 w-3 rounded bg-indigo-600"></div>
                                    <span>Today</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
                <TabsContent value="overview" className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {isManager ? (
                            <Card className="md:col-span-2 border-none shadow-xl bg-gradient-to-br from-white to-slate-50/50 backdrop-blur-sm">
                                <CardHeader>
                                    <CardTitle className="text-xl flex items-center gap-2">
                                        <Briefcase className="h-5 w-5 text-indigo-500" />
                                        Team Leave Overview
                                    </CardTitle>
                                    <CardDescription>Key metrics and upcoming absences for your team.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                                        <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100/50 group hover:scale-[1.02] transition-transform">
                                            <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">On Leave Today</div>
                                            <div className="text-2xl font-black text-indigo-900">
                                                {whosOut.filter(l => {
                                                    const today = format(new Date(), "yyyy-MM-dd");
                                                    return l.start_date <= today && l.end_date >= today;
                                                }).length}
                                            </div>
                                        </div>
                                        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100/50 group hover:scale-[1.02] transition-transform">
                                            <div className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-1">Pending Approvals</div>
                                            <div className="text-2xl font-black text-rose-900">
                                                {subordinateLeaves.filter(l => l.status === 'pending').length}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <h3 className="text-sm font-bold text-slate-700 flex items-center gap-2 uppercase tracking-wide">
                                            <Clock className="h-4 w-4" />
                                            Upcoming Team Absences
                                        </h3>
                                        <div className="max-h-[250px] overflow-y-auto pr-2 space-y-3">
                                            {subordinateLeaves.filter(l => l.status === 'approved' && new Date(l.start_date) >= new Date()).length === 0 ? (
                                                <div className="text-center py-6 text-slate-400 text-sm italic border-2 border-dashed rounded-xl">
                                                    No upcoming absences scheduled.
                                                </div>
                                            ) : (
                                                subordinateLeaves
                                                    .filter(l => l.status === 'approved' && new Date(l.start_date) >= new Date())
                                                    .sort((a,b) => new Date(a.start_date) - new Date(b.start_date))
                                                    .slice(0, 5)
                                                    .map((leave) => (
                                                        <div key={leave.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-100 shadow-sm">
                                                            <div className="flex items-center gap-3">
                                                                <Avatar className="h-8 w-8">
                                                                    <AvatarImage src={getAvatarUrl(leave.employee_details?.avatar)} />
                                                                    <AvatarFallback>{leave.employee_details?.first_name?.[0]}</AvatarFallback>
                                                                </Avatar>
                                                                <div>
                                                                    <div className="text-sm font-semibold text-slate-900">
                                                                        {leave.employee_details?.first_name} {leave.employee_details?.last_name}
                                                                    </div>
                                                                    <div className="text-[10px] text-slate-500">
                                                                        {format(new Date(leave.start_date), "MMM d")} - {format(new Date(leave.end_date), "MMM d")}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <Badge variant="outline" className="text-[9px] uppercase tracking-tighter h-5">
                                                                {leave.leave_type}
                                                            </Badge>
                                                        </div>
                                                    ))
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card className="md:col-span-2">
                                <CardHeader>
                                    <CardTitle className="text-xl flex items-center gap-2">
                                        <Clock className="h-5 w-5 text-primary" />
                                        My Recent Requests
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="h-[400px] overflow-y-auto pr-4">
                                        {myLeaves.length === 0 ? (
                                            <div className="text-center py-10 text-muted-foreground">
                                                No leave requests found.
                                            </div>
                                        ) : (
                                            <div className="space-y-4">
                                                {myLeaves.map((leave) => (
                                                    <div key={leave.id} className="flex items-center justify-between p-4 rounded-xl border bg-card hover:shadow-md transition-shadow">
                                                        <div className="flex items-center gap-4">
                                                            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center">
                                                                {getLeaveIcon(leave.leave_type)}
                                                            </div>
                                                            <div>
                                                                <div className="font-semibold capitalize">{leave.leave_type} Leave</div>
                                                                <div className="text-sm text-muted-foreground">
                                                                    {format(new Date(leave.start_date), "MMM d")} - {format(new Date(leave.end_date), "MMM d, yyyy")}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            {getStatusBadge(leave.status)}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-xl flex items-center gap-2">
                                    <CalendarIcon className="h-5 w-5 text-indigo-500" />
                                    Who's Out
                                </CardTitle>
                                <CardDescription>Employees on leave today</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="h-[400px] overflow-y-auto">
                                    {(() => {
                                        const todayStr = format(new Date(), "yyyy-MM-dd");
                                        const outToday = whosOut.filter(l => l.start_date <= todayStr && l.end_date >= todayStr);
                                        
                                        if (outToday.length === 0) {
                                            return (
                                                <div className="text-center py-10 text-muted-foreground">
                                                    Everyone is in today!
                                                </div>
                                            );
                                        }

                                        return (
                                            <div className="space-y-4">
                                                {outToday.map((leave) => (
                                                    <div key={leave.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 border border-transparent hover:border-border transition-colors">
                                                        <Avatar className="h-8 w-8">
                                                            <AvatarImage src={getAvatarUrl(leave.employee_details?.avatar)} />
                                                            <AvatarFallback className="text-[10px]">
                                                                {leave.employee_details?.first_name?.[0]}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div className="flex-1">
                                                            <div className="text-sm font-medium">
                                                                {leave.employee_details?.first_name} {leave.employee_details?.last_name}
                                                            </div>
                                                            <div className="text-[11px] text-muted-foreground">
                                                                {format(new Date(leave.start_date), "MMM d")} - {format(new Date(leave.end_date), "MMM d")}
                                                            </div>
                                                            <Badge variant="secondary" className="mt-1 text-[9px] h-4 px-1 capitalize">
                                                                {leave.leave_type}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        );
                                    })()}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="request">
                    <Card className="max-w-2xl border-none shadow-xl bg-white/50 backdrop-blur-sm">
                        <CardHeader>
                            <CardTitle>{isManager && !user.manager ? "Inform Absence" : "Request Leave"}</CardTitle>
                            <CardDescription>
                                {isManager && !user.manager 
                                    ? "Notify the system of your upcoming absence. This will be automatically recorded." 
                                    : "Fill in the details for your time off request."}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <FormField
                                            control={form.control}
                                            name="start_date"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>Start Date</FormLabel>
                                                    <FormControl>
                                                        <Input type="date" {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                        <FormField
                                            control={form.control}
                                            name="end_date"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormLabel>End Date</FormLabel>
                                                    <FormControl>
                                                        <Input type="date" min={startDate} {...field} />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                        />
                                    </div>

                                    <FormField
                                        control={form.control}
                                        name="leave_type"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Leave Type</FormLabel>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select type of leave" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="casual">Casual Leave</SelectItem>
                                                        <SelectItem value="sick">Sick Leave</SelectItem>
                                                        <SelectItem value="vacation">Vacation</SelectItem>
                                                        <SelectItem value="emergency">Emergency Leave</SelectItem>
                                                        <SelectItem value="other">Other</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="reason"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Reason</FormLabel>
                                                <FormControl>
                                                    <Textarea 
                                                        placeholder="Please provide a brief reason for your leave..." 
                                                        className="min-h-[120px]"
                                                        {...field} 
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <Button type="submit" className="w-full" disabled={submitting}>
                                        {submitting && <Clock className="mr-2 h-4 w-4 animate-spin" />}
                                        {isManager && !user.manager ? "Inform Absence" : "Submit Leave Request"}
                                    </Button>
                                </form>
                            </Form>
                        </CardContent>
                    </Card>
                </TabsContent>

                {isManager && (
                    <TabsContent value="team">
                        <Card>
                            <CardHeader>
                                <CardTitle>Team Leave Requests</CardTitle>
                                <CardDescription>Manage and approve leaves for your subordinates.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {subordinateLeaves.length === 0 ? (
                                        <div className="text-center py-10 text-muted-foreground">
                                            No pending requests from your team.
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                            {subordinateLeaves.map((leave) => (
                                                <Card key={leave.id} className={cn(
                                                    "overflow-hidden border-l-4",
                                                    leave.status === 'pending' ? "border-l-yellow-400" : 
                                                    leave.status === 'approved' ? "border-l-green-400" : "border-l-rose-400"
                                                )}>
                                                    <CardContent className="p-0">
                                                        <div className="p-4 space-y-4">
                                                            <div className="flex items-center gap-3">
                                                                <Avatar className="h-10 w-10">
                                                                    <AvatarImage src={getAvatarUrl(leave.employee_details?.avatar)} />
                                                                    <AvatarFallback>
                                                                        {leave.employee_details?.first_name?.[0]}
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                                <div>
                                                                    <div className="font-bold">{leave.employee_details?.first_name} {leave.employee_details?.last_name}</div>
                                                                    <div className="text-xs text-muted-foreground">{leave.employee_details?.designation}</div>
                                                                </div>
                                                            </div>

                                                            <div className="space-y-2 text-sm">
                                                                <div className="flex justify-between">
                                                                    <span className="text-muted-foreground">Type:</span>
                                                                    <span className="capitalize font-medium">{leave.leave_type}</span>
                                                                </div>
                                                                <div className="flex justify-between">
                                                                    <span className="text-muted-foreground">Duration:</span>
                                                                    <span className="font-medium">
                                                                        {format(new Date(leave.start_date), "MMM d")} - {format(new Date(leave.end_date), "MMM d")}
                                                                    </span>
                                                                </div>
                                                                <div className="pt-2">
                                                                    <div className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider mb-1">Reason:</div>
                                                                    <p className="text-xs line-clamp-2 italic bg-muted/50 p-2 rounded">"{leave.reason}"</p>
                                                                </div>
                                                            </div>

                                                            {leave.status === 'pending' && (
                                                                <div className="flex gap-2 pt-2">
                                                                    <Button 
                                                                        size="sm" 
                                                                        className="flex-1 bg-green-600 hover:bg-green-700"
                                                                        onClick={() => handleApproval(leave.id, 'approved')}
                                                                    >
                                                                        <Check className="h-4 w-4 mr-1" /> Approve
                                                                    </Button>
                                                                    <Button 
                                                                        size="sm" 
                                                                        variant="destructive" 
                                                                        className="flex-1"
                                                                        onClick={() => handleApproval(leave.id, 'rejected')}
                                                                    >
                                                                        <X className="h-4 w-4 mr-1" /> Reject
                                                                    </Button>
                                                                </div>
                                                            )}
                                                            {leave.status !== 'pending' && (
                                                                <div className="flex justify-center pt-2">
                                                                    {getStatusBadge(leave.status)}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                )}
            </Tabs>
        </div>
    );
};

export default LeavePage;
