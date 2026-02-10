import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from 'react-redux';
import { logoutUser } from '../store/slices/authSlice';
import { projectService } from "../services";
import { Badge } from "@/components/ui/badge";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  LogOut,
  Menu,
  CheckCircle,
  XCircle,
  FileText,
  UserPlus,
  PanelLeft,
  Search,
  Bell,
  ChevronRight,
  User,
  Briefcase,
  Clock,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, getAvatarUrl } from "@/lib/utils";
import NotificationDropdown from "./NotificationDropdown";

const SidebarContent = ({
  role,
  pathname,
  isCollapsed,
  toggleCollapse,
  isMobile = false,
}) => {
  const [inviteCount, setInviteCount] = useState(0);

  useEffect(() => {
    const fetchInviteCount = async () => {
      try {
        if (role !== 'admin') {
          const data = await projectService.getInvitations();
          setInviteCount(data.length);
        }
      } catch (error) {
        console.error("Error fetching invite count:", error);
      }
    };
    fetchInviteCount();
    
    // Listen for storage events which we use to trigger updates
    window.addEventListener('storage', fetchInviteCount);
    return () => window.removeEventListener('storage', fetchInviteCount);
  }, [role]);

  const routes = [
    {
      label: "Dashboard",
      icon: LayoutDashboard,
      href: "/dashboard",
      show: true,
    },
    {
      label: "Projects",
      icon: Briefcase,
      href: "/dashboard/projects",
      show: true,
    },
    {
      label: "My Tasks",
      icon: ClipboardList,
      href: "/dashboard/tasks",
      show: role !== "admin",
    },
    {
      label: "Time Logs",
      icon: Clock,
      href: "/dashboard/time-logs",
      show: role !== "admin",
    },
    {
      label: "Manage Employees",
      icon: Users,
      href: "/dashboard/admin/manage",
      show: role === "admin",
    },
    {
      label: "Tasks",
      icon: ClipboardList,
      href: "/dashboard/admin/tasks",
      show: role === "admin",
    },
    {
      label: "Attendance Logs",
      icon: FileText,
      href: "/dashboard/attendance-logs",
      show: role === "admin",
    },
    {
      label: "Invitations",
      icon: Bell,
      href: "/dashboard/invitations",
      show: role !== "admin",
      count: inviteCount
    },
    {
      label: "Leave Management",
      icon: Calendar,
      href: "/dashboard/leave",
      show: true,
    },
  ];

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-background border-r transition-all duration-300",
        isCollapsed ? "w-20" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex items-center p-4 h-16",
          isCollapsed ? "justify-center" : "justify-between",
        )}
      >
        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
              H
            </div>
            <h2 className="text-xl font-bold tracking-tight text-foreground truncate">
              HR Portal
            </h2>
          </div>
        )}
        {isCollapsed && (
          <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
            H
          </div>
        )}
      </div>

      <div className="flex-1 px-3 space-y-2 overflow-x-hidden overflow-y-auto py-4">
        {routes
          .filter((route) => route.show)
          .map((route) => (
            <Link
              key={route.href}
              to={route.href}
              title={isCollapsed ? route.label : ""}
              className={cn(
                "flex items-center gap-3 px-3 py-3 text-sm font-medium transition-colors rounded-lg relative group",
                isCollapsed ? "justify-center" : "justify-start",
                pathname === route.href ||
                  (route.href !== "/dashboard" &&
                    pathname.startsWith(route.href))
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <route.icon className="w-5 h-5 flex-shrink-0" />
              {!isCollapsed && <span className="truncate flex-1">{route.label}</span>}
              {route.count > 0 && (
                isCollapsed ? (
                  <div className="absolute top-2 right-2 h-2 w-2 rounded-full bg-red-600 border-2 border-background" />
                ) : (
                  <Badge variant="destructive" className="h-5 min-w-5 flex items-center justify-center rounded-full px-1 text-[10px] font-bold">
                    {route.count}
                  </Badge>
                )
              )}
            </Link>
          ))}
      </div>

      <div className="p-4 border-t">
        <Button
          variant="outline"
          className={cn(
            "w-full gap-2",
            isCollapsed ? "justify-center px-0" : "justify-start",
          )}
          onClick={() => {
            dispatch(logoutUser());
            window.location.href = "/";
          }}
          title="Logout"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!isCollapsed && <span>Logout</span>}
        </Button>
      </div>
    </div>
  );
};

const TopNavbar = ({ toggleCollapse, isMobile }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { pathname } = useLocation();

  const handleLogout = () => {
    dispatch(logoutUser());
    window.location.href = "/";
  };

  // Simple breadcrumb logic
  const pathSegments = pathname.split("/").filter(Boolean);
  const breadcrumbLabel =
    pathSegments.length > 0
      ? pathSegments[pathSegments.length - 1]
          .replace(/-/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase())
      : "Dashboard";

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center gap-4 border-b bg-background px-6 shadow-sm">
      {!isMobile && (
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleCollapse}
          className="-ml-2"
        >
          <PanelLeft className="h-5 w-5" />
        </Button>
      )}

      {/* Breadcrumb + Mobile Trigger placeholder */}
      <div className="flex items-center gap-2 md:hidden">
        {/* Mobile Trigger handle via Sheet in main layout, this is just spacing */}
      </div>

      <div className="flex flex-1 items-center gap-4">
        <div className="hidden md:flex items-center text-sm text-muted-foreground">
          <span className="hover:text-foreground cursor-pointer">Pages</span>
          <ChevronRight className="h-4 w-4 mx-1" />
          <span className="font-medium text-foreground">{breadcrumbLabel}</span>
        </div>

        <div className="relative ml-auto flex-1 md:grow-0">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search..."
            className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[336px]"
          />
        </div>

        <NotificationDropdown />


        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarImage 
                    src={getAvatarUrl(user.avatar)} 
                    alt={user.first_name} 
                />
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {user.first_name ? user.first_name[0].toUpperCase() : "U"}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => window.location.href = "/dashboard/profile"}>
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
            >
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

const DashboardLayout = ({ children }) => {
  const role = localStorage.getItem("role");
  const { pathname } = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  return (
    <div className="flex min-h-screen w-full bg-muted/40">
      {/* Mobile Sidebar */}
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden fixed top-3 left-4 z-50"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-64">
          <SidebarContent role={role} pathname={pathname} isMobile={true} />
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col fixed inset-y-0 left-0 z-10 border-r bg-background transition-all duration-300",
          isCollapsed ? "w-20" : "w-64",
        )}
      >
        <SidebarContent
          role={role}
          pathname={pathname}
          isCollapsed={isCollapsed}
          toggleCollapse={toggleCollapse}
        />
      </aside>

      {/* Main Content Area */}
      <div
        className={cn(
          "flex flex-col flex-1 transition-all duration-300 min-h-screen",
          isCollapsed ? "md:ml-20" : "md:ml-64",
        )}
      >
        <TopNavbar toggleCollapse={toggleCollapse} />

        <main className="flex-1 p-4 md:p-6 lg:p-8 bg-slate-50/50 dark:bg-slate-900/50 overflow-auto">
          <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
