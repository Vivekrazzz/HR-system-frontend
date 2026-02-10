import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { taskService, projectService } from "../services";
import { 
  ArrowLeft, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  MoreVertical, 
  UserPlus, 
  Trash2, 
  Layout, 
  Users as UsersIcon,
  MessageSquare,
  AlertCircle,
  Edit2,
  Save,
  X
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import LoadingSpinner from "../components/LoadingSpinner";

const TaskDetailPage = () => {
  const { id, projectId, taskId } = useParams();
  // If navigating from project, taskId is used. If from tasks list, id is used.
  const actualTaskId = taskId || id;
  const navigate = useNavigate();
  const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
  
  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedSubscribers, setSelectedSubscribers] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    title: "",
    description: "",
    deadline: ""
  });

  useEffect(() => {
    fetchData();
  }, [actualTaskId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const taskData = await taskService.getTask(actualTaskId);
      setTask(taskData);
      
      const projectId = taskData.project;
      if (projectId) {
        // Handle if project is returned as object or string
        const pid = typeof projectId === 'object' && projectId.id ? projectId.id : projectId;
        const projData = await projectService.getProject(pid);
        setProject(projData);
        // Pre-fill existing members in selection
        setSelectedSubscribers(taskData.assigned_members || []);
        setEditData({
          title: taskData.title,
          description: taskData.description,
          deadline: taskData.deadline ? taskData.deadline.split('T')[0] : ""
        });
      }
    } catch (error) {
      console.error("Error fetching task details:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus) => {
    try {
      await taskService.updateTask(actualTaskId, { status: newStatus });
      setTask({ ...task, status: newStatus });
      toast.success("Status updated");
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleSaveChanges = async () => {
    try {
      const payload = {
        ...editData,
        deadline: editData.deadline ? new Date(editData.deadline).toISOString() : null
      };
      await taskService.updateTask(actualTaskId, payload);
      setTask({ ...task, ...editData, deadline: payload.deadline });
      setIsEditing(false);
      setIsAssignModalOpen(false); // Close assign modal if open as part of save
      toast.success("Task updated successfully");
    } catch (error) {
      toast.error("Failed to update task");
    }
  };

  const handleUpdateAssignees = async () => {
    try {
      await taskService.updateTask(actualTaskId, { assigned_members: selectedSubscribers });
      setIsAssignModalOpen(false);
      fetchData();
      toast.success("Assignees updated");
    } catch (error) {
      toast.error("Failed to update assignees");
    }
  };

  const handleDeleteTask = async () => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await taskService.deleteTask(actualTaskId);
      toast.success("Task deleted");
      if (projectId) {
        navigate(`/dashboard/projects/${projectId}`);
      } else {
        navigate(-1);
      }
    } catch (error) {
      toast.error("Failed to delete task");
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!task) return <div className="p-8 text-center">Task not found</div>;

  const currentUserId = currentUser.id || currentUser._id;
  const projectOwnerId = project?.created_by?.id || project?.created_by?._id || project?.created_by;
  
  const isOwner = (projectOwnerId && currentUserId && String(projectOwnerId) === String(currentUserId)) || localStorage.getItem('role') === 'admin';

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button 
          variant="ghost" 
          onClick={() => {
            if (projectId) {
              navigate(`/dashboard/projects/${projectId}`);
            } else {
              navigate(-1);
            }
          }} 
          className="gap-2 rounded-full"
        >
          <ArrowLeft className="h-4 w-4" /> {projectId ? "Back to Project" : "Back"}
        </Button>
        <div className="flex items-center gap-2">
          {isOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-full">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setIsAssignModalOpen(true)}>
                  <UserPlus className="h-4 w-4 mr-2" /> Add Assignees
                </DropdownMenuItem>
                <DropdownMenuItem className="text-destructive" onClick={handleDeleteTask}>
                  <Trash2 className="h-4 w-4 mr-2" /> Delete Task
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-none shadow-xl shadow-primary/5 bg-gradient-to-br from-background to-muted/20">
            <CardHeader className="pb-4">
              <div className="flex justify-between items-start mb-2">
                <Badge variant="outline" className="rounded-full bg-primary/5 border-primary/20 text-primary px-3 py-1">
                  {project?.name || 'Project Task'}
                </Badge>
                {isOwner && (
                  <div className="flex gap-2">
                    {!isEditing && (
                      <>
                        <Button variant="outline" size="sm" onClick={() => setIsAssignModalOpen(true)} className="h-8 gap-2 border-dashed border-primary text-primary hover:bg-primary/5">
                          <UserPlus className="h-3 w-3" /> Manage Team
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} className="h-8 px-2 text-muted-foreground">
                          <Edit2 className="h-3 w-3 mr-1" /> Edit Task
                        </Button>
                      </>
                    )}
                    {isEditing && (
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)} className="h-8 px-2 text-destructive">
                          <X className="h-3 w-3 mr-1" /> Cancel
                        </Button>
                        <Button size="sm" onClick={handleSaveChanges} className="h-8 px-2">
                          <Save className="h-3 w-3 mr-1" /> Save Details
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {isEditing ? (
                <div className="space-y-4 pt-2">
                  <Input 
                    value={editData.title}
                    onChange={(e) => setEditData({...editData, title: e.target.value})}
                    className="text-2xl font-bold h-auto py-2"
                    placeholder="Task Title"
                  />
                  <Textarea 
                    value={editData.description}
                    onChange={(e) => setEditData({...editData, description: e.target.value})}
                    className="min-h-[150px]"
                    placeholder="Task Description"
                  />
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-3xl font-black tracking-tight">{task.title}</CardTitle>
                    <Badge className={`rounded-full px-4 py-1 capitalize ${
                      task.status === 'completed' ? 'bg-green-500' : 
                      task.status === 'in_progress' ? 'bg-blue-500' : 'bg-amber-500'
                    }`}>
                      {task.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <CardContent className="px-0 pt-4">
                    <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {task.description || "No description provided."}
                    </div>
                  </CardContent>
                </>
              )}
            </CardHeader>
          </Card>

          {/* Activity/Comments Placeholder */}
          <Card className="border-dashed">
             <CardHeader>
               <CardTitle className="text-sm flex items-center gap-2">
                 <MessageSquare className="h-4 w-4" /> Comments & Activity
               </CardTitle>
             </CardHeader>
             <CardContent className="h-40 flex items-center justify-center text-muted-foreground text-xs italic">
               Comment system coming soon...
             </CardContent>
          </Card>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                 <div className="flex items-center gap-2 text-muted-foreground">
                   <Clock className="h-4 w-4" /> Created
                 </div>
                 <span className="font-medium">{new Date(task.created_at).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center justify-between text-sm text-destructive">
                 <div className="flex items-center gap-2">
                   <Calendar className="h-4 w-4" /> Deadline
                 </div>
                 {isEditing ? (
                   <Input 
                     type="date" 
                     value={editData.deadline}
                     onChange={(e) => setEditData({...editData, deadline: e.target.value})}
                     className="w-32 h-8"
                   />
                 ) : (
                   <span className="font-bold">{new Date(task.deadline).toLocaleDateString()}</span>
                 )}
              </div>
              
              <div className="pt-4 border-t space-y-3">
                 <Label className="text-xs font-bold text-muted-foreground uppercase">Update Status</Label>
                 <div className="grid grid-cols-1 gap-2">
                   <Button 
                     size="sm" 
                     variant={task.status === 'in_progress' ? 'default' : 'outline'}
                     onClick={() => handleStatusUpdate('in_progress')}
                     className="rounded-xl justify-start gap-2"
                   >
                     <Clock className="h-4 w-4" /> In Progress
                   </Button>
                   <Button 
                     size="sm" 
                     variant={task.status === 'completed' ? 'default' : 'outline'}
                     onClick={() => handleStatusUpdate('completed')}
                     className="rounded-xl justify-start gap-2"
                   >
                     <CheckCircle2 className="h-4 w-4" /> Mark Completed
                   </Button>
                 </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Assignees</CardTitle>
              {isOwner && (
                <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full" onClick={() => setIsAssignModalOpen(true)}>
                  <UserPlus className="h-3 w-3" />
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {task.assigned_members_details?.length > 0 ? (
                task.assigned_members_details.map(member => (
                  <div key={member.id} className="flex items-center gap-3 p-2 hover:bg-muted/50 rounded-xl transition-colors">
                    <Avatar className="h-8 w-8">
                       <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                         {member.first_name[0]}{member.last_name[0]}
                       </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col">
                       <span className="text-xs font-bold">{member.first_name} {member.last_name}</span>
                       <span className="text-[10px] text-muted-foreground">{member.role}</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-muted-foreground italic">No members assigned</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Assign Members Modal */}
      <Dialog open={isAssignModalOpen} onOpenChange={setIsAssignModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Manage Assignees</DialogTitle>
            <DialogDescription>
              Add or remove members for this task.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="border rounded-xl p-3 max-h-[300px] overflow-y-auto space-y-2 bg-muted/20">
               {(project?.members || []).map((member) => (
                 <div key={member.user} className="flex items-center space-x-3 p-2 hover:bg-background rounded-lg transition-colors">
                   <Checkbox 
                     id={`assign-${member.user}`}
                     checked={selectedSubscribers.includes(member.user)}
                     onCheckedChange={(checked) => {
                       setSelectedSubscribers(prev => 
                         checked ? [...prev, member.user] : prev.filter(id => id !== member.user)
                       );
                     }}
                   />
                   <Label htmlFor={`assign-${member.user}`} className="text-sm font-medium flex-1 cursor-pointer">
                     {member.user_details?.first_name || 'Unknown'} {member.user_details?.last_name || 'User'}
                     <span className="block text-[10px] text-muted-foreground font-normal">{member.role}</span>
                   </Label>
                 </div>
               ))}
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleUpdateAssignees} className="w-full rounded-xl">Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TaskDetailPage;
