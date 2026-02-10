import { useState, useEffect } from 'react';
import { taskService } from '../services';
import { toast } from "sonner";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import LoadingSpinner from '../components/LoadingSpinner';
import { Plus, Calendar, Clock, CheckCircle2, CircleDashed, Eye, ClipboardList, Timer, AlertCircle } from 'lucide-react';

const TasksPage = () => {
    // Task List State
    const [tasks, setTasks] = useState([]);
    const [loadingTasks, setLoadingTasks] = useState(true);

    // Create Task State
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [deadline, setDeadline] = useState('');
    const [creating, setCreating] = useState(false);
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    // Details State
    const [selectedTask, setSelectedTask] = useState(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    useEffect(() => {
        fetchTasks();
    }, []);

    const fetchTasks = async () => {
        try {
            const data = await taskService.getMyTasks();
            setTasks(data);
        } catch (err) {
            console.error('Error fetching tasks:', err);
        } finally {
            setLoadingTasks(false);
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        setCreating(true);

        const currentUser = JSON.parse(localStorage.getItem('user'));

        try {
            await taskService.assignTask({
                title,
                description,
                assigned_to: currentUser.id,
                deadline: deadline,
                status: 'pending'
            });
            // Reset form
            setTitle('');
            setDescription('');
            setDeadline('');
            setIsCreateOpen(false);
            fetchTasks(); // Refresh list
        } catch (err) {
            toast.error('Error creating task: ' + (err.response?.data?.detail || err.message || 'Unknown error'));
        } finally {
            setCreating(false);
        }
    };

    const handleStatusUpdate = async (taskId, newStatus) => {
        try {
            await taskService.updateTask(taskId, { status: newStatus });
            setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
            if (selectedTask?.id === taskId) {
                setSelectedTask({ ...selectedTask, status: newStatus });
            }
        } catch (err) {
            toast.error('Failed to update status');
            console.error(err);
        }
    };

    const handleViewDetails = (task) => {
        setSelectedTask(task);
        setIsDetailsOpen(true);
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
                    label: 'In Progress', 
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

    const getDeadlineInfo = (deadline) => {
        const date = new Date(deadline);
        const now = new Date();
        const diff = date - now;
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
        
        let color = 'text-muted-foreground';
        if (days < 0) color = 'text-destructive font-semibold';
        else if (days <= 2) color = 'text-amber-600 font-semibold';
        
        return {
            text: days < 0 ? 'Overdue' : days === 0 ? 'Due Today' : `Due in ${days} days`,
            color: color
        };
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-700 pb-10">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-r from-primary/5 via-transparent to-transparent p-6 rounded-2xl border border-primary/10">
                <div className="space-y-1">
                    <h1 className="text-4xl font-extrabold tracking-tight text-foreground bg-clip-text text-transparent bg-gradient-to-b from-foreground to-foreground/70">
                        My Workspace
                    </h1>
                    <p className="text-muted-foreground flex items-center gap-2">
                        <ClipboardList className="h-4 w-4 text-primary" />
                        You have <span className="font-bold text-primary">{tasks.filter(t => t.status !== 'completed').length}</span> active tasks today.
                    </p>
                </div>
                
                <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                    <DialogTrigger asChild>
                        <Button size="lg" className="rounded-full px-8 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-0.5 active:translate-y-0 capitalize tracking-wide font-semibold">
                            <Plus className="mr-2 h-5 w-5" /> Create Task
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[500px] border-none shadow-2xl overflow-hidden ring-1 ring-black/5">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50" />
                        <form onSubmit={handleCreate}>
                            <DialogHeader className="pt-4">
                                <DialogTitle className="text-2xl font-bold flex items-center gap-3">
                                    <div className="p-2 bg-primary/10 rounded-xl">
                                        <Plus className="h-5 w-5 text-primary" />
                                    </div>
                                    Create New Task
                                </DialogTitle>
                                <DialogDescription className="text-base">
                                    Fill in the details below to add a new task.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-5 py-6">
                                <div className="space-y-2">
                                    <Label htmlFor="title" className="text-sm font-semibold text-foreground/80">Task Title</Label>
                                    <Input 
                                        id="title" 
                                        value={title} 
                                        onChange={(e) => setTitle(e.target.value)} 
                                        placeholder="e.g., Q1 Performance Review"
                                        className="h-11 rounded-xl focus-visible:ring-primary/20"
                                        required 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="description" className="text-sm font-semibold text-foreground/80">Detailed Instructions</Label>
                                    <Textarea 
                                        id="description" 
                                        value={description} 
                                        onChange={(e) => setDescription(e.target.value)} 
                                        placeholder="Describe the objective and requirements..."
                                        className="min-h-[140px] resize-none rounded-xl focus-visible:ring-primary/20 p-4"
                                        required 
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="deadline" className="text-sm font-semibold text-foreground/80">Deadline</Label>
                                    <div className="relative">
                                        <Calendar className="absolute left-3 top-3 h-5 w-5 text-muted-foreground pointer-events-none" />
                                        <Input 
                                            type="datetime-local" 
                                            id="deadline" 
                                            value={deadline} 
                                            onChange={(e) => setDeadline(e.target.value)} 
                                            className="h-11 pl-10 rounded-xl focus-visible:ring-primary/20"
                                            required 
                                        />
                                    </div>
                                </div>
                            </div>
                            <DialogFooter className="pb-2">
                                <Button type="submit" disabled={creating} className="w-full h-12 rounded-xl text-md font-bold shadow-lg shadow-primary/10">
                                    {creating ? (
                                        <><CircleDashed className="animate-spin mr-2 h-5 w-5" /> Creating...</>
                                    ) : 'Finalize Task'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {loadingTasks ? (
                <LoadingSpinner message="Sourcing tasks from server..." />
            ) : tasks.length === 0 ? (
                <Card className="text-center py-20 flex flex-col items-center gap-6 border-dashed border-2 bg-muted/5 rounded-3xl">
                    <div className="p-6 bg-primary/5 rounded-full ring-8 ring-primary/[0.02]">
                        <ClipboardList className="h-16 w-16 text-primary/40" />
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-2xl font-bold text-foreground/80">All Caught Up!</h3>
                        <p className="text-muted-foreground max-w-sm mx-auto text-lg leading-relaxed">
                            Your task board is completely empty. Take a moment to breathe or start a new project.
                        </p>
                    </div>
                    <Button variant="outline" className="rounded-full px-8 border-primary/20 hover:bg-primary/5 transition-all" onClick={() => setIsCreateOpen(true)}>
                        <Plus className="mr-2 h-4 w-4" /> Add Task
                    </Button>
                </Card>
            ) : (
                <div className="grid gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                    {tasks.map(task => {
                        const status = getStatusConfig(task.status);
                        const deadlineInfo = getDeadlineInfo(task.deadline);
                        return (
                            <Card key={task.id} className="relative flex flex-col h-full bg-card border-primary/10 rounded-[24px] overflow-hidden group hover:shadow-2xl hover:shadow-primary/5 transition-all duration-300 hover:-translate-y-1.5 border-t-[1.5px]">
                                {/* Status Accent Bar */}
                                <div className={`absolute top-0 left-0 w-1.5 h-full ${status.color} opacity-80`} />
                                
                                <CardHeader className="pb-4 pt-6 pl-8">
                                    <div className="flex justify-between items-center mb-4">
                                        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] uppercase font-black tracking-widest ${status.lightColor} ${status.textColor} border ${status.borderColor}`}>
                                            {status.icon}
                                            {status.label}
                                        </div>
                                        <div className={`text-[11px] font-bold ${deadlineInfo.color} flex items-center gap-1.5`}>
                                            <AlertCircle className="h-3 w-3" />
                                            {deadlineInfo.text}
                                        </div>
                                    </div>
                                    <CardTitle className="text-xl font-bold text-foreground leading-tight group-hover:text-primary transition-colors duration-300">
                                        {task.title}
                                    </CardTitle>
                                </CardHeader>
                                
                                <CardContent className="flex-1 pb-6 pl-8 pr-6">
                                    <p className="text-sm text-muted-foreground/90 line-clamp-3 leading-relaxed min-h-[4.5rem]">
                                        {task.description}
                                    </p>
                                    
                                    <div className="mt-6 flex flex-wrap items-center gap-4">
                                        <div className="flex items-center gap-2 text-xs font-semibold text-foreground/70 bg-secondary/50 px-3 py-1.5 rounded-lg border border-border">
                                            <Calendar className="h-3.5 w-3.5 text-primary" />
                                            {new Date(task.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                        </div>
                                        <div className="flex items-center gap-2 text-xs font-semibold text-foreground/70 bg-secondary/50 px-3 py-1.5 rounded-lg border border-border">
                                            <Clock className="h-3.5 w-3.5 text-primary" />
                                            {new Date(task.deadline).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    </div>
                                </CardContent>
                                
                                <CardFooter className="pt-0 pb-6 pl-8 pr-6 flex gap-3">
                                    <Select 
                                        defaultValue={task.status} 
                                        onValueChange={(value) => handleStatusUpdate(task.id, value)}
                                    >
                                        <SelectTrigger className="flex-1 h-11 text-xs font-bold rounded-xl bg-muted/30 border-none hover:bg-muted/50 transition-colors focus:ring-0">
                                            <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl border-none shadow-xl">
                                            <SelectItem value="pending" className="rounded-lg">⏳ Pending</SelectItem>
                                            <SelectItem value="in_progress" className="rounded-lg">🔄 In Progress</SelectItem>
                                            <SelectItem value="completed" className="rounded-lg">✅ Completed</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    
                                    <Button 
                                        variant="default" 
                                        className="h-11 px-5 rounded-xl bg-primary shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center gap-2 font-bold text-xs"
                                        onClick={() => handleViewDetails(task)}
                                    >
                                        View
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Premium Task Details Modal */}
            <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
                <DialogContent className="sm:max-w-[650px] p-0 overflow-hidden border-none shadow-3xl bg-card">
                    {selectedTask && (
                        <>
                            <div className={`h-2.5 w-full ${getStatusConfig(selectedTask.status).color} shadow-[0_2px_10px_rgba(0,0,0,0.1)]`} />
                            
                            <div className="p-8 space-y-8 bg-gradient-to-b from-transparent to-primary/[0.02]">
                                <DialogHeader className="space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-4">
                                        <Badge className={`px-4 py-1.5 text-xs font-black uppercase tracking-[0.15em] border-none shadow-sm ${getStatusConfig(selectedTask.status).color} text-white rounded-full`}>
                                            {selectedTask.status.replace('_', ' ')}
                                        </Badge>
                                        
                                        <div className="flex items-center gap-3">
                                            <div className="flex items-center gap-2 text-[11px] font-bold text-muted-foreground uppercase tracking-wider bg-muted/50 px-3 py-1.5 rounded-lg">
                                                <Calendar className="h-4 w-4 text-primary" />
                                                Due {new Date(selectedTask.deadline).toLocaleDateString()}
                                            </div>
                                            {selectedTask.status === 'completed' && (
                                                <div className="animate-in fade-in zoom-in duration-500 flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-[11px] font-bold border border-green-100 uppercase tracking-wider">
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    Verified
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <DialogTitle className="text-3xl font-black text-foreground leading-[1.1] tracking-tight">
                                            {selectedTask.title}
                                        </DialogTitle>
                                        <p className="text-sm text-muted-foreground flex items-center gap-2 font-medium">
                                            <Timer className="h-4 w-4" />
                                            Task added on {new Date(selectedTask.created_at).toLocaleString()}
                                        </p>
                                    </div>
                                </DialogHeader>

                                <div className="space-y-8">
                                    <div className="relative group">
                                        <div className="absolute -inset-2 bg-gradient-to-r from-primary/10 to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                                        <h4 className="text-[11px] font-black text-primary/70 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                                            <ClipboardList className="h-4 w-4" />
                                            Task Description & Scope
                                        </h4>
                                        <div className="bg-muted/40 p-6 rounded-[20px] border border-border/50 shadow-inner">
                                            <p className="text-base text-foreground/80 whitespace-pre-wrap leading-[1.6] font-medium">
                                                {selectedTask.description}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="bg-card p-5 rounded-2xl border border-primary/5 shadow-sm space-y-2">
                                            <div className="text-[10px] text-muted-foreground uppercase font-black tracking-widest flex items-center gap-2">
                                                <AlertCircle className="h-3 h-3 text-primary" />
                                                Time Remaining
                                            </div>
                                            <div className={`text-lg font-bold ${getDeadlineInfo(selectedTask.deadline).color}`}>
                                                {getDeadlineInfo(selectedTask.deadline).text}
                                            </div>
                                        </div>
                                        <div className="bg-card p-5 rounded-2xl border border-primary/5 shadow-sm space-y-2">
                                            <div className="text-[10px] text-muted-foreground uppercase font-black tracking-widest flex items-center gap-2">
                                                <Plus className="h-3 h-3 text-primary" />
                                                Priority Level
                                            </div>
                                            <div className="text-lg font-bold text-foreground/80 flex items-center gap-2">
                                                <Badge variant="outline" className="border-primary/20 bg-primary/[0.02] text-primary font-bold">Standard</Badge>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <DialogFooter className="pt-8 border-t border-border/50 flex flex-col gap-6">
                                    <div className="w-full">
                                        <div className="text-[10px] text-muted-foreground uppercase font-black tracking-[0.2em] mb-4 text-center">Update Task Progression</div>
                                        <div className="flex p-1.5 bg-muted rounded-[20px] gap-2 border border-border/50">
                                            <Button 
                                                variant="ghost" 
                                                className={`flex-1 h-12 rounded-[14px] text-xs font-bold transition-all duration-300 ${selectedTask.status === 'pending' ? 'bg-background shadow-md text-amber-600 scale-100 ring-1 ring-black/5' : 'hover:bg-background/50 opacity-60'}`}
                                                onClick={() => handleStatusUpdate(selectedTask.id, 'pending')}
                                            >
                                                Pending
                                            </Button>
                                            <Button 
                                                variant="ghost" 
                                                className={`flex-1 h-12 rounded-[14px] text-xs font-bold transition-all duration-300 ${selectedTask.status === 'in_progress' ? 'bg-background shadow-md text-blue-600 scale-100 ring-1 ring-black/5' : 'hover:bg-background/50 opacity-60'}`}
                                                onClick={() => handleStatusUpdate(selectedTask.id, 'in_progress')}
                                            >
                                                Active
                                            </Button>
                                            <Button 
                                                variant="ghost" 
                                                className={`flex-1 h-12 rounded-[14px] text-xs font-bold transition-all duration-300 ${selectedTask.status === 'completed' ? 'bg-green-600 text-white shadow-xl shadow-green-200 scale-100' : 'hover:bg-background/50 opacity-60'}`}
                                                onClick={() => handleStatusUpdate(selectedTask.id, 'completed')}
                                            >
                                                Completed
                                            </Button>
                                        </div>
                                    </div>
                                    <Button variant="outline" className="w-full h-12 rounded-xl font-bold uppercase tracking-widest text-[10px] border-primary/10 hover:bg-primary/5" onClick={() => setIsDetailsOpen(false)}>
                                        Dismiss View
                                    </Button>
                                </DialogFooter>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default TasksPage;
