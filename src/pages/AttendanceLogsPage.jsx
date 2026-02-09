import { useState, useEffect } from 'react';
import { attendanceService } from '../services';
import LoadingSpinner from '../components/LoadingSpinner';
import { Input } from "@/components/ui/input";
import { Calendar as CalendarIcon, FilterX } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, LogOut } from 'lucide-react';

const AttendanceLogsPage = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);

    const fetchLogs = (date) => {
        setLoading(true);
        attendanceService.getLogs(date)
            .then(data => {
                setLogs(data);
                setLoading(false);
            })
            .catch(err => {
                console.error(err);
                setLoading(false);
            });
    };

    useEffect(() => {
        fetchLogs(filterDate);
    }, [filterDate]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Attendance Activity Logs</h1>
                    <p className="text-muted-foreground">Monitor employee check-in and check-out times.</p>
                </div>
                
                <div className="flex items-center gap-3 bg-card p-2 rounded-2xl border border-border shadow-sm">
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-xl text-primary font-bold text-xs uppercase tracking-tighter">
                        <CalendarIcon className="h-3.5 w-3.5" />
                        Target Date
                    </div>
                    <Input 
                        type="date" 
                        value={filterDate}
                        onChange={(e) => setFilterDate(e.target.value)}
                        className="w-[160px] h-9 border-none focus-visible:ring-0 bg-transparent font-bold cursor-pointer"
                    />
                    {filterDate && (
                        <button 
                            onClick={() => setFilterDate('')}
                            className="p-1.5 hover:bg-muted rounded-lg transition-colors text-muted-foreground"
                            title="Clear filter"
                        >
                            <FilterX className="h-4 w-4" />
                        </button>
                    )}
                </div>
            </div>
            
            <Card>
                <CardContent className="p-0">
                    {loading ? (
                         <LoadingSpinner message="Auditing activity logs..." />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Employee</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Daily Summary</TableHead>
                                    <TableHead>Total Hours</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {logs.length > 0 ? logs.map(log => (
                                    <TableRow key={log.id} className="align-top">
                                        <TableCell className="py-6">
                                            <div className="font-bold text-foreground">{log.employee_details?.first_name} {log.employee_details?.last_name}</div>
                                            <div className="text-xs text-muted-foreground font-medium">{log.employee_details?.email}</div>
                                        </TableCell>
                                        <TableCell className="py-6 font-mono text-xs font-bold uppercase tracking-wider">
                                            {new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </TableCell>
                                        <TableCell className="py-6 min-w-[400px]">
                                            <div className="space-y-4">
                                                {log.entries?.map((entry, idx) => (
                                                    <div key={idx} className="flex items-center gap-6 text-xs bg-muted/30 p-3 rounded-2xl border border-border/50">
                                                        <div className="space-y-1 flex-1">
                                                            <div className="flex items-center gap-2 font-black uppercase tracking-tighter text-indigo-600">
                                                                <Clock className="h-3 w-3" /> Check-In
                                                            </div>
                                                            <div className="font-bold">{new Date(entry.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                                            <div className="flex items-center gap-1 opacity-70 font-medium"><MapPin className="h-2 w-2" /> {entry.location_in || 'Remote'}</div>
                                                        </div>
                                                        <div className="h-8 w-[1px] bg-border" />
                                                        <div className="space-y-1 flex-1">
                                                            <div className="flex items-center gap-2 font-black uppercase tracking-tighter text-rose-600">
                                                                <LogOut className="h-3 w-3" /> Check-Out
                                                            </div>
                                                            <div className="font-bold">
                                                                {entry.check_out ? new Date(entry.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : <Badge className="h-5 px-1 bg-green-500 scale-75 origin-left">Active</Badge>}
                                                            </div>
                                                            <div className="flex items-center gap-1 opacity-70 font-medium"><MapPin className="h-2 w-2" /> {entry.location_out || (entry.check_out ? 'Remote' : '--')}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-6 font-black text-lg text-primary">
                                            {log.total_duration_display}
                                        </TableCell>
                                    </TableRow>
                                )) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-72 text-center text-muted-foreground bg-muted/5">
                                            <div className="flex flex-col items-center justify-center gap-4">
                                                <div className="p-6 bg-muted/50 rounded-full animate-pulse">
                                                    <Clock className="h-10 w-10 opacity-20" />
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="font-black uppercase tracking-[0.2em] text-[10px]">No Activity Found</p>
                                                    <p className="text-sm font-medium opacity-60">
                                                        No attendance records recorded for {new Date(filterDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

export default AttendanceLogsPage;
