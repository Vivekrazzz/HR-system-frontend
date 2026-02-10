import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { taskService, authService } from '../services';
import { toast } from "sonner";
import LoadingSpinner from '../components/LoadingSpinner';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Eye, Edit, Trash, Copy, RotateCcw, Check, Plus, AlertCircle, CheckCircle } from 'lucide-react';
import { Card, CardContent } from "@/components/ui/card";

const registerSchema = z.object({
  first_name: z.string().min(2, { message: "First name must be at least 2 characters." }),
  last_name: z.string().min(2, { message: "Last name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }),
  phone: z.string().optional(),
  department: z.string().optional(),
  designation: z.string().optional(),
  date_of_joining: z.string().optional(),
  role: z.string().min(1, { message: "Role is required." }),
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

const ManageEmployeesPage = () => {
    const navigate = useNavigate();
    const [employees, setEmployees] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    
    // Registration State
    const [registerLoading, setRegisterLoading] = useState(false);
    const [registerResult, setRegisterResult] = useState(null);
    const [registerError, setRegisterError] = useState(null);

    const [resetPasswordResult, setResetPasswordResult] = useState(null);
    const [resettingPassword, setResettingPassword] = useState(false);
    const [isCustomRole, setIsCustomRole] = useState(false);
    const [passwordCopied, setPasswordCopied] = useState(false);
    
    // Unique roles from existing employees + defaults
    const uniqueRoles = Array.from(new Set([
        'admin', 'employee', 'manager', 'hr',
        ...employees.map(e => e.role || '').filter(Boolean)
    ])).sort();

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

    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        try {
            const data = await taskService.getAllEmployees();
            setEmployees(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetails = async (emp) => {
        setSelectedEmployee(emp);
        setShowDetailsModal(true);
        setResetPasswordResult(null);
        setPasswordCopied(false);
    };

    const onRegisterSubmit = async (values) => {
        setRegisterLoading(true);
        setRegisterResult(null);
        setRegisterError(null);
        try {
            const dataToSubmit = { ...values };
            if (dataToSubmit.manager === "" || dataToSubmit.manager === "none") {
                dataToSubmit.manager = null;
            }
            
            const data = await authService.registerEmployeeByAdmin(dataToSubmit);
            setRegisterResult(data);
            form.reset(); 
            fetchEmployees(); // Refresh the list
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
            setRegisterError(errorMessage.replace('email:', 'The email address'));
        } finally {
            setRegisterLoading(false);
        }
    };

    const handleCopyPassword = async (password) => {
        try {
            await navigator.clipboard.writeText(password);
            setPasswordCopied(true);
            setTimeout(() => setPasswordCopied(false), 3000);
        } catch (err) {
            toast.error('Failed to copy password.');
        }
    };

    const handleResetPassword = async () => {
        if (!window.confirm(`Are you sure you want to reset the password for ${selectedEmployee.email}?`)) {
            return;
        }

        setResettingPassword(true);
        setPasswordCopied(false);
        try {
            const result = await authService.resetPassword(selectedEmployee.id);
            setResetPasswordResult(result);
        } catch (err) {
            toast.error('Failed to reset password: ' + (err.response?.data?.error || 'Unknown error'));
        } finally {
            setResettingPassword(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this employee?')) {
            try {
                await authService.deleteEmployee(id);
                setEmployees(employees.filter(e => e.id !== id));
            } catch (err) {
                toast.error('Failed to delete employee');
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Manage Employees</h2>
                    <p className="text-muted-foreground">View and manage all staff members.</p>
                </div>
                <Button onClick={() => {
                    setRegisterResult(null);
                    setRegisterError(null);
                    setShowAddModal(true);
                }}>
                    <Plus className="mr-2 h-4 w-4" /> Add New Employee
                </Button>
            </div>

            <Card>
                <CardContent className="p-0">
                    {loading ? (
                        <LoadingSpinner message="Fetching employee directory..." />
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Employee ID</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Dep. / Role</TableHead>
                                    <TableHead>Designation</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {employees.map(emp => (
                                    <TableRow key={emp.id}>
                                        <TableCell className="font-medium text-primary">{emp.employee_id || 'N/A'}</TableCell>
                                        <TableCell>
                                            <div className="font-medium">{emp.first_name} {emp.last_name}</div>
                                            <div className="text-xs text-muted-foreground">{emp.email}</div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="text-sm">{emp.department || 'General'}</div>
                                            <Badge variant={emp.role === 'admin' ? "default" : "secondary"} className="mt-1">
                                                {emp.role.toUpperCase()}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>{emp.designation || 'Staff'}</TableCell>
                                        <TableCell className="text-right space-x-2">
                                            <Button variant="ghost" size="icon" onClick={() => handleViewDetails(emp)}>
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => navigate(`/dashboard/admin/edit/${emp.id}`)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(emp.id)}>
                                                <Trash className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Add Employee Modal */}
            <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Add New Employee</DialogTitle>
                        <DialogDescription>
                            Register a new staff member and generate their initial credentials.
                        </DialogDescription>
                    </DialogHeader>

                    {registerResult ? (
                        <div className="space-y-6 py-4">
                            <Alert className="border-green-500 bg-green-50 text-green-700">
                                <CheckCircle className="h-4 w-4" />
                                <AlertTitle>Credentials Generated Successfully!</AlertTitle>
                                <AlertDescription>
                                    Please copy and share these with the employee immediately.
                                </AlertDescription>
                            </Alert>
                            
                            <div className="bg-muted p-6 rounded-lg space-y-4">
                                <div className="grid grid-cols-2 gap-4 border-b pb-4">
                                    <div>
                                        <span className="text-xs font-semibold text-muted-foreground uppercase">Employee ID</span>
                                        <div className="text-lg font-mono font-bold text-primary">{registerResult.generated_id}</div>
                                    </div>
                                    <div>
                                        <span className="text-xs font-semibold text-muted-foreground uppercase">Role</span>
                                        <div className="mt-1"><Badge>{registerResult.user.role.toUpperCase()}</Badge></div>
                                    </div>
                                </div>
                                <div>
                                    <span className="text-xs font-semibold text-muted-foreground uppercase">Email Address</span>
                                    <div className="text-lg font-medium">{registerResult.user.email}</div>
                                </div>
                                <div className="pt-2">
                                    <span className="text-xs font-semibold text-muted-foreground uppercase">Temporary Password</span>
                                    <div className="mt-2 flex items-center gap-3">
                                        <code className="bg-background flex-1 px-4 py-3 rounded border-2 border-primary/20 font-mono text-2xl text-center tracking-wider font-bold">
                                            {registerResult.generated_password}
                                        </code>
                                        <Button size="icon" onClick={() => handleCopyPassword(registerResult.generated_password)}>
                                            {passwordCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                                        </Button>
                                    </div>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button onClick={() => setShowAddModal(false)} className="w-full">Done</Button>
                            </DialogFooter>
                        </div>
                    ) : (
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onRegisterSubmit)} className="space-y-6 pt-4">
                                {registerError && (
                                    <div className="bg-destructive/15 text-destructive p-3 rounded-md flex items-center gap-2 text-sm">
                                        <AlertCircle className="h-4 w-4" />
                                        <span>{registerError}</span>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                                            <FormItem className="md:col-span-2">
                                                <FormLabel>Email Address</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="john.doe@example.com" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <FormField
                                        control={form.control}
                                        name="role"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Role</FormLabel>
                                                <div className="flex gap-2">
                                                    {!isCustomRole ? (
                                                        <Select 
                                                            onValueChange={(val) => {
                                                                if (val === 'custom_role_option') {
                                                                    setIsCustomRole(true);
                                                                    field.onChange('');
                                                                } else {
                                                                    field.onChange(val);
                                                                }
                                                            }} 
                                                            value={field.value}
                                                        >
                                                            <FormControl>
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Select a role" />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent>
                                                                {uniqueRoles.map(role => (
                                                                    <SelectItem key={role} value={role} className="capitalize">
                                                                        {role}
                                                                    </SelectItem>
                                                                ))}
                                                                <SelectItem value="custom_role_option" className="font-semibold text-primary">
                                                                    + Add New Role...
                                                                </SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    ) : (
                                                        <div className="flex w-full gap-2">
                                                            <FormControl>
                                                                <Input 
                                                                    placeholder="Enter new role name" 
                                                                    {...field}
                                                                    className="flex-1"
                                                                    autoFocus
                                                                />
                                                            </FormControl>
                                                            <Button 
                                                                type="button" 
                                                                variant="ghost" 
                                                                size="icon"
                                                                onClick={() => {
                                                                    setIsCustomRole(false);
                                                                    field.onChange('employee');
                                                                }}
                                                            >
                                                                <RotateCcw className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    )}
                                                </div>
                                                <FormDescription>
                                                    Assign a specific role (e.g. Manager, HR, Lead).
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="manager"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className={(selectedRole === 'admin' || selectedRole === 'manager') ? "text-muted-foreground" : ""}>
                                                    Department Manager {selectedRole === 'employee' && <span className="text-destructive">*</span>}
                                                </FormLabel>
                                                <Select 
                                                    onValueChange={field.onChange} 
                                                    value={field.value || ""}
                                                    disabled={selectedRole === 'admin' || selectedRole === 'manager'}
                                                >
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder={(selectedRole === 'admin' || selectedRole === 'manager') ? "No manager required" : "Select a manager"} />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="none">No Manager</SelectItem>
                                                        {employees.filter(emp => emp.role === 'manager').map(emp => (
                                                            <SelectItem key={emp.id} value={emp.id}>
                                                                {emp.first_name} {emp.last_name} - {emp.department || 'No Dept'}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormDescription>
                                                    {(selectedRole === 'admin' || selectedRole === 'manager') 
                                                        ? "Administrators and Managers do not require a reporting manager." 
                                                        : "Select the manager this employee reports to (Required for Employees)."
                                                    }
                                                </FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <DialogFooter>
                                    <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
                                    <Button type="submit" disabled={registerLoading}>
                                        {registerLoading ? 'Generating...' : 'Register Employee'}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </Form>
                    )}
                </DialogContent>
            </Dialog>

            {/* Details Modal */}
            <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
                <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Employee Details</DialogTitle>
                        <DialogDescription>
                            Detailed information for {selectedEmployee?.first_name} {selectedEmployee?.last_name}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedEmployee && (
                        <div className="grid gap-6 py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Employee ID</label>
                                    <div className="p-2 bg-muted rounded-md font-mono text-primary font-bold">{selectedEmployee.employee_id || 'Not Assigned'}</div>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Role</label>
                                    <div className="p-2">
                                        <Badge variant={selectedEmployee.role === 'admin' ? "default" : "outline"}>
                                            {selectedEmployee.role.toUpperCase()}
                                        </Badge>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">First Name</label>
                                    <div className="p-2 bg-muted rounded-md">{selectedEmployee.first_name}</div>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Last Name</label>
                                    <div className="p-2 bg-muted rounded-md">{selectedEmployee.last_name}</div>
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-muted-foreground">Email Address</label>
                                <div className="p-2 bg-muted rounded-md">{selectedEmployee.email}</div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Department</label>
                                    <div className="p-2 bg-muted rounded-md">{selectedEmployee.department || 'N/A'}</div>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Designation</label>
                                    <div className="p-2 bg-muted rounded-md">{selectedEmployee.designation || 'N/A'}</div>
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-muted-foreground">Reporting Manager</label>
                                <div className="p-2 bg-muted rounded-md">
                                    {selectedEmployee.manager_details ? 
                                        `${selectedEmployee.manager_details.first_name} ${selectedEmployee.manager_details.last_name} (${selectedEmployee.manager_details.email})` : 
                                        'No Manager Assigned'
                                    }
                                </div>
                            </div>
                            
                            <div className="p-4 rounded-lg border bg-card">
                                <div className="flex items-center gap-2 mb-4">
                                    <span className="text-lg">🔐</span>
                                    <h4 className="font-semibold">Password Management</h4>
                                </div>

                                {resetPasswordResult ? (
                                    <div className="space-y-4 animate-in zoom-in-95 duration-200">
                                        <div className="p-3 bg-green-500/10 text-green-600 rounded-md text-sm font-medium flex items-center gap-2">
                                            <Check className="h-4 w-4" /> Password Reset Successful!
                                        </div>
                                        <div className="text-sm text-center">
                                            New password for <strong>{selectedEmployee.email}</strong>:
                                        </div>
                                        <div className="p-3 bg-black/80 text-white rounded-md font-mono text-center text-lg tracking-wider select-all">
                                            {resetPasswordResult.new_password}
                                        </div>
                                        <Button 
                                            className="w-full" 
                                            onClick={() => handleCopyPassword(resetPasswordResult.new_password)}
                                            variant={passwordCopied ? "default" : "secondary"}
                                        >
                                            {passwordCopied ? <><Check className="mr-2 h-4 w-4" /> Copied!</> : <><Copy className="mr-2 h-4 w-4" /> Copy Password</>}
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <p className="text-sm text-muted-foreground">
                                            For security reasons, current passwords are encrypted and hidden. You can reset it to a new random password here.
                                        </p>
                                        <Button 
                                            variant="secondary" 
                                            className="w-full" 
                                            onClick={handleResetPassword}
                                            disabled={resettingPassword}
                                        >
                                            {resettingPassword ? <><RotateCcw className="mr-2 h-4 w-4 animate-spin" /> Resetting...</> : <><RotateCcw className="mr-2 h-4 w-4" /> Reset Password</>}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    <DialogFooter className="sm:justify-between">
                         <div className="flex gap-2 w-full">
                            <Button variant="default" className="flex-1" onClick={() => { setShowDetailsModal(false); navigate(`/dashboard/admin/edit/${selectedEmployee.id}`); }}>
                                Edit Employee
                            </Button>
                            <Button variant="outline" className="flex-1" onClick={() => setShowDetailsModal(false)}>
                                Close
                            </Button>
                         </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default ManageEmployeesPage;
