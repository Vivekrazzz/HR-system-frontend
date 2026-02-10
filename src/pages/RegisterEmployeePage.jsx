import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { authService, taskService } from '../services';

import { Button } from "@/components/ui/button";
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
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CheckCircle, AlertCircle } from 'lucide-react';

const registerSchema = z.object({
  first_name: z.string().min(2, { message: "First name must be at least 2 characters." }),
  last_name: z.string().min(2, { message: "Last name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }),
  phone: z.string().optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  date_of_joining: z.string().optional(),
  role: z.enum(["employee", "admin", "manager", "hr"]),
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

const RegisterEmployeePage = () => {
    const [loading, setLoading] = useState(false);
    const [employees, setEmployees] = useState([]);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchEmployees = async () => {
            try {
                const data = await taskService.getAllEmployees();
                setEmployees(data || []);
            } catch (err) {
                console.error("Failed to fetch employees for manager selection:", err);
            }
        };
        fetchEmployees();
    }, []);

    const form = useForm({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            first_name: "",
            last_name: "",
            email: "",
            phone: "",
            department: "",
            designation: "",
            date_of_joining: new Date().toISOString().split('T')[0],
            role: "employee",
            manager: "",
        },
    });
    
    const selectedRole = form.watch("role");

    useEffect(() => {
        if (selectedRole === "admin" || selectedRole === "manager") {
            form.setValue("manager", "none");
        }
    }, [selectedRole, form]);

    const onSubmit = async (values) => {
        setLoading(true);
        setResult(null);
        setError(null);
        try {
            const dataToSubmit = { ...values };
            // Convert empty string or "none" to null for the backend
            if (dataToSubmit.manager === "" || dataToSubmit.manager === "none") {
                dataToSubmit.manager = null;
            }
            
            const data = await authService.registerEmployeeByAdmin(dataToSubmit);
            setResult(data);
            form.reset(); 
        } catch (err) {
            const errorData = err.response?.data;
            let errorMessage = 'Error occurred';
            
            if (errorData) {
                if (typeof errorData === 'object' && !errorData.error) {
                    const firstKey = Object.keys(errorData)[0];
                    const firstError = errorData[firstKey];
                    const cleanMessage = Array.isArray(firstError) ? firstError[0] : firstError;
                    errorMessage = `${firstKey}: ${cleanMessage}`;
                } else if (errorData.error) {
                    errorMessage = errorData.error;
                } else {
                    errorMessage = JSON.stringify(errorData);
                }
            }
            setError(errorMessage.replace('email:', 'The email address'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-bold tracking-tight">Add New Employee</h1>
                <p className="text-muted-foreground">Register a new staff member and generate their initial credentials.</p>
            </div>
            
            <Card className="border shadow-sm">
                <CardHeader>
                    <CardTitle>Employee Details</CardTitle>
                    <CardDescription>
                        Fill in the required information to create an account.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            {error && (
                                <div className="bg-destructive/15 text-destructive p-3 rounded-md flex items-center gap-2 text-sm">
                                    <AlertCircle className="h-4 w-4" />
                                    <span>{error}</span>
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <FormField
                                    control={form.control}
                                    name="first_name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>First Name</FormLabel>
                                            <FormControl>
                                                <Input placeholder="John" {...field} />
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
                                            <FormLabel>Last Name</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Doe" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="email"
                                    render={({ field }) => (
                                        <FormItem className="lg:col-span-2">
                                            <FormLabel>Email Address</FormLabel>
                                            <FormControl>
                                                <Input placeholder="john.doe@example.com" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>



                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <FormField
                                    control={form.control}
                                    name="phone"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Phone Number</FormLabel>
                                            <FormControl>
                                                <Input placeholder="+1234567890" {...field} />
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
                                            <FormLabel>Date of Joining</FormLabel>
                                            <FormControl>
                                                <Input type="date" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="department"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Department</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Engineering" {...field} />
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
                                            <FormLabel>Designation</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Software Engineer" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>





                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                <FormField
                                    control={form.control}
                                    name="role"
                                    render={({ field }) => (
                                        <FormItem className="lg:col-span-2">
                                            <FormLabel>Role</FormLabel>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger className="bg-background">
                                                        <SelectValue placeholder="Select a role" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="employee">Employee</SelectItem>
                                                    <SelectItem value="manager">Manager</SelectItem>
                                                    <SelectItem value="hr">HR</SelectItem>
                                                    <SelectItem value="admin">Admin</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormDescription>
                                                Admins have full access to management features.
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                    <FormField
                                        control={form.control}
                                        name="manager"
                                        render={({ field }) => (
                                            <FormItem className="lg:col-span-2">
                                                <FormLabel className={(selectedRole === 'admin' || selectedRole === 'manager') ? "text-muted-foreground" : ""}>
                                                    Department Manager {selectedRole === 'employee' && <span className="text-destructive">*</span>}
                                                </FormLabel>
                                                <Select 
                                                    onValueChange={field.onChange} 
                                                    value={field.value || ""}
                                                    disabled={selectedRole === 'admin'}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger className="bg-background">
                                                            <SelectValue placeholder={selectedRole === 'admin' ? "No manager required" : "Select a manager"} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="none">No Manager</SelectItem>
                                                        {employees.filter(emp => emp.role === 'manager' || emp.role === 'admin').map((emp) => (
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
                            </div>

                            <div className="flex justify-end">
                                <Button type="submit" className="w-full md:w-auto md:min-w-[200px]" disabled={loading}>
                                    {loading ? 'Generating Credentials...' : 'Register Employee'}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            {result && (
                <Card className="border-green-500 border-l-4">
                    <CardHeader>
                        <CardTitle className="text-green-600 flex items-center gap-2">
                            <CheckCircle className="h-5 w-5" />
                            Credentials Generated
                        </CardTitle>
                        <CardDescription>
                            Please copy and share these with the employee immediately.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         <div className="bg-muted p-4 rounded-lg space-y-2">
                            <div className="flex justify-between border-b pb-2 border-border/50">
                                <span className="font-semibold">Employee ID:</span>
                                <span className="text-primary font-mono">{result.generated_id}</span>
                            </div>
                            <div className="flex justify-between border-b pb-2 border-border/50">
                                <span className="font-semibold">Email:</span>
                                <span>{result.user.email}</span>
                            </div>
                            <div className="flex justify-between items-center pt-1">
                                <span className="font-semibold">Temporary Password:</span>
                                <code className="bg-background px-2 py-1 rounded border font-mono text-lg text-secondary-foreground">{result.generated_password}</code>
                            </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            The employee can use their email and this temporary password to log in.
                        </p>
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

export default RegisterEmployeePage;
