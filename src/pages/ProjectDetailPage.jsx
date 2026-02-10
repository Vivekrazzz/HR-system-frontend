import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  addMonths, 
  subMonths, 
  isWithinInterval, 
  parseISO 
} from "date-fns";
import { 
  Users, 
  ClipboardList, 
  Plus, 
  UserPlus, 
  CheckCircle2, 
  Circle, 
  Clock, 
  ArrowLeft,
  Loader2,
  Calendar,
  User as UserIcon,
  Search,
  CheckCircle,
  AlertCircle,
  Edit,
  Trash2,
  Check,
  X,
  Share2,
  MoreVertical,
  MessageSquare,
  Bell,
  FileText,
  Layout,
  Paperclip,
  Download,
  Filter,
  ChevronLeft,
  ChevronRight,
  Plane,
  Stethoscope,
  Briefcase
} from "lucide-react";
import { cn, getAvatarUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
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
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { projectService, taskService, leaveService } from "../services";
import { toast } from "sonner";
import ChatComponent from "../components/ChatComponent";

const ProjectDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  
  const [inviteData, setInviteData] = useState({ user_ids: [], role: "member" });
  const [inviteSearch, setInviteSearch] = useState("");
  const [taskData, setTaskData] = useState({
    title: "",
    description: "",
    assigned_members: [],
    deadline: ""
  });

  const [whosOut, setWhosOut] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const currentUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  }, []);

  // Filter out employees who are already members
  const availableEmployees = useMemo(() => {
    if (!project || !employees) return [];
    return employees.filter(emp => !project.members?.find(m => m.user === emp.id));
  }, [project, employees]);

  // Filter based on search term
  const filteredInvitables = useMemo(() => {
    const search = inviteSearch.toLowerCase();
    return availableEmployees.filter(emp => 
      emp.first_name.toLowerCase().includes(search) || 
      emp.last_name.toLowerCase().includes(search) ||
      emp.email.toLowerCase().includes(search)
    );
  }, [availableEmployees, inviteSearch]);

  const allSelected = useMemo(() => {
    if (filteredInvitables.length === 0) return false;
    return filteredInvitables.every(emp => inviteData.user_ids.includes(emp.id));
  }, [filteredInvitables, inviteData.user_ids]);

  useEffect(() => {
    fetchProjectDetails();
    fetchAllEmployees();
  }, [id]);

  const fetchProjectDetails = async () => {
    try {
      const proj = await projectService.getProject(id);
      setProject(proj);
      const projTasks = await projectService.getProjectTasks(id);
      setTasks(projTasks);
      
      // Also fetch leaves for the calendar
      const leaves = await leaveService.getWhosOut();
      // Filter leaves to only show for project members
      const memberIds = new Set(proj.members?.map(m => m.user) || []);
      const memberLeaves = leaves.filter(l => memberIds.has(l.employee));
      setWhosOut(memberLeaves);
    } catch (error) {
      console.error("Error fetching project details:", error);
      toast.error("Failed to load project details.");
    } finally {
      setLoading(false);
    }
  };

  const fetchAllEmployees = async () => {
    try {
      const emps = await taskService.getAllEmployees();
      setEmployees(emps);
    } catch (error) {
      console.error("Error fetching employees:", error);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (inviteData.user_ids.length === 0) {
      toast.error("Please select at least one member to invite.");
      return;
    }
    try {
      await projectService.inviteMember(id, inviteData);
      setIsInviteModalOpen(false);
      setInviteData({ user_ids: [], role: "member" });
      setInviteSearch("");
      fetchProjectDetails();
      toast.success("Invitations Sent");
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to send invitations.");
    }
  };

  const toggleUserSelection = useCallback((userId) => {
    setInviteData(prev => {
      const isSelected = prev.user_ids.includes(userId);
      if (isSelected) {
        return { ...prev, user_ids: prev.user_ids.filter(id => id !== userId) };
      } else {
        return { ...prev, user_ids: [...prev.user_ids, userId] };
      }
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    const allFilteredIds = filteredInvitables.map(emp => emp.id);
    
    if (allSelected) {
      setInviteData(prev => ({
        ...prev,
        user_ids: prev.user_ids.filter(id => !allFilteredIds.includes(id))
      }));
    } else {
      setInviteData(prev => ({
        ...prev,
        user_ids: Array.from(new Set([...prev.user_ids, ...allFilteredIds]))
      }));
    }
  }, [filteredInvitables, allSelected]);

  const handleEditClick = () => {
    setEditingProject({ ...project });
    setIsEditModalOpen(true);
  };

  const handleUpdateProject = async (e) => {
    e.preventDefault();
    try {
      await projectService.updateProject(id, {
        name: editingProject.name,
        company_name: editingProject.company_name,
        description: editingProject.description,
        status: editingProject.status
      });
      setIsEditModalOpen(false);
      fetchProjectDetails();
      toast.success("Project updated successfully");
    } catch (error) {
      toast.error("Failed to update project.");
    }
  };

  const handleDeleteProject = async () => {
    if (window.confirm("Are you sure you want to delete this project? This will also delete all tasks associated with it.")) {
      try {
        await projectService.deleteProject(id);
        navigate("/dashboard/projects");
        toast.success("Project deleted successfully");
      } catch (error) {
        toast.error("Failed to delete project.");
      }
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...taskData,
        deadline: taskData.deadline ? new Date(taskData.deadline).toISOString() : null
      };
      await projectService.createProjectTask(id, payload);
      setIsTaskModalOpen(false);
      setTaskData({ title: "", description: "", assigned_members: [], deadline: "" });
      fetchProjectDetails();
      toast.success("Task Created");
    } catch (error) {
      toast.error("Failed to create task: " + (error.response?.data?.deadline?.[0] || "Check inputs"));
    }
  };

  const handleDeleteTask = async (taskId, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await taskService.deleteTask(taskId);
      setTasks(tasks.filter(t => t.id !== taskId));
      toast.success("Task deleted");
    } catch (error) {
      toast.error("Failed to delete task");
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <h2 className="text-2xl font-bold">Project not found</h2>
        <Button onClick={() => navigate("/dashboard/projects")}>Back to Projects</Button>
      </div>
    );
  }

  const myMembership = project.members?.find(m => m.user === (currentUser.id || currentUser._id));
  const isPending = myMembership?.status === 'pending';

  const handleAcceptInvite = async () => {
    try {
      await projectService.acceptInvitation(myMembership.id);
      fetchProjectDetails();
      toast.success("You have joined the project.");
    } catch (error) {
      toast.error("Failed to accept invitation.");
    }
  };

  const handleRejectInvite = async () => {
    try {
      await projectService.rejectInvitation(myMembership.id);
      navigate("/dashboard/projects");
      toast.success("Invitation Rejected");
    } catch (error) {
      toast.error("Failed to reject invitation.");
    }
  };

  const acceptedMembers = project.members?.filter(m => m.status === 'accepted') || [];
  const pendingMembers = project.members?.filter(m => m.status === 'pending') || [];

  return (
    <div className="flex flex-col gap-8 w-full">
      {/* Header and Breadcrumbs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
           <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <span className="hover:text-foreground cursor-pointer hover:underline" onClick={() => navigate('/dashboard/projects')}>Projects</span>
              <span>/</span>
              <span className="text-foreground font-medium">{project.company_name}</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
        </div>
        
        <div className="flex items-center gap-2">
           <Button variant="outline" size="sm" className="gap-2 hidden sm:flex">
             <Filter className="h-4 w-4" /> Filter
           </Button>
           {(project.created_by === (currentUser.id || currentUser._id) || currentUser.role === 'admin') && (
            <div className="flex gap-2">

                <Button size="sm" onClick={() => setIsTaskModalOpen(true)} className="gap-2">
                    <Plus className="h-4 w-4" /> Create New
                </Button>
            </div>
           )}
        </div>
      </div>

       {isPending && (
        <Card className="border-primary bg-primary/5 shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              Project Invitation
            </CardTitle>
            <CardDescription>
              You have been invited to join this project as a <span className="font-bold capitalize">{myMembership.role}</span>.
            </CardDescription>
          </CardHeader>
          <CardFooter className="pt-3 border-t bg-primary/10 gap-3">
            <Button onClick={handleAcceptInvite} className="gap-2">
              <Check className="h-4 w-4" />
              Accept Invitation
            </Button>
            <Button variant="outline" onClick={handleRejectInvite} className="gap-2 text-destructive border-destructive/20 hover:bg-destructive/10">
              <X className="h-4 w-4" />
              Decline
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Main Tabs */}
      <div className={cn("transition-all", isPending && "opacity-50 pointer-events-none grayscale-[0.5] select-none")}>
        <Tabs defaultValue="overview" className="w-full">
            <div className="w-full overflow-x-auto pb-2">
                <TabsList className="w-auto inline-flex h-10 items-center justify-start rounded-md bg-muted p-1 text-muted-foreground">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="tasks">Tasks <Badge variant="secondary" className="ml-2 text-[10px] h-4 rounded-sm px-1 min-w-[1.5em]">{tasks.length}</Badge></TabsTrigger>

                    <TabsTrigger value="members">Team Members</TabsTrigger>
                    <TabsTrigger value="calendar">Leave Calendar</TabsTrigger>
                    <TabsTrigger value="notifications">Notifications</TabsTrigger>
                    <TabsTrigger value="files">Files</TabsTrigger>
                    <TabsTrigger value="integrations">Integrations</TabsTrigger>
                </TabsList>
            </div>

            {/* Overview Tab Content */}
            <TabsContent value="overview" className="mt-6 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column (Project Info) */}
                    <div className="lg:col-span-2 space-y-6">
                         <div className="flex items-start justify-between">
                            <div>
                                <h1 className="text-3xl font-bold tracking-tight mb-2">{project.name}</h1>
                                <p className="text-sm text-muted-foreground font-medium">Project ID: #{project._id || project.id}</p>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" className="gap-2">
                                    <Share2 className="h-4 w-4" /> Share
                                </Button>
                                {(project.created_by === (currentUser.id || currentUser._id) || currentUser.role === 'admin') && (
                                  <Button variant="ghost" size="sm" onClick={handleEditClick}>
                                      <MoreVertical className="h-4 w-4" />
                                  </Button>
                                )}
                            </div>
                         </div>
                         
                         {/* Metadata Grid */}
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-8 text-sm">
                            <div className="space-y-1">
                                <span className="text-muted-foreground flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> Status</span>
                                <Badge variant={project.status === 'completed' ? 'success' : 'default'} className="mt-1 capitalize px-3 py-1">
                                    {project.status || 'Ongoing'}
                                </Badge>
                            </div>
                             <div className="space-y-1">
                                <span className="text-muted-foreground flex items-center gap-2"><Calendar className="h-4 w-4" /> Created Date</span>
                                <span className="block font-medium mt-1">{new Date(project.created_at).toLocaleDateString()}</span>
                            </div>
                             <div className="space-y-1 sm:col-span-2">
                                <span className="text-muted-foreground flex items-center gap-2 mb-2"><Users className="h-4 w-4" /> Assignee</span>
                                <div className="flex items-center gap-3">
                                    <div className="flex -space-x-2">
                                        {acceptedMembers.slice(0, 5).map(m => (
                                            <Avatar key={m.user} className="border-2 border-background w-8 h-8">
                                                <AvatarImage src={getAvatarUrl(m.user_details?.avatar)} />
                                                <AvatarFallback>{m.user_details?.first_name?.[0]}</AvatarFallback>
                                            </Avatar>
                                        ))}
                                        {acceptedMembers.length > 5 && (
                                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center border-2 border-background text-[10px] font-bold">
                                                +{acceptedMembers.length - 5}
                                            </div>
                                        )}
                                    </div>
                                    <Button variant="outline" size="sm" className="h-8 rounded-full text-xs" onClick={() => setIsInviteModalOpen(true)}>
                                        <Plus className="h-3 w-3 mr-1" /> Invite
                                    </Button>
                                </div>
                            </div>
                         </div>

                         <Separator />

                         <div className="space-y-3">
                            <h3 className="font-semibold flex items-center gap-2"><FileText className="h-4 w-4" /> Description</h3>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                {project.description || "No detailed description provided for this project."}
                            </p>
                         </div>
                         
                         <div className="space-y-3">
                             <h3 className="font-semibold flex items-center gap-2"><Paperclip className="h-4 w-4" /> Attachments (2)</h3>
                             <div className="grid gap-3">
                                 <div className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-muted/20 transition-colors">
                                     <div className="flex items-center gap-3">
                                         <div className="p-2 bg-red-100 text-red-600 rounded-lg">
                                             <FileText className="h-5 w-5" />
                                         </div>
                                         <div>
                                             <div className="font-medium text-sm">Project_Requirements.pdf</div>
                                             <div className="text-xs text-muted-foreground">2.4 MB • 16 Aug 2024</div>
                                         </div>
                                     </div>
                                     <div className="flex items-center gap-2">
                                         <Button variant="ghost" size="sm" className="text-xs">View</Button>
                                         <Button variant="ghost" size="icon" className="h-8 w-8"><Download className="h-4 w-4" /></Button>
                                     </div>
                                 </div>
                                  <div className="flex items-center justify-between p-3 border rounded-lg bg-card hover:bg-muted/20 transition-colors">
                                     <div className="flex items-center gap-3">
                                         <div className="p-2 bg-green-100 text-green-600 rounded-lg">
                                             <Layout className="h-5 w-5" />
                                         </div>
                                         <div>
                                             <div className="font-medium text-sm">Design_Assets.zip</div>
                                             <div className="text-xs text-muted-foreground">45 MB • 15 Aug 2024</div>
                                         </div>
                                     </div>
                                     <div className="flex items-center gap-2">
                                         <Button variant="ghost" size="sm" className="text-xs">View</Button>
                                         <Button variant="ghost" size="icon" className="h-8 w-8"><Download className="h-4 w-4" /></Button>
                                     </div>
                                 </div>
                             </div>
                         </div>
                    </div>

                    {/* Right Column (Sidebar) */}
                    <div className="space-y-6">
                        {/* Live Team Chat Widget */}
                        <div className="h-[550px]">
                            <ChatComponent 
                                projectId={id} 
                                title="Team Chat" 
                                className="h-full shadow-md border-zinc-200/60"
                            />
                        </div>

                        {/* Recent Activity */}
                        <Card>
                            <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
                                <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
                                <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex gap-3">
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={getAvatarUrl(project.created_by_details?.avatar)} />
                                        <AvatarFallback>C</AvatarFallback>
                                    </Avatar>
                                    <div className="text-sm">
                                        <p className="leading-snug"><span className="font-semibold">{project.created_by_details?.first_name || 'Admin'}</span> created this project</p>
                                        <p className="text-xs text-muted-foreground mt-1">{new Date(project.created_at).toLocaleDateString()}</p>
                                    </div>
                                </div>
                                {tasks.slice(0, 3).map(task => (
                                     <div key={task.id} className="flex gap-3">
                                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs ring-4 ring-white">
                                            T
                                        </div>
                                        <div className="text-sm">
                                            <p className="leading-snug">New task <span className="font-semibold text-primary">{task.title}</span> added</p>
                                            <p className="text-xs text-muted-foreground mt-1">Recently</p>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </TabsContent>

            {/* Tasks Tab Content */}
            <TabsContent value="tasks" className="mt-6 space-y-6">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <h2 className="text-xl font-bold">Project Tasks</h2>
                     <Button className="gap-2" onClick={() => setIsTaskModalOpen(true)}>
                        <Plus className="h-4 w-4" /> Create Task
                    </Button>
                </div>
                
                 {tasks.length === 0 ? (
                    <Card className="flex flex-col items-center justify-center py-12 text-center border-dashed">
                      <ClipboardList className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium">No tasks yet</h3>
                      <p className="text-sm text-muted-foreground mb-4">Start by creating the first task for this project.</p>
                      <Button variant="outline" onClick={() => setIsTaskModalOpen(true)}>Add Task</Button>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {tasks.map((task) => (
                          <Card 
                            key={task.id} 
                            className="relative overflow-hidden cursor-pointer hover:shadow-md transition-all group border-l-4"
                            style={{ borderLeftColor: task.status === 'completed' ? '#22c55e' : task.status === 'in_progress' ? '#3b82f6' : '#f59e0b' }}
                            onClick={() => navigate(`/dashboard/projects/${id}/project/${task.id}`)}
                          >
                          <CardHeader className="pb-2">
                            <div className="flex justify-between items-start">
                              <CardTitle className="text-lg group-hover:text-primary transition-colors">{task.title}</CardTitle>
                              <Badge variant={task.status === 'completed' ? 'default' : 'secondary'} className="capitalize">
                                {task.status.replace('_', ' ')}
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-4">
                            <p className="text-sm text-muted-foreground line-clamp-2">{task.description}</p>
                            <Separator />
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <div className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    <span>{new Date(task.deadline).toLocaleDateString()}</span>
                                </div>
                                <div className="flex -space-x-2">
                                    {(task.assigned_members_names || []).map((name, i) => (
                                         <div key={i} className="w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[8px] border border-background">
                                            {name[0]}
                                         </div>
                                    ))}
                                </div>
                            </div>
                            {(project.created_by === (currentUser.id || currentUser._id) || currentUser.role === 'admin') && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                                onClick={(e) => handleDeleteTask(task.id, e)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
            </TabsContent>

            {/* Members Tab Content */}
            <TabsContent value="members" className="mt-6 space-y-6">
                <div className="flex flex-col md:flex-row gap-6">
                    <div className="flex-1 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold">Team Members ({acceptedMembers.length})</h2>
                        <Button variant="outline" className="gap-2" onClick={() => setIsInviteModalOpen(true)}>
                            <UserPlus className="h-4 w-4" /> Invite Member
                        </Button>
                      </div>

                      <div className="grid gap-3">
                        {acceptedMembers.map((member) => (
                          <div key={member.user} className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-muted/30 transition-colors">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
                                <AvatarImage src={getAvatarUrl(member.user_details?.avatar)} alt={member.user_details?.first_name} />
                                <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                                  {member.user_details?.first_name?.[0]}{member.user_details?.last_name?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-medium">{member.user_details?.first_name} {member.user_details?.last_name}</div>
                                <div className="text-xs text-muted-foreground">{member.user_details?.email}</div>
                              </div>
                            </div>
                            <Badge variant="secondary" className="capitalize">{member.role}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="w-full md:w-[350px] space-y-4">
                         <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Pending Invites ({pendingMembers.length})</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {pendingMembers.length === 0 ? (
                                    <p className="text-sm text-muted-foreground italic">No pending invitations.</p>
                                ) : (
                                    <div className="space-y-3">
                                    {pendingMembers.map((member) => (
                                        <div key={member.user} className="flex items-center justify-between p-3 border rounded-lg bg-background">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-medium">{member.user_details?.first_name} {member.user_details?.last_name}</span>
                                            <span className="text-[10px] text-muted-foreground">Sent {new Date(member.joined_at).toLocaleDateString()}</span>
                                        </div>
                                        <Badge variant="outline" className="text-[10px] animate-pulse">Pending</Badge>
                                        </div>
                                    ))}
                                    </div>
                                )}
                            </CardContent>
                         </Card>
                    </div>
                </div>
            </TabsContent>
            
            <TabsContent value="calendar" className="mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    {/* Calendar Main View */}
                    <Card className="lg:col-span-3 border-none shadow-xl bg-white/50 backdrop-blur-sm overflow-hidden">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Project Team Availability</CardTitle>
                                <CardDescription>Shows approved leaves for current project members.</CardDescription>
                            </div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-semibold mr-4">{format(currentMonth, "MMMM yyyy")}</h3>
                                <div className="flex gap-1">
                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={prevMonth}><ChevronLeft className="h-4 w-4" /></Button>
                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={nextMonth}><ChevronRight className="h-4 w-4" /></Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="border border-border rounded-xl bg-background overflow-hidden shadow-sm">
                                <div className="grid grid-cols-7 border-b bg-muted/20">
                                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
                                        <div key={day} className="py-2 text-center text-xs font-semibold text-muted-foreground uppercase">{day}</div>
                                    ))}
                                </div>
                                <div className="grid grid-cols-7 divide-x divide-y border-t h-[500px]">
                                    {(() => {
                                        const monthStart = startOfMonth(currentMonth);
                                        const monthEnd = endOfMonth(monthStart);
                                        const startDate = startOfWeek(monthStart);
                                        const endDate = endOfWeek(monthEnd);
                                        const days = eachDayOfInterval({ start: startDate, end: endDate });

                                        return days.map((day, i) => {
                                            const dayLeaves = whosOut.filter(leave => {
                                                const start = parseISO(leave.start_date);
                                                const end = parseISO(leave.end_date);
                                                return isWithinInterval(day, { start, end });
                                            });

                                            return (
                                                <div 
                                                    key={i} 
                                                    className={cn(
                                                        "p-1 flex flex-col gap-1 overflow-hidden transition-colors",
                                                        !isSameMonth(day, monthStart) ? "bg-muted/30 text-muted-foreground/50" : "bg-card",
                                                        isSameDay(day, new Date()) ? "bg-indigo-50/50" : ""
                                                    )}
                                                >
                                                    <span className={cn(
                                                        "text-[10px] font-medium inline-flex items-center justify-center h-5 w-5 rounded-full",
                                                        isSameDay(day, new Date()) ? "bg-indigo-600 text-white shadow-sm" : ""
                                                    )}>
                                                        {format(day, "d")}
                                                    </span>
                                                    <div className="flex flex-col gap-0.5">
                                                        {dayLeaves.map((leave, idx) => (
                                                            <div 
                                                                key={idx} 
                                                                className="text-[9px] px-1 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 truncate shadow-sm font-medium"
                                                                title={`${leave.employee_details?.first_name} - ${leave.leave_type}`}
                                                            >
                                                                {leave.employee_details?.first_name}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        });
                                    })()}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Today's Out Sidebar */}
                    <Card className="border-none shadow-xl bg-white/50 backdrop-blur-sm self-start">
                        <CardHeader>
                            <CardTitle className="text-base flex items-center gap-2">
                                <Users className="h-4 w-4 text-indigo-500" />
                                Out Today
                            </CardTitle>
                            <CardDescription className="text-xs">Project members on leave right now.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {(() => {
                                    const todayStr = format(new Date(), "yyyy-MM-dd");
                                    const outToday = whosOut.filter(l => l.start_date <= todayStr && l.end_date >= todayStr);
                                    
                                    if (outToday.length === 0) {
                                        return (
                                            <div className="text-center py-10 flex flex-col items-center gap-2">
                                                <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
                                                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                                                </div>
                                                <p className="text-sm text-muted-foreground font-medium">Full team is in!</p>
                                            </div>
                                        );
                                    }

                                    return outToday.map((leave) => (
                                        <div key={leave.id} className="flex items-center gap-3 p-3 rounded-xl bg-background border border-border shadow-sm">
                                            <Avatar className="h-9 w-9 border-2 border-background">
                                                <AvatarImage src={getAvatarUrl(leave.employee_details?.avatar)} />
                                                <AvatarFallback className="text-xs">
                                                    {leave.employee_details?.first_name?.[0]}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-xs font-bold truncate">
                                                    {leave.employee_details?.first_name} {leave.employee_details?.last_name}
                                                </div>
                                                <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                                                    <Plane className="h-2.5 w-2.5" />
                                                    <span className="capitalize">{leave.leave_type}</span>
                                                </div>
                                            </div>
                                        </div>
                                    ));
                                })()}
                            </div>

                            <Separator className="my-6" />

                            <div className="space-y-3">
                                <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1">Legend</h4>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-[11px]">
                                        <div className="h-2 w-2 rounded-full bg-indigo-600"></div>
                                        <span>Current Day</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[11px]">
                                        <div className="h-2 w-2 rounded-full bg-indigo-100 border border-indigo-200"></div>
                                        <span>Scheduled Leave</span>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </TabsContent>
            

            <TabsContent value="files" className="mt-6">
                <div className="flex flex-col items-center justify-center h-[300px] border border-dashed rounded-xl bg-muted/20">
                     <Paperclip className="h-10 w-10 text-muted-foreground/50 mb-3" />
                    <p className="font-medium text-muted-foreground">File management coming soon.</p>
                </div>
            </TabsContent>
            <TabsContent value="integrations" className="mt-6">
                <div className="flex flex-col items-center justify-center h-[300px] border border-dashed rounded-xl bg-muted/20">
                     <Layout className="h-10 w-10 text-muted-foreground/50 mb-3" />
                    <p className="font-medium text-muted-foreground">Integrations coming soon.</p>
                </div>
            </TabsContent>
             <TabsContent value="notifications" className="mt-6">
                <div className="flex flex-col items-center justify-center h-[300px] border border-dashed rounded-xl bg-muted/20">
                     <Bell className="h-10 w-10 text-muted-foreground/50 mb-3" />
                    <p className="font-medium text-muted-foreground">Notification settings coming soon.</p>
                </div>
            </TabsContent>
        </Tabs>
      </div>

      {/* Helper Dialogs (Create Task, Invite, etc. - kept reused) */}
      <Dialog open={isTaskModalOpen} onOpenChange={setIsTaskModalOpen}>
       <DialogContent className="sm:max-w-[425px]">
         <DialogHeader>
           <DialogTitle>Create Project Task</DialogTitle>
           <DialogDescription>
             Add a new task to this project and assign it to a team member.
           </DialogDescription>
         </DialogHeader>
         <form onSubmit={handleCreateTask}>
           <div className="grid gap-4 py-4">
             <div className="grid gap-2">
               <Label htmlFor="task-title">Title</Label>
               <Input 
                 id="task-title" 
                 value={taskData.title}
                 onChange={(e) => setTaskData({...taskData, title: e.target.value})}
                 required 
               />
             </div>
             <div className="grid gap-2">
               <Label htmlFor="task-desc">Description</Label>
               <Textarea 
                 id="task-desc" 
                 value={taskData.description}
                 onChange={(e) => setTaskData({...taskData, description: e.target.value})}
                 required
               />
             </div>
             <div className="grid gap-2">
               <Label>Assign To (Select multiple)</Label>
               <div className="border rounded-md p-3 max-h-[200px] overflow-y-auto space-y-2 bg-muted/20">
                 <div className="flex items-center space-x-2 pb-2 border-b">
                    <Checkbox 
                      id="member-self"
                      checked={taskData.assigned_members.includes(currentUser.id || currentUser._id)}
                      onCheckedChange={(checked) => {
                        const uid = currentUser.id || currentUser._id;
                        setTaskData(prev => ({
                          ...prev,
                          assigned_members: checked 
                            ? [...prev.assigned_members, uid]
                            : prev.assigned_members.filter(id => id !== uid)
                        }));
                      }}
                    />
                    <Label htmlFor="member-self" className="text-sm font-medium">Myself</Label>
                 </div>
                 {(project.members || []).filter(m => m.user !== (currentUser.id || currentUser._id)).map((member) => (
                   <div key={member.user} className="flex items-center space-x-2 py-1">
                     <Checkbox 
                       id={`member-${member.user}`}
                       checked={taskData.assigned_members.includes(member.user)}
                       onCheckedChange={(checked) => {
                         setTaskData(prev => ({
                           ...prev,
                           assigned_members: checked 
                             ? [...prev.assigned_members, member.user]
                             : prev.assigned_members.filter(id => id !== member.user)
                         }));
                       }}
                     />
                     <Label htmlFor={`member-${member.user}`} className="text-sm font-medium flex-1">
                       {member.user_details?.first_name} {member.user_details?.last_name}
                       {member.status === 'pending' && <span className="text-[10px] ml-2 text-muted-foreground">(Pending)</span>}
                     </Label>
                   </div>
                 ))}
               </div>
               <p className="text-[10px] text-muted-foreground">{taskData.assigned_members.length} member(s) selected</p>
             </div>
             <div className="grid gap-2">
               <Label htmlFor="deadline">Deadline</Label>
               <Input 
                 id="deadline" 
                 type="date" 
                 value={taskData.deadline}
                 onChange={(e) => setTaskData({...taskData, deadline: e.target.value})}
                 required
               />
             </div>
           </div>
           <DialogFooter>
             <Button type="submit">Create Task</Button>
           </DialogFooter>
         </form>
       </DialogContent>
     </Dialog>

      <Dialog open={isInviteModalOpen} onOpenChange={setIsInviteModalOpen}>
       <DialogContent className="sm:max-w-[500px]">
         <DialogHeader>
           <DialogTitle>Invite members to project</DialogTitle>
           <DialogDescription>
             Select one or more employees to invite.
           </DialogDescription>
         </DialogHeader>
         <form onSubmit={handleInvite}>
           <div className="grid gap-6 py-4">
             <div className="space-y-4">
               <div className="flex items-center gap-2">
                 <div className="relative flex-1">
                   <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                   <Input
                     placeholder="Search employees..."
                     className="pl-8"
                     value={inviteSearch}
                     onChange={(e) => setInviteSearch(e.target.value)}
                   />
                 </div>
                 <Button 
                   type="button" 
                   variant="outline" 
                   size="sm"
                   onClick={handleSelectAll}
                 >
                   {allSelected ? "Deselect All" : "Select All"}
                 </Button>
               </div>

               <div className="border rounded-md max-h-[300px] overflow-y-auto divide-y bg-background shadow-inner">
                 {filteredInvitables.length === 0 ? (
                   <div className="p-8 text-center text-muted-foreground text-sm">
                     {inviteSearch ? "No matching members found." : "No members found to invite."}
                   </div>
                 ) : (
                   filteredInvitables.map((emp) => (
                     <div 
                       key={emp.id} 
                       className="flex items-center space-x-3 p-3 hover:bg-muted/50 transition-colors group"
                     >
                       <Checkbox 
                         id={`emp-${emp.id}`} 
                         checked={inviteData.user_ids.includes(emp.id)}
                         onCheckedChange={() => toggleUserSelection(emp.id)}
                         className="data-[state=checked]:bg-primary"
                       />
                       <div className="flex-1 min-w-0">
                         <Label 
                           htmlFor={`emp-${emp.id}`}
                           className="text-sm font-medium leading-none cursor-pointer group-hover:text-primary transition-colors flex items-center gap-2"
                         >
                           {emp.first_name} {emp.last_name}
                           <Badge variant="outline" className="text-[10px] font-normal">{emp.department || 'Staff'}</Badge>
                         </Label>
                         <p className="text-xs text-muted-foreground mt-1 truncate">{emp.email}</p>
                       </div>
                     </div>
                   ))
                 )}
               </div>
               
               <div className="flex justify-between items-center text-xs text-muted-foreground bg-muted/30 p-2 rounded border border-dashed">
                  <span>{inviteData.user_ids.length} members selected</span>
                  {inviteData.user_ids.length > 0 && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-auto p-0 text-xs text-destructive hover:bg-transparent"
                      onClick={() => setInviteData(prev => ({...prev, user_ids: []}))}
                    >
                      Clear Selection
                    </Button>
                  )}
               </div>
             </div>

             <div className="grid gap-2 bg-background p-3 rounded border">
               <Label className="text-xs uppercase tracking-wider text-muted-foreground">Assigned Role</Label>
               <Select 
                 value={inviteData.role} 
                 onValueChange={(val) => setInviteData({...inviteData, role: val})}
               >
                 <SelectTrigger className="border-none shadow-none focus:ring-0">
                   <SelectValue placeholder="Select role" />
                 </SelectTrigger>
                 <SelectContent>
                   <SelectItem value="member">Member</SelectItem>
                   <SelectItem value="lead">Lead</SelectItem>
                   <SelectItem value="viewer">Viewer</SelectItem>
                 </SelectContent>
               </Select>
             </div>
           </div>
           <DialogFooter className="bg-muted/10 -mx-6 -mb-6 p-4 border-t">
             <Button type="submit" disabled={inviteData.user_ids.length === 0} className="w-full">
               {inviteData.user_ids.length > 0 
                 ? `Send ${inviteData.user_ids.length} Invitation${inviteData.user_ids.length > 1 ? 's' : ''}` 
                 : "Select Members to Invite"}
             </Button>
           </DialogFooter>
         </form>
       </DialogContent>
     </Dialog>

      {/* Edit Project Dialog */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>
              Update the project details below.
            </DialogDescription>
          </DialogHeader>
          {editingProject && (
            <form onSubmit={handleUpdateProject}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-name">Project Name</Label>
                  <Input 
                    id="edit-name" 
                    value={editingProject.name}
                    onChange={(e) => setEditingProject({...editingProject, name: e.target.value})}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-company">Company Name</Label>
                  <Input 
                    id="edit-company" 
                    value={editingProject.company_name}
                    onChange={(e) => setEditingProject({...editingProject, company_name: e.target.value})}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-description">Description</Label>
                  <Textarea 
                    id="edit-description" 
                    value={editingProject.description || ""}
                    onChange={(e) => setEditingProject({...editingProject, description: e.target.value})}
                  />
                </div>
                 <div className="grid gap-2">
                  <Label htmlFor="edit-status">Status</Label>
                  <Select 
                    onValueChange={(value) => setEditingProject({...editingProject, status: value})} 
                    defaultValue={editingProject.status || "ongoing"}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ongoing">Ongoing</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
                <Button type="submit">Update Project</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProjectDetailPage;
