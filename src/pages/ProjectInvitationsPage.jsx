import { useState, useEffect } from "react";
import { projectService } from "../services";
import { toast } from "sonner";
import { 
  Bell, 
  Check, 
  X, 
  Briefcase, 
  Calendar,
  User as UserIcon,
  Loader2,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const ProjectInvitationsPage = () => {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvitations();
  }, []);

  const fetchInvitations = async () => {
    try {
      const data = await projectService.getInvitations();
      setInvitations(data);
    } catch (error) {
      console.error("Error fetching invitations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (id) => {
    try {
      await projectService.acceptInvitation(id);
      setInvitations(invitations.filter(invite => invite.id !== id));
      window.dispatchEvent(new Event('storage'));
      toast.success("Invitation accepted!");
      // Optionally redirect to project or refresh
    } catch (error) {
      toast.error("Failed to accept invitation.");
    }
  };

  const handleReject = async (id) => {
    if (!window.confirm("Are you sure you want to reject this invitation?")) return;
    try {
      await projectService.rejectInvitation(id);
      setInvitations(invitations.filter(invite => invite.id !== id));
      window.dispatchEvent(new Event('storage'));
      toast.success("Invitation rejected.");
    } catch (error) {
      toast.error("Failed to reject invitation.");
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Project Invitations</h1>
        <p className="text-muted-foreground">Manage your pending invitations to join project teams.</p>
      </div>

      {invitations.length === 0 ? (
        <Card className="border-dashed py-12 flex flex-col items-center justify-center text-center">
          <div className="p-4 bg-muted rounded-full mb-4">
            <Bell className="h-8 w-8 text-muted-foreground" />
          </div>
          <CardTitle className="text-xl">No Pending Invitations</CardTitle>
          <CardDescription className="max-w-[300px] mt-2">
            You don't have any project invitations at the moment. When you're invited, they'll show up here.
          </CardDescription>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {invitations.map((invite) => (
            <Card key={invite.id} className="overflow-hidden border-primary/20 hover:shadow-lg transition-all duration-300">
              <div className="h-2 bg-primary" />
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <Badge variant="outline" className="capitalize text-[10px] font-bold tracking-wider">
                    {invite.role}
                  </Badge>
                  <div className="text-[10px] text-muted-foreground font-mono">
                    #{invite.id.slice(-6)}
                  </div>
                </div>
                <CardTitle className="text-xl mt-2">{invite.project_details?.name || "Project Invitation"}</CardTitle>
                <CardDescription className="line-clamp-2 mt-1">
                  {invite.project_details?.company_name}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pb-6">
                <div className="flex flex-col gap-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <UserIcon className="h-4 w-4" />
                    <span>Invited by <span className="text-foreground font-medium">{invite.invited_by_details?.first_name} {invite.invited_by_details?.last_name}</span></span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>{new Date(invite.joined_at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="bg-muted/30 border-t p-4 gap-3">
                <Button onClick={() => handleAccept(invite.id)} className="flex-1 gap-2 rounded-xl">
                  <Check className="h-4 w-4" /> Accept
                </Button>
                <Button variant="outline" onClick={() => handleReject(invite.id)} className="flex-1 gap-2 rounded-xl text-destructive hover:bg-destructive/10">
                  <X className="h-4 w-4" /> Decline
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectInvitationsPage;
