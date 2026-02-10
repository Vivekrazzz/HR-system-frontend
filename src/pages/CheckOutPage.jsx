import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLocation } from '../hooks/useLocation';
import { attendanceService } from '../services';
import { toast } from "sonner";
import LoadingSpinner from '../components/LoadingSpinner';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LogOut, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

const CheckOutPage = () => {
    const { lat, lng, error: geoError } = useLocation();
    const [note, setNote] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleCheckOut = async () => {
        if (!lat || !lng) return;
        
        setLoading(true);
        try {
            await attendanceService.checkOut({
                check_out_lat: lat,
                check_out_lng: lng,
                check_out_note: note
            });
            toast.success('Checked out successfully! Have a great evening.');
            navigate('/dashboard'); 
        } catch (err) {
            toast.error(err.response?.data?.error || 'Check-out failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md space-y-6 animate-in fade-in duration-500">
            <div>
                 <h1 className="text-3xl font-bold tracking-tight">Daily Check-Out</h1>
                 <p className="text-muted-foreground">Wrap up your day and record your progress.</p>
            </div>

            <Card className="shadow-md border-t-4 border-t-pink-500">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                         <div className="p-2 bg-pink-100 dark:bg-pink-900/20 rounded-full">
                            <LogOut className="h-5 w-5 text-pink-600 dark:text-pink-400" />
                         </div>
                         End of Day Report
                    </CardTitle>
                    <CardDescription>
                        Confirm your location and summary to complete your shift.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Location Status */}
                    <div className="rounded-lg border p-4 bg-muted/50">
                        <div className="flex items-center gap-3">
                            {geoError ? (
                                <>
                                    <AlertCircle className="h-5 w-5 text-destructive" />
                                    <div>
                                        <div className="font-semibold text-destructive">Location Error</div>
                                        <div className="text-xs text-muted-foreground">{geoError}</div>
                                    </div>
                                </>
                            ) : lat ? (
                                <>
                                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                                    <div>
                                        <div className="font-semibold text-green-700">GPS Signal Locked</div>
                                        <div className="text-xs text-muted-foreground flex gap-2">
                                            <span>Lat: {lat.toFixed(4)}</span>
                                            <span>Lng: {lng.toFixed(4)}</span>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="flex-1 scale-50 -ml-16 -mt-8 h-10 w-10">
                                        <LoadingSpinner message="" />
                                    </div>
                                    <div className="-ml-12">
                                        <div className="font-semibold text-primary">Requesting Location...</div>
                                        <div className="text-xs text-muted-foreground">Please allow browser permissions</div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="note">Daily Summary / Progress</Label>
                        <Textarea 
                            id="note"
                            placeholder="What did you accomplish today?" 
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            className="resize-none"
                            rows={4}
                        />
                    </div>
                </CardContent>
                <CardFooter>
                    <Button 
                        onClick={handleCheckOut} 
                        className="w-full bg-pink-600 hover:bg-pink-700 text-white" 
                        size="lg"
                        disabled={loading || !lat || !!geoError}
                    >
                        {loading ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</>
                        ) : (
                            'Confirm Check-Out'
                        )}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
};

export default CheckOutPage;
