import { useState, useEffect, useCallback } from "react";
import { 
    Bell, 
    MessageSquare, 
    Calendar, 
    ClipboardList, 
    Briefcase, 
    CheckCircle2, 
    XCircle,
    Clock,
    Check
} from "lucide-react";
import { format } from "date-fns";
import { notificationService } from "@/services";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const NotificationDropdown = () => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(false);

    const fetchNotifications = useCallback(async (isInitial = false) => {
        try {
            if (isInitial) setLoading(true);
            const data = await notificationService.getNotifications();
            setNotifications(data);
            
            const countData = await notificationService.getUnreadCount();
            setUnreadCount(countData.unread_count);
        } catch (error) {
            console.error("Failed to fetch notifications:", error);
        } finally {
            if (isInitial) setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotifications(true);
        
        // Polling for instant dynamic updates (every 30 seconds)
        const interval = setInterval(() => {
            fetchNotifications();
        }, 30000);

        return () => clearInterval(interval);
    }, [fetchNotifications]);

    const handleMarkAsRead = async (id) => {
        try {
            await notificationService.markAsRead(id);
            // Optimistic update
            setNotifications(prev => 
                prev.map(n => n.id === id ? { ...n, is_read: true } : n)
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch (error) {
            toast.error("Failed to mark notification as read");
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await notificationService.markAllAsRead();
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            setUnreadCount(0);
            toast.success("All notifications marked as read");
        } catch (error) {
            toast.error("Failed to mark all as read");
        }
    };

    const getIcon = (type) => {
        switch (type) {
            case 'leave_request': return <Calendar className="h-4 w-4 text-indigo-500" />;
            case 'leave_approved': return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
            case 'leave_rejected': return <XCircle className="h-4 w-4 text-rose-500" />;
            case 'task_assigned': return <ClipboardList className="h-4 w-4 text-amber-500" />;
            case 'project_invite': return <Briefcase className="h-4 w-4 text-sky-500" />;
            case 'chat_message': return <MessageSquare className="h-4 w-4 text-blue-500" />;
            default: return <Bell className="h-4 w-4 text-slate-500" />;
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative group">
                    <Bell className="h-5 w-5 text-slate-600 group-hover:text-primary transition-colors" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 flex items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 md:w-96 p-0 overflow-hidden border-none shadow-2xl bg-white/95 backdrop-blur-md rounded-2xl">
                <div className="flex items-center justify-between p-4 bg-slate-50/50">
                    <div>
                        <DropdownMenuLabel className="p-0 text-lg font-black text-slate-900">Notifications</DropdownMenuLabel>
                        <p className="text-[11px] text-slate-500 font-medium">{unreadCount} unread messages</p>
                    </div>
                    {unreadCount > 0 && (
                        <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 px-2 text-[11px] font-bold text-primary hover:bg-primary/10"
                            onClick={handleMarkAllAsRead}
                        >
                            Mark all as read
                        </Button>
                    )}
                </div>
                <DropdownMenuSeparator className="m-0" />
                <div className="max-h-[400px] overflow-y-auto">
                    {notifications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                            <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center mb-3">
                                <Bell className="h-6 w-6 text-slate-300" />
                            </div>
                            <p className="text-sm font-bold text-slate-900">No notifications yet</p>
                            <p className="text-xs text-slate-500 mt-1">We'll notify you when something important happens.</p>
                        </div>
                    ) : (
                        <div className="py-2">
                            {notifications.map((notification) => (
                                <DropdownMenuItem 
                                    key={notification.id} 
                                    className={cn(
                                        "px-4 py-3 cursor-pointer flex items-start gap-3 focus:bg-slate-50 transition-colors border-l-2",
                                        notification.is_read ? "border-transparent opacity-70" : "border-primary bg-primary/5 focus:bg-primary/10"
                                    )}
                                    onClick={() => handleMarkAsRead(notification.id)}
                                >
                                    <div className={cn(
                                        "h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm",
                                        notification.is_read ? "bg-slate-100" : "bg-white"
                                    )}>
                                        {getIcon(notification.notification_type)}
                                    </div>
                                    <div className="flex-1 space-y-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <p className={cn("text-sm leading-none", !notification.is_read ? "font-bold text-slate-900" : "font-medium text-slate-600")}>
                                                {notification.title}
                                            </p>
                                            <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                                                {format(new Date(notification.created_at), "h:mm a")}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                                            {notification.message}
                                        </p>
                                        <div className="flex items-center gap-2 pt-1">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                                {format(new Date(notification.created_at), "MMM d")}
                                            </span>
                                            {!notification.is_read && (
                                                <span className="h-1 w-1 rounded-full bg-primary" />
                                            )}
                                        </div>
                                    </div>
                                    {!notification.is_read && (
                                        <div className="h-6 w-6 rounded-full flex items-center justify-center hover:bg-slate-200" onClick={(e) => {
                                            e.stopPropagation();
                                            handleMarkAsRead(notification.id);
                                        }}>
                                            <Check className="h-3 w-3 text-slate-400" />
                                        </div>
                                    )}
                                </DropdownMenuItem>
                            ))}
                        </div>
                    )}
                </div>
                <DropdownMenuSeparator className="m-0" />
                <div className="p-3 bg-slate-50/30">
                    <Button variant="outline" className="w-full text-xs font-bold rounded-xl h-10 border-slate-200 hover:bg-white shadow-sm" onClick={() => fetchNotifications(true)}>
                        <Clock className="mr-2 h-3.5 w-3.5" />
                        Refresh Notifications
                    </Button>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default NotificationDropdown;
