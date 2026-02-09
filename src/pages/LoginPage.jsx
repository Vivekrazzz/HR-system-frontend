import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { authService } from '../services';
import LoadingSpinner from '../components/LoadingSpinner';

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AlertCircle, Lock, Mail, Sparkles, Building2, ArrowRight } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(1, { message: "Password is required" }),
});

const LoginPage = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values) => {
    setLoading(true);
    setError('');
    try {
      await authService.login(values.email, values.password);
      navigate('/dashboard');
    } catch (err) {
      console.error('Login error detailed:', err);
      let errorMsg = 'Invalid email or password';
      
      if (!err.response) {
        errorMsg = 'Cannot connect to server. Ensure the backend is running.';
      } else if (err.response.status === 401) {
        errorMsg = 'Incorrect email or password. Please try again.';
      } else if (err.response.status === 500) {
        errorMsg = 'Server Error (500). Please check the backend logs.';
      } else if (err.response.data?.detail) {
        errorMsg = err.response.data.detail;
      } else if (err.response.data?.error) {
        errorMsg = err.response.data.error;
      }
      
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Authenticating credentials..." fullPage />;
  }

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-[#F8F7F3] text-slate-900">
      {/* White Pattern Background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,_rgba(15,23,42,0.08)_1px,_transparent_0)] bg-[size:22px_22px] opacity-40" />
      <div className="absolute -top-24 left-12 h-80 w-80 rounded-full bg-gradient-to-br from-white to-slate-200/40 blur-[40px]" />
      <div className="absolute -bottom-20 right-16 h-72 w-72 rounded-full bg-gradient-to-tr from-white to-slate-200/40 blur-[40px]" />

      <div className="relative z-10 w-full max-w-md px-6">
        {/* Logo and Brand */}
        <div className="flex flex-col items-center mb-10 text-center space-y-4">
          <div className="p-4 bg-gradient-to-tr from-slate-900 to-slate-700 rounded-3xl shadow-2xl shadow-slate-900/20 transform rotate-12">
            <Building2 className="h-8 w-8 text-white transform -rotate-12" />
          </div>
          <div>
            <h1 className="text-4xl font-black tracking-tighter text-slate-900 uppercase sm:text-5xl">
              HR<span className="text-slate-600">System</span>
            </h1>
            <p className="text-slate-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-2">
              Next-Gen Enterprise Portal
            </p>
          </div>
        </div>

        {/* Glass Card */}
        <Card className="bg-white/80 backdrop-blur-xl border-white/50 shadow-2xl rounded-[40px] overflow-hidden border">
          <CardHeader className="pt-10 px-10 pb-6 text-center">
            <CardTitle className="text-2xl font-black text-slate-900 tracking-tight">Welcome Back</CardTitle>
            <CardDescription className="text-slate-500 font-medium">Please sign in to your workspace</CardDescription>
          </CardHeader>
          
          <CardContent className="px-10 pb-10">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {error && (
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs py-4 px-5 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span className="font-bold leading-tight">{error}</span>
                  </div>
                )}
                
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-normal tracking-normal text-slate-600 ml-1">Work Email</FormLabel>
                      <FormControl>
                        <div className="relative group">
                          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                          <Input 
                            placeholder="name@company.com" 
                            className="pl-10" 
                            {...field} 
                          />
                        </div>
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold text-rose-600" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-normal tracking-normal text-slate-600 ml-1">Password</FormLabel>
                      <FormControl>
                        <div className="relative group">
                          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-blue-600 transition-colors" />
                          <Input 
                            type="password" 
                            placeholder="********" 
                            className="pl-10"
                            {...field} 
                          />
                        </div>
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold text-rose-600" />
                    </FormItem>
                  )}
                />

                <div className="pt-4">
                  <Button 
                    type="submit" 
                    className="w-full h-14 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-black text-sm rounded-2xl shadow-xl shadow-indigo-600/20 group transition-all transform active:scale-[0.98]" 
                    disabled={loading}
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 animate-spin" /> 
                        Authenticating...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 justify-center">
                        Access Portal
                        <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                      </span>
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
          
          <CardFooter className="bg-slate-50/60 border-t border-slate-200 py-6 px-10 flex justify-center">
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Sparkles className="h-3 w-3" />
              Secure Biometric Encryption Active
            </div>
          </CardFooter>
        </Card>

        <div className="mt-12 text-center text-slate-400 text-[10px] font-bold uppercase tracking-[0.4em]">
          &copy; {new Date().getFullYear()} Enterprise HR Solutions V.1.0
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

