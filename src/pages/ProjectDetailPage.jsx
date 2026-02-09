import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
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
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
import { projectService, taskService } from "../services";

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
    } catch (error) {
      console.error("Error fetching project details:", error);
      alert("Failed to load project details.");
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
      alert("Please select at least one member to invite.");
      return;
    }
    try {
      await projectService.inviteMember(id, inviteData);
      setIsInviteModalOpen(false);
      setInviteData({ user_ids: [], role: "member" });
      setInviteSearch("");
      fetchProjectDetails();
      alert("Invitations Sent");
    } catch (error) {
      alert(error.response?.data?.error || "Failed to send invitations.");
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
        description: editingProject.description
      });
      setIsEditModalOpen(false);
      fetchProjectDetails();
      alert("Project updated successfully");
    } catch (error) {
      alert("Failed to update project.");
    }
  };

  const handleDeleteProject = async () => {
    if (window.confirm("Are you sure you want to delete this project? This will also delete all tasks associated with it.")) {
      try {
        await projectService.deleteProject(id);
        navigate("/dashboard/projects");
        alert("Project deleted successfully");
      } catch (error) {
        alert("Failed to delete project.");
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
      alert("Task Created");
    } catch (error) {
      alert("Failed to create task: " + (error.response?.data?.deadline?.[0] || "Check inputs"));
    }
  };

  const handleDeleteTask = async (taskId, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await taskService.deleteTask(taskId);
      setTasks(tasks.filter(t => t.id !== taskId));
      alert("Task deleted");
    } catch (error) {
      alert("Failed to delete task");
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
      alert("You have joined the project.");
    } catch (error) {
      alert("Failed to accept invitation.");
    }
  };

  const handleRejectInvite = async () => {
    try {
      await projectService.rejectInvitation(myMembership.id);
      navigate("/dashboard/projects");
      alert("Invitation Rejected");
    } catch (error) {
      alert("Failed to reject invitation.");
    }
  };

  const acceptedMembers = project.members?.filter(m => m.status === 'accepted') || [];
  const pendingMembers = project.members?.filter(m => m.status === 'pending') || [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/dashboard/projects")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
            <Badge variant="outline" className="capitalize">{project.company_name}</Badge>
          </div>
          <p className="text-muted-foreground">{project.description || "No description provided."}</p>
        </div>
        {(project.created_by === (currentUser.id || currentUser._id) || currentUser.role === 'admin') && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleEditClick} className="gap-2">
              <Edit className="h-4 w-4" />
              Edit
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteProject} className="gap-2">
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        )}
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

      <div className={cn("transition-all", isPending && "opacity-50 pointer-events-none grayscale-[0.5] select-none")}>
        <Tabs defaultValue="tasks" className="w-full">
        <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
          <TabsTrigger value="tasks" className="gap-2">
            <ClipboardList className="h-4 w-4" />
            Tasks
          </TabsTrigger>
          <TabsTrigger value="members" className="gap-2">
            <Users className="h-4 w-4" />
            Members
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tasks" className="space-y-4 mt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Project Tasks</h2>
            <Dialog open={isTaskModalOpen} onOpenChange={setIsTaskModalOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Task
                </Button>
              </DialogTrigger>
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
          </div>

          {tasks.length === 0 ? (
            <Card className="flex flex-col items-center justify-center py-12 text-center border-dashed">
              <ClipboardList className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No tasks yet</h3>
              <p className="text-sm text-muted-foreground mb-4">Start by creating the first task for this project.</p>
              <Button variant="outline" onClick={() => setIsTaskModalOpen(true)}>Add Task</Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tasks.map((task) => (
                  <Card 
                    key={task.id} 
                    className="relative overflow-hidden cursor-pointer hover:shadow-md transition-all group"
                    onClick={() => navigate(`/dashboard/projects/${id}/project/${task.id}`)}
                  >
                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${task.status === 'completed' ? 'bg-green-500' : task.status === 'in_progress' ? 'bg-blue-500' : 'bg-amber-500'}`} />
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
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <div className="flex items-center gap-1 bg-muted/50 px-2 py-1 rounded">
                        <UserIcon className="h-3 w-3" />
                        <span>{(task.assigned_members_names || []).join(', ') || 'Unassigned'}</span>
                      </div>
                      <div className="flex items-center gap-1 bg-muted/50 px-2 py-1 rounded">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(task.deadline).toLocaleDateString()}</span>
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

        <TabsContent value="members" className="space-y-6 mt-6">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold">Team Members ({acceptedMembers.length})</h2>
                <Dialog open={isInviteModalOpen} onOpenChange={setIsInviteModalOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="gap-2">
                      <UserPlus className="h-4 w-4" />
                      Invite Member
                    </Button>
                  </DialogTrigger>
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
              </div>

              <div className="grid gap-3">
                {acceptedMembers.map((member) => (
                  <div key={member.user} className="flex items-center justify-between p-4 border rounded-lg bg-card hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 border-2 border-background shadow-sm">
                        <AvatarImage src="" />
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

            <div className="w-full md:w-[300px] space-y-4">
              <h2 className="text-xl font-bold">Pending Invites ({pendingMembers.length})</h2>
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
            </div>
          </div>
        </TabsContent>
      </Tabs>
      </div>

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
