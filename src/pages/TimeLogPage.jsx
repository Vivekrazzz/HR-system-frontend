import { useState, useEffect } from 'react';
import { timeLogService, taskService } from '../services';
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, Plus, Edit, Trash2, Calendar, Timer, AlertCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const TimeLogPage = () => {
  const [timeLogs, setTimeLogs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingLog, setEditingLog] = useState(null);
  const [totalHours, setTotalHours] = useState(0);
  const [todayHours, setTodayHours] = useState(0);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [formData, setFormData] = useState({
    task: '',
    date: new Date().toISOString().split('T')[0],
    hours: '',
    description: ''
  });

  useEffect(() => {
    fetchTimeLogs();
    fetchMyTasks();
    fetchTodayHours();
  }, []);

  const fetchTimeLogs = async (from = '', to = '') => {
    try {
      const data = await timeLogService.getMyTimeLogs(from, to);
      setTimeLogs(data.time_logs || []);
      setTotalHours(data.total_hours || 0);
    } catch (error) {
      console.error('Error fetching time logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyTasks = async () => {
    try {
      const data = await taskService.getMyTasks();
      setTasks(data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const fetchTodayHours = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const data = await timeLogService.getMyTimeLogs(today, today);
      setTodayHours(data.total_hours || 0);
    } catch (error) {
      console.error('Error fetching today hours:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    try {
      if (editingLog) {
        await timeLogService.updateTimeLog(editingLog.id, formData);
        toast.success('Time log updated successfully!');
      } else {
        await timeLogService.createTimeLog(formData);
        toast.success('Time log added successfully!');
      }
      setShowAddModal(false);
      setEditingLog(null);
      setFormData({
        task: '',
        date: new Date().toISOString().split('T')[0],
        hours: '',
        description: ''
      });
      fetchTimeLogs(dateFrom, dateTo);
      fetchTodayHours();
    } catch (error) {
      const errorData = error.response?.data;
      if (errorData?.hours) {
        setErrorMessage(Array.isArray(errorData.hours) ? errorData.hours[0] : errorData.hours);
      } else if (errorData?.detail) {
        setErrorMessage(errorData.detail);
      } else {
        setErrorMessage('Failed to save time log. Please try again.');
      }
    }
  };

  const handleEdit = (log) => {
    setEditingLog(log);
    setErrorMessage('');
    setFormData({
      task: log.task,
      date: log.date,
      hours: log.hours,
      description: log.description || ''
    });
    setShowAddModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this time log?')) {
      try {
        await timeLogService.deleteTimeLog(id);
        toast.success('Time log deleted successfully!');
        fetchTimeLogs(dateFrom, dateTo);
        fetchTodayHours();
      } catch (error) {
        toast.error('Failed to delete time log');
      }
    }
  };

  const handleFilter = () => {
    fetchTimeLogs(dateFrom, dateTo);
  };

  const handleClearFilter = () => {
    setDateFrom('');
    setDateTo('');
    fetchTimeLogs();
  };

  if (loading) {
    return <LoadingSpinner message="Loading time logs..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Time Logs</h2>
          <p className="text-muted-foreground">Track time spent on your tasks</p>
        </div>
        <Button onClick={() => {
          setEditingLog(null);
          setErrorMessage('');
          setFormData({
            task: '',
            date: new Date().toISOString().split('T')[0],
            hours: '',
            description: ''
          });
          setShowAddModal(true);
        }} className="gap-2">
          <Plus className="h-4 w-4" /> Add Time Log
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Hours Logged</CardTitle>
            <Timer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalHours.toFixed(2)}h</div>
            <p className="text-xs text-muted-foreground">
              Across {timeLogs.length} entries
            </p>
          </CardContent>
        </Card>

        <Card className={todayHours >= 24 ? "border-destructive" : todayHours >= 20 ? "border-yellow-500" : ""}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Hours</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {todayHours.toFixed(2)}h / 24h
            </div>
            <p className="text-xs text-muted-foreground">
              {todayHours >= 24 
                ? "Daily limit reached!" 
                : `${(24 - todayHours).toFixed(2)}h remaining today`
              }
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Tasks</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{tasks.length}</div>
            <p className="text-xs text-muted-foreground">Assigned to you</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filter Time Logs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <Label htmlFor="date-from">From Date</Label>
              <Input
                id="date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="date-to">To Date</Label>
              <Input
                id="date-to"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
            <Button onClick={handleFilter}>Apply Filter</Button>
            <Button variant="outline" onClick={handleClearFilter}>Clear</Button>
          </div>
        </CardContent>
      </Card>

      {/* Time Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Your Time Logs</CardTitle>
        </CardHeader>
        <CardContent>
          {timeLogs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No time logs found. Start tracking your time!</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {timeLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="font-medium">
                      {new Date(log.date).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{log.task_details?.title || 'N/A'}</div>
                      <div className="text-xs text-muted-foreground">
                        <Badge variant="outline" className="capitalize">
                          {log.task_details?.status?.replace('_', ' ')}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{log.hours}h</Badge>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {log.description || '-'}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(log)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => handleDelete(log.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingLog ? 'Edit Time Log' : 'Add Time Log'}</DialogTitle>
            <DialogDescription>
              {editingLog ? 'Update your time log entry' : 'Record time spent on a task'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              {errorMessage && (
                <div className="bg-destructive/15 text-destructive px-4 py-3 rounded-md text-sm flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
              <div className="grid gap-2">
                <Label htmlFor="task">Task *</Label>
                <Select
                  value={formData.task}
                  onValueChange={(val) => setFormData({ ...formData, task: val })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a task" />
                  </SelectTrigger>
                  <SelectContent>
                    {tasks.map((task) => (
                      <SelectItem key={task.id} value={task.id}>
                        {task.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="date">Date *</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="hours">Hours *</Label>
                <Input
                  id="hours"
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="24"
                  placeholder="e.g., 2.5"
                  value={formData.hours}
                  onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Enter hours in decimal format (e.g., 2.5 for 2 hours 30 minutes)
                </p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  placeholder="What did you work on?"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button type="submit">
                {editingLog ? 'Update' : 'Add'} Time Log
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TimeLogPage;
