import { useState, useEffect, useRef } from 'react';
import { Send, Clock, Loader2, MessageSquare, Video, Phone, Plus, Paperclip, MoreHorizontal, ChevronDown, Smile, X } from 'lucide-react';
import { chatService, projectService } from '../services';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { cn, getAvatarUrl } from '../lib/utils';
import { toast } from 'sonner';

const ChatComponent = ({ projectId, taskId, title = "Group Chat", className }) => {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [project, setProject] = useState(null);
    const scrollRef = useRef(null);
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const currentUserId = currentUser.id || currentUser._id;

    const fetchProjectDetails = async () => {
        if (!projectId) return;
        try {
            const data = await projectService.getProject(projectId);
            setProject(data);
        } catch (error) {
            console.error("Error fetching project for chat:", error);
        }
    };

    const fetchMessages = async (showLoading = false) => {
        try {
            if (showLoading) setLoading(true);
            const params = {};
            if (projectId) params.project = projectId;
            if (taskId) params.task = taskId;
            
            const data = await chatService.getMessages(params);
            setMessages(data);
        } catch (error) {
            console.error("Error fetching messages:", error);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    useEffect(() => {
        fetchProjectDetails();
        fetchMessages(true);
        const interval = setInterval(() => fetchMessages(), 5000);
        return () => clearInterval(interval);
    }, [projectId, taskId]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim() || sending) return;

        try {
            setSending(true);
            const payload = {
                content: newMessage,
                project: projectId,
                task: taskId
            };
            const response = await chatService.sendMessage(payload);
            setMessages(prev => [...prev, response]);
            setNewMessage('');
        } catch (error) {
            const errorMsg = error.response?.data?.detail || "Failed to send message";
            toast.error(errorMsg);
        } finally {
            setSending(false);
        }
    };

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    if (loading) {
        return (
            <div className={cn("flex h-full min-h-[400px] items-center justify-center border rounded-3xl bg-zinc-50/50", className)}>
                <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
            </div>
        );
    }

    const acceptedMembers = project?.members?.filter(m => m.status === 'accepted') || [];

    return (
        <div className={cn(
            "flex flex-col h-full min-h-[500px] bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-[2rem] shadow-xl overflow-hidden",
            className
        )}>
            {/* Widget Header */}
            <div className="px-6 py-4 flex items-center justify-between border-b border-zinc-100 dark:border-zinc-900 bg-white/50 backdrop-blur-md">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-white flex items-center justify-center text-white dark:text-zinc-900">
                        <div className="w-4 h-4 rounded-full border-2 border-current opacity-70" />
                    </div>
                    <div className="flex flex-col">
                        <h3 className="text-[15px] font-bold tracking-tight text-zinc-900 dark:text-zinc-100">{title}</h3>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex -space-x-2 mr-2">
                        {acceptedMembers.slice(0, 3).map((m, i) => (
                            <Avatar key={i} className="w-7 h-7 border-2 border-white dark:border-zinc-950 ring-1 ring-zinc-100 dark:ring-zinc-800">
                                <AvatarImage src={getAvatarUrl(m.user_details?.avatar)} />
                                <AvatarFallback className="text-[9px] font-bold bg-zinc-100 dark:bg-zinc-900">
                                    {m.user_details?.first_name?.[0]}
                                </AvatarFallback>
                            </Avatar>
                        ))}
                        {acceptedMembers.length > 3 && (
                            <div className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-800 border-2 border-white dark:border-zinc-950 flex items-center justify-center text-[9px] font-bold text-zinc-500 z-10">
                                +{acceptedMembers.length - 3}
                            </div>
                        )}
                    </div>
                    <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full text-zinc-400">
                        <Video className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full text-zinc-400">
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Message History */}
            <div 
                ref={scrollRef}
                className="flex-1 overflow-y-auto px-6 py-4 space-y-6 bg-white dark:bg-zinc-950/50"
            >
                {/* New Messages Separator */}
                <div className="flex items-center justify-center py-2 sticky top-0 z-10">
                    <div className="flex items-center gap-2 px-3 py-1 bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 rounded-full shadow-sm">
                        <ChevronDown className="h-3 w-3 text-zinc-400" />
                        <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-300">5 new messages</span>
                        <X className="h-3 w-3 text-zinc-400 cursor-pointer" />
                    </div>
                </div>

                {messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full opacity-30 gap-2">
                        <MessageSquare className="h-8 w-8" />
                        <p className="text-xs font-medium">No messages yet</p>
                    </div>
                ) : (
                    messages.map((msg, idx) => {
                        const isMe = String(msg.sender) === String(currentUserId) || (msg.sender_details?.id === currentUserId);
                        const prevMsg = messages[idx - 1];
                        const showHeader = !prevMsg || prevMsg.sender !== msg.sender;

                        return (
                            <div key={msg.id || idx} className={cn("flex flex-col w-full", isMe ? "items-end" : "items-start")}>
                                {showHeader && (
                                    <div className={cn(
                                        "flex items-center gap-2 mb-2 px-1",
                                        isMe ? "flex-row-reverse" : "flex-row"
                                    )}>
                                        <Avatar className="w-6 h-6 border-2 border-white dark:border-zinc-950 shadow-sm">
                                            <AvatarImage src={getAvatarUrl(msg.sender_details?.avatar)} />
                                            <AvatarFallback className={cn(
                                                "text-[9px] font-bold",
                                                isMe ? "bg-blue-600 text-white" : "bg-zinc-100 dark:bg-zinc-900"
                                            )}>
                                                {msg.sender_details?.first_name?.[0]}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className={cn("flex flex-col", isMe ? "items-end" : "items-start")}>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[11px] font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
                                                    {msg.sender_details?.first_name} {msg.sender_details?.last_name}
                                                    {isMe && <span className="text-blue-600 ml-1">(You)</span>}
                                                </span>
                                                <span className="text-[10px] font-medium text-zinc-400 tabular-nums">
                                                    {formatTime(msg.timestamp)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                
                                <div className={cn(
                                    "px-4 py-2.5 text-[13.5px] font-medium leading-relaxed max-w-[85%] shadow-sm transition-all hover:shadow-md",
                                    isMe 
                                        ? "bg-blue-600 text-white rounded-2xl rounded-tr-[4px] ml-12" 
                                        : "bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 border border-zinc-100 dark:border-zinc-800 rounded-2xl rounded-tl-[4px] mr-12"
                                )}>
                                    {msg.content}
                                </div>
                                {isMe && !messages[idx + 1]?.sender === msg.sender && (
                                    <span className="text-[9px] font-bold text-blue-600 mt-1 mr-1 uppercase tracking-tighter">Seen</span>
                                )}
                            </div>
                        );
                    })
                )}
            </div>

            {/* Float-Style Input Bar */}
            <div className="p-4 bg-white dark:bg-zinc-950 border-t border-zinc-100 dark:border-zinc-900">
                <form 
                    onSubmit={handleSendMessage}
                    className="flex items-center gap-2 px-4 py-2 bg-zinc-50 dark:bg-zinc-900/50 rounded-2xl border border-zinc-100 dark:border-zinc-800 focus-within:ring-2 ring-blue-500/10 transition-all"
                >
                    <div className="flex items-center gap-1.5 shrink-0 pr-2 border-r border-zinc-200/50 dark:border-zinc-800/50">
                        <Button type="button" variant="ghost" size="icon" className="w-7 h-7 text-zinc-400 hover:text-zinc-600">
                            <Plus className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" className="w-7 h-7 text-zinc-400 hover:text-zinc-600">
                            <Paperclip className="h-4 w-4" />
                        </Button>
                    </div>
                    
                    <Input 
                        placeholder="Type a new message"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        className="flex-1 bg-transparent border-none focus-visible:ring-0 text-[13px] h-8 p-0 placeholder:text-zinc-400"
                        autoComplete="off"
                    />

                    <div className="flex items-center gap-2 pl-2">
                        <Button type="button" variant="ghost" size="icon" className="w-7 h-7 text-zinc-400">
                            <Smile className="h-4 w-4" />
                        </Button>
                        <Button 
                            type="submit" 
                            disabled={!newMessage.trim() || sending}
                            className="w-8 h-8 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-lg p-0 hover:scale-105 transition-transform"
                        >
                            {sending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3.5 w-3.5 fill-current" />}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ChatComponent;
