import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { authService, taskService } from '../services';
import { toast } from "sonner";
import LoadingSpinner from '../components/LoadingSpinner';

import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  User, 
  Mail, 
  Phone, 
  Briefcase, 
  Calendar, 
  Shield, 
  ArrowLeft,
  Save,
  KeyRound
} from 'lucide-react';

const editEmployeeSchema = z.object({
  first_name: z.string().min(2, { message: "First name must be at least 2 characters." }),
  last_name: z.string().min(2, { message: "Last name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }),
  employee_id: z.string().min(1, { message: "Employee ID is required." }),
  phone: z.string().optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  date_of_joining: z.string().optional(),
  role: z.enum(["employee", "admin", "manager", "hr"]),
  password: z.string().optional(), // Optional for editing
  manager: z.string().optional(),
}).refine((data) => {
  if (data.role === "employee" && (!data.manager || data.manager === "none")) {
    return false;
  }
  return true;
}, {
  message: "Manager is required for employees",
  path: ["manager"]
});

const EditEmployeePage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [employees, setEmployees] = useState([]);

    const form = useForm({
        resolver: zodResolver(editEmployeeSchema),
        defaultValues: {
            first_name: '',
            last_name: '',
            email: '',
            employee_id: '',
            phone: '',
            department: '',
            designation: '',
            date_of_joining: '',
            role: 'employee',
            password: '',
            manager: '',
        },
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [employeeData, employeesList] = await Promise.all([
                    authService.getEmployee(id),
                    taskService.getAllEmployees()
                ]);
                
                setEmployees(employeesList || []);
                
                form.reset({
                    first_name: employeeData.first_name || '',
                    last_name: employeeData.last_name || '',
                    email: employeeData.email || '',
                    role: employeeData.role || 'employee',
                    employee_id: employeeData.employee_id || '',
                    phone: employeeData.phone || '',
                    department: employeeData.department || '',
                    designation: employeeData.designation || '',
                    date_of_joining: employeeData.date_of_joining || '',
                    password: '',
                    manager: employeeData.manager || '',
                });
            } catch (err) {
                console.error('Error fetching data:', err);
                navigate('/dashboard/admin/manage');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [id, form, navigate]);

    const selectedRole = form.watch("role");

    useEffect(() => {
        if (selectedRole === "admin" || selectedRole === "manager") {
            form.setValue("manager", "none");
        }
    }, [selectedRole, form]);

    const onUpdateSubmit = async (values) => {
        setSaving(true);
        try {
            const dataToUpdate = { ...values };
            // Remove password if it's empty
            if (!dataToUpdate.password) {
                delete dataToUpdate.password;
            }

            // Convert empty strings and "none" to null for better backend compatibility
            ['phone', 'department', 'designation', 'date_of_joining', 'employee_id', 'manager'].forEach(key => {
                if (dataToUpdate[key] === "" || dataToUpdate[key] === "none") {
                    dataToUpdate[key] = null;
                }
            });
            
            await authService.updateEmployee(id, dataToUpdate);
            navigate('/dashboard/admin/manage');
        } catch (err) {
            console.error('Failed to update employee:', err);
            toast.error('Failed to update employee records.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <LoadingSpinner message="Retrieving employee profile..." fullPage />;
    }

    return (
        <div className="max-w-4xl mx-auto py-8 px-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-8 flex items-center justify-between">
                <div className="space-y-1">
                    <h1 className="text-3xl font-black tracking-tight text-foreground flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-xl">
                            <User className="h-6 w-6 text-primary" />
                        </div>
                        Edit Profile
                    </h1>
                    <p className="text-muted-foreground font-medium">Update records for {form.getValues('first_name')} {form.getValues('last_name')}</p>
                </div>
                <Button variant="outline" onClick={() => navigate('/dashboard/admin/manage')} className="rounded-xl border-primary/10 hover:bg-primary/5 font-bold group">
                    <ArrowLeft className="mr-2 h-4 w-4 group-hover:-translate-x-1 transition-transform" /> Back
                </Button>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onUpdateSubmit)} className="space-y-8">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Main Info Card */}
                        <Card className="lg:col-span-2 border-none shadow-2xl shadow-primary/5 rounded-[32px] overflow-hidden bg-card/50 backdrop-blur-xl border-t border-white/20">
                            <CardHeader className="pb-4">
                                <CardTitle className="text-lg font-bold flex items-center gap-2">
                                    <Shield className="h-4 w-4 text-primary" /> Core Information
                                </CardTitle>
                                <CardDescription>Basic identification and contact details.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <FormField
                                        control={form.control}
                                        name="first_name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">First Name</FormLabel>
                                                <FormControl>
                                                    <Input {...field} className="rounded-xl bg-background/50 border-primary/10 focus:ring-primary/20 h-11" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="last_name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">Last Name</FormLabel>
                                                <FormControl>
                                                    <Input {...field} className="rounded-xl bg-background/50 border-primary/10 focus:ring-primary/20 h-11" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="email"
                                        render={({ field }) => (
                                            <FormItem className="md:col-span-2">
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">Email Address</FormLabel>
                                                <div className="relative">
                                                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                                                    <FormControl>
                                                        <Input {...field} type="email" className="rounded-xl bg-background/50 border-primary/10 focus:ring-primary/20 h-11 pl-10" />
                                                    </FormControl>
                                                </div>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="phone"
                                        render={({ field }) => (
                                            <FormItem className="md:col-span-2">
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">Phone Number</FormLabel>
                                                <div className="relative">
                                                    <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                                                    <FormControl>
                                                        <Input {...field} className="rounded-xl bg-background/50 border-primary/10 focus:ring-primary/20 h-11 pl-10" />
                                                    </FormControl>
                                                </div>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Sidebar Cards */}
                        <div className="space-y-8">
                            <Card className="border-none shadow-2xl shadow-primary/5 rounded-[32px] overflow-hidden bg-card/50 backdrop-blur-xl border-t border-white/20">
                                <CardHeader className="pb-4">
                                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                                        <Briefcase className="h-4 w-4 text-primary" /> Assignment
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-5">
                                    <FormField
                                        control={form.control}
                                        name="employee_id"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">System ID</FormLabel>
                                                <FormControl>
                                                    <Input {...field} className="rounded-xl bg-background/50 border-primary/10 h-10 font-mono" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="role"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">Access Level</FormLabel>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="rounded-xl bg-background/50 border-primary/10 h-10">
                                                            <SelectValue placeholder="Role" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent className="rounded-xl border-none shadow-2xl">
                                                        <SelectItem value="employee">Staff Member</SelectItem>
                                                        <SelectItem value="manager">Manager</SelectItem>
                                                        <SelectItem value="hr">HR Professional</SelectItem>
                                                        <SelectItem value="admin">Administrator</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="manager"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className={`text-xs font-black uppercase tracking-wider opacity-70 ${(selectedRole === 'admin' || selectedRole === 'manager') ? "opacity-30" : ""}`}>
                                                    Reporting Manager {selectedRole === 'employee' && <span className="text-destructive">*</span>}
                                                </FormLabel>
                                                <Select 
                                                    onValueChange={field.onChange} 
                                                    value={field.value || ""}
                                                    disabled={selectedRole === 'admin'}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger className="rounded-xl bg-background/50 border-primary/10 h-10">
                                                            <SelectValue placeholder={selectedRole === 'admin' ? "Not required" : "Select Manager"} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent className="rounded-xl border-none shadow-2xl">
                                                        <SelectItem value="none">No Manager</SelectItem>
                                                        {employees.filter(emp => (emp.role === 'manager' || emp.role === 'admin') && emp.id !== id).map((emp) => (
                                                            <SelectItem key={emp.id} value={emp.id}>
                                                                {emp.first_name} {emp.last_name} - {emp.role.toUpperCase()}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormDescription>
                                                    {selectedRole === 'admin' 
                                                        ? "System Administrators do not require a reporting manager." 
                                                        : "Select the person this employee reports to. Managers and HR staff can also have reporting managers."
                                                    }
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </CardContent>
                            </Card>

                            <Card className="border-none shadow-2xl shadow-primary/5 rounded-[32px] overflow-hidden bg-card/50 backdrop-blur-xl border-t border-white/20">
                                <CardHeader className="pb-4">
                                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                                        <KeyRound className="h-4 w-4 text-primary" /> Credentials
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <FormField
                                        control={form.control}
                                        name="password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">New Password</FormLabel>
                                                <FormControl>
                                                    <Input {...field} type="password" placeholder="Leave blank to keep current" className="rounded-xl bg-background/50 border-primary/10 h-10" />
                                                </FormControl>
                                                <FormDescription className="text-[10px] leading-tight">Only enter if you wish to reset their login.</FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </CardContent>
                            </Card>
                        </div>

                        {/* Organizational Card */}
                        <Card className="lg:col-span-3 border-none shadow-2xl shadow-primary/5 rounded-[32px] overflow-hidden bg-card/50 backdrop-blur-xl border-t border-white/20">
                            <CardHeader className="pb-4">
                                <CardTitle className="text-lg font-bold flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-primary" /> Organization & Position
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <FormField
                                        control={form.control}
                                        name="department"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">Department</FormLabel>
                                                <FormControl>
                                                    <Input {...field} className="rounded-xl bg-background/50 border-primary/10 h-11" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="designation"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">Designation</FormLabel>
                                                <FormControl>
                                                    <Input {...field} className="rounded-xl bg-background/50 border-primary/10 h-11" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="date_of_joining"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs font-black uppercase tracking-wider opacity-70">Joining Date</FormLabel>
                                                <FormControl>
                                                    <Input {...field} type="date" className="rounded-xl bg-background/50 border-primary/10 h-11" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </CardContent>
                            <CardFooter className="bg-primary/5 py-6 px-8 flex justify-end gap-4 border-t border-primary/5">
                                <Button type="button" variant="ghost" onClick={() => navigate('/dashboard/admin/manage')} className="rounded-xl font-bold">
                                    Discard Changes
                                </Button>
                                <Button type="submit" disabled={saving} className="rounded-xl px-8 h-11 font-black bg-primary hover:primary/90 shadow-xl shadow-primary/20 transition-all active:scale-95">
                                    {saving ? 'Saving System Records...' : 'Deploy Updates'}
                                    {!saving && <Save className="ml-2 h-4 w-4" />}
                                </Button>
                            </CardFooter>
                        </Card>
                    </div>
                </form>
            </Form>
        </div>
    );
};

export default EditEmployeePage;
