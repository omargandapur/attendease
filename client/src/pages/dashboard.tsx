import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Users, BookOpen, Radio, Plus, PlayCircle, FileSpreadsheet, Trash2 } from "lucide-react";
import { useState } from "react";

export default function Dashboard() {
  const { toast } = useToast();
  const [newBatch, setNewBatch] = useState({ name: "", session: "" });
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: dashboard, isLoading } = useQuery<any>({ queryKey: ["/api/dashboard"] });

  const createBatch = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/batches", newBatch);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/batches"] });
      setNewBatch({ name: "", session: "" });
      setDialogOpen(false);
      toast({ title: "Batch created successfully" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteBatch = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/batches/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/batches"] });
      toast({ title: "Batch deleted" });
    },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground" data-testid="text-page-title">Dashboard</h2>
          <p className="text-sm text-muted-foreground mt-1">Manage your batches and attendance sessions</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-batch">
              <Plus className="h-4 w-4 mr-2" />
              Add Batch
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Batch</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label>Batch Name</Label>
                <Input
                  placeholder="e.g. Batch A - MBBS 2nd Year"
                  value={newBatch.name}
                  onChange={e => setNewBatch(p => ({ ...p, name: e.target.value }))}
                  data-testid="input-batch-name"
                />
              </div>
              <div>
                <Label>Session</Label>
                <Input
                  placeholder="e.g. 2025-2026"
                  value={newBatch.session}
                  onChange={e => setNewBatch(p => ({ ...p, session: e.target.value }))}
                  data-testid="input-batch-session"
                />
              </div>
              <Button
                className="w-full"
                onClick={() => createBatch.mutate()}
                disabled={!newBatch.name || !newBatch.session || createBatch.isPending}
                data-testid="button-submit-batch"
              >
                {createBatch.isPending ? "Creating..." : "Create Batch"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon={<Users className="h-5 w-5" />} label="Total Students" value={dashboard?.totalStudents || 0} />
        <StatCard icon={<BookOpen className="h-5 w-5" />} label="Batches" value={dashboard?.totalBatches || 0} />
        <StatCard icon={<FileSpreadsheet className="h-5 w-5" />} label="Sessions" value={dashboard?.totalSessions || 0} />
        <StatCard icon={<Radio className="h-5 w-5" />} label="Active Now" value={dashboard?.activeSessions || 0} accent />
      </div>

      {/* Batch cards */}
      {(!dashboard?.batches || dashboard.batches.length === 0) ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Users className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p className="font-medium">No batches yet</p>
            <p className="text-sm mt-1">Create your first batch to get started</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {dashboard.batches.map((batch: any) => (
            <Card key={batch.id} className="group">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-base" data-testid={`text-batch-name-${batch.id}`}>{batch.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">Session: {batch.session}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="opacity-0 group-hover:opacity-100 text-destructive"
                    onClick={() => {
                      if (confirm("Delete this batch and all its students?")) {
                        deleteBatch.mutate(batch.id);
                      }
                    }}
                    data-testid={`button-delete-batch-${batch.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>{batch.studentCount} students</span>
                  <span>{batch.sessionCount} classes</span>
                  {batch.hasActive && (
                    <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                      Live
                    </span>
                  )}
                </div>
                <div className="flex gap-2">
                  <Link href={`/batch/${batch.id}`}>
                    <Button variant="outline" size="sm" data-testid={`button-view-batch-${batch.id}`}>
                      <Users className="h-3.5 w-3.5 mr-1.5" />
                      Students
                    </Button>
                  </Link>
                  <Link href={`/start-session/${batch.id}`}>
                    <Button size="sm" data-testid={`button-start-session-${batch.id}`}>
                      <PlayCircle className="h-3.5 w-3.5 mr-1.5" />
                      Take Attendance
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number; accent?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${accent ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-muted text-muted-foreground"}`}>
            {icon}
          </div>
          <div>
            <p className="text-2xl font-bold text-foreground">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
