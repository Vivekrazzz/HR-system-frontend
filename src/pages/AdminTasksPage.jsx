import { useState, useEffect } from 'react';
import { taskService } from '../services';
import { toast } from "sonner";
import LoadingSpinner from '../components/LoadingSpinner';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Search, 
  Calendar, 
  Trash2, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ClipboardList
} from "lucide-react";

const AdminTasksPage = () => {
    // List state
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Form/Modal state
    const [showAddModal, setShowAddModal] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [assignedTo, setAssignedTo] = useState('');
    const [deadline, setDeadline] = useState('');
    const [employees, setEmployees] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [loadingEmployees, setLoadingEmployees] = useState(true);

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        if (showAddModal) {
            fetchData();
        }
    }, [showAddModal]);

    const fetchData = async () => {
        setLoading(true);
        // Fetch Employees
        try {
            const employeesData = await taskService.getAllEmployees();
            console.log("Loaded Employees:", employeesData);
            setEmployees(Array.isArray(employeesData) ? employeesData : []);
        } catch (err) {
            console.error("Failed to fetch employees:", err);
            setEmployees([]);
        } finally {
            setLoadingEmployees(false);
        }

        // Fetch Tasks
        try {
            const tasksData = await taskService.getAllTasks();
            console.log("Loaded Tasks:", tasksData);
            setTasks(Array.isArray(tasksData) ? tasksData : []);
        } catch (err) {
            console.error("Failed to fetch tasks:", err);
            setTasks([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAssign = async (e) => {
        e.preventDefault();
        
        if (!assignedTo) {
            toast.error("Please select an employee");
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                title,
                description,
                assigned_to: assignedTo,
                deadline: deadline ? new Date(deadline).toISOString() : null,
                status: 'pending'
            };
            await taskService.assignTask(payload);
            setShowAddModal(false);
            // Reset form
            setTitle('');
            setDescription('');
            setAssignedTo('');
            setDeadline('');
            // Refresh list
            fetchData();
        } catch (err) {
            toast.error('Error assigning task: ' + (err.response?.data?.detail || 'Check your permissions'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDeleteTask = async (id) => {
        if (!window.confirm("Are you sure you want to delete this task?")) return;
        try {
            await taskService.deleteTask(id);
            setTasks(tasks.filter(t => t.id !== id));
            toast.success("Task deleted");
        } catch (err) {
            toast.error("Failed to delete task");
        }
    };

    const getStatusBadge = (status) => {
        switch (status?.toLowerCase()) {
            case 'completed':
                return <Badge className="bg-green-500 hover:bg-green-600"><CheckCircle2 className="w-3 h-3 mr-1" /> Completed</Badge>;
            case 'pending':
                return <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 hover:bg-yellow-200"><Clock className="w-3 h-3 mr-1" /> Pending</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const filteredTasks = tasks.filter(task => 
        task.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        task.assigned_to_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Task Management</h2>
                    <p className="text-muted-foreground">Monitor and assign tasks across the organization.</p>
                </div>
                <Button onClick={() => setShowAddModal(true)}>
                    <Plus className="mr-2 h-4 w-4" /> Create New Task
                </Button>
            </div>

            <div className="flex items-center gap-2 max-w-sm">
                <div className="relative w-full">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search tasks or employees..."
                        className="pl-8"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            <Card>
                <CardContent className="p-0">
                    {loading ? (
                        <LoadingSpinner message="Retrieving organizational tasks..." />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[300px]">Task Title</TableHead>
                                    <TableHead>Assigned To</TableHead>
                                    <TableHead>Deadline</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredTasks.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                            No tasks found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredTasks.map(task => (
                                        <TableRow key={task.id}>
                                            <TableCell>
                                                <div className="font-medium text-base">{task.title}</div>
                                                <div className="text-xs text-muted-foreground truncate max-w-[250px]">{task.description}</div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary">
                                                        {task.assigned_to_name?.[0] || '?'}
                                                    </div>
                                                    <span className="text-sm">{task.assigned_to_name || 'Unassigned'}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center text-sm text-muted-foreground">
                                                    <Calendar className="w-3.5 h-3.5 mr-1.5" />
                                                    {task.deadline ? new Date(task.deadline).toLocaleDateString() : 'No deadline'}
                                                </div>
                                            </TableCell>
                                            <TableCell>{getStatusBadge(task.status)}</TableCell>
                                            <TableCell className="text-right">
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="text-destructive hover:bg-destructive/10"
                                                    onClick={() => handleDeleteTask(task.id)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Create Task Modal */}
            <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
                <DialogContent className="max-w-2xl bg-background border shadow-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ClipboardList className="h-5 w-5 text-primary" />
                            Create New Task
                        </DialogTitle>
                        <DialogDescription>
                            Assign a new task to an employee. They will be notified on their dashboard.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleAssign} className="space-y-6 pt-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="title">Task Title</Label>
                                    <Input 
                                        id="title" 
                                        placeholder="e.g. Monthly Performance Review" 
                                        value={title} 
                                        onChange={(e) => setTitle(e.target.value)} 
                                        required 
                                    />
                                </div>
                                
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <Label htmlFor="assignedTo">Assign To</Label>
                                        <span className="text-[10px] text-muted-foreground italic">
                                            {loadingEmployees ? "Syncing..." : `(${employees.length} available)`}
                                        </span>
                                    </div>
                                    <Select 
                                        value={assignedTo} 
                                        onValueChange={setAssignedTo}
                                        required
                                    >
                                        <SelectTrigger id="assignedTo" className="w-full border-primary/20 focus:ring-primary">
                                            <SelectValue placeholder={loadingEmployees ? "Fetching list..." : "Choose an employee"} />
                                        </SelectTrigger>
                                        <SelectContent className="z-[150] shadow-xl border-primary/10">
                                            {employees.length === 0 && !loadingEmployees ? (
                                                <div className="p-4 text-sm text-center text-muted-foreground">
                                                    No employees found in system.
                                                </div>
                                            ) : (
                                                employees.map(emp => (
                                                    <SelectItem key={emp.id} value={String(emp.id)}>
                                                        <div className="flex flex-col">
                                                            <span>{emp.first_name || emp.last_name ? `${emp.first_name} ${emp.last_name}` : "Unnamed User"}</span>
                                                            <span className="text-[10px] text-muted-foreground">{emp.email}</span>
                                                        </div>
                                                    </SelectItem>
                                                ))
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="deadline">Deadline</Label>
                                    <Input 
                                        id="deadline" 
                                        type="datetime-local" 
                                        value={deadline} 
                                        onChange={(e) => setDeadline(e.target.value)} 
                                        required 
                                    />
                                </div>
                            </div>

                            <div className="space-y-2 flex flex-col">
                                <Label htmlFor="description">Task Description</Label>
                                <Textarea 
                                    id="description" 
                                    placeholder="Provide detailed instructions..." 
                                    className="flex-1 min-h-[150px] resize-none"
                                    value={description} 
                                    onChange={(e) => setDescription(e.target.value)} 
                                    required 
                                />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
                            <Button type="submit" disabled={submitting}>
                                {submitting ? 'Creating...' : 'Assign Task'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default AdminTasksPage;
