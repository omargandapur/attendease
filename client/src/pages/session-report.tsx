import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Download, Users, CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";

export default function SessionReport() {
  const params = useParams<{ id: string }>();
  const sessionId = parseInt(params.id!);
  const { toast } = useToast();

  const { data: reportData, isLoading } = useQuery<any>({
    queryKey: ["/api/records", sessionId],
  });

  const updateStatus = useMutation({
    mutationFn: async ({ recordId, status }: { recordId: number; status: string }) => {
      await apiRequest("PUT", `/api/records/${recordId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/records", sessionId] });
      toast({ title: "Status updated" });
    },
  });

  const downloadCsv = () => {
    window.open(`/api/export/session/${sessionId}`, "_blank");
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading report...</div>;
  }

  if (!reportData) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Session not found</div>;
  }

  const { session, batch, records, stats } = reportData;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href={batch ? `/batch/${batch.id}` : "/"}>
            <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <h2 className="text-xl font-bold text-foreground" data-testid="text-report-title">
              {session.subject}
            </h2>
            <p className="text-sm text-muted-foreground">
              {batch?.name} &middot; {session.date} &middot; {session.startTime}
              {session.endTime ? ` - ${session.endTime}` : ""}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {session.isActive && (
            <Link href={`/session/${sessionId}`}>
              <Button variant="outline" data-testid="button-go-live">
                Go to Live View
              </Button>
            </Link>
          )}
          <Button onClick={downloadCsv} data-testid="button-export-csv">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatCard icon={<Users className="h-4 w-4" />} label="Total" value={stats.total} />
        <StatCard icon={<CheckCircle className="h-4 w-4" />} label="Present" value={stats.present} color="green" />
        <StatCard icon={<XCircle className="h-4 w-4" />} label="Absent" value={stats.absent} color="red" />
        <StatCard icon={<Clock className="h-4 w-4" />} label="Late" value={stats.late} color="orange" />
        <StatCard icon={<AlertTriangle className="h-4 w-4" />} label="Excused" value={stats.excused} color="blue" />
      </div>

      {/* Attendance percentage bar */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Attendance Rate</span>
            <span className="text-sm font-bold text-primary">
              {stats.total > 0 ? Math.round(((stats.present + stats.late) / stats.total) * 100) : 0}%
            </span>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden flex">
            <div
              className="bg-green-500 transition-all"
              style={{ width: `${stats.total > 0 ? (stats.present / stats.total) * 100 : 0}%` }}
            />
            <div
              className="bg-orange-400 transition-all"
              style={{ width: `${stats.total > 0 ? (stats.late / stats.total) * 100 : 0}%` }}
            />
            <div
              className="bg-blue-400 transition-all"
              style={{ width: `${stats.total > 0 ? (stats.excused / stats.total) * 100 : 0}%` }}
            />
          </div>
          <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-green-500" /> Present</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-400" /> Late</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-blue-400" /> Excused</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-muted-foreground/30" /> Absent</span>
          </div>
        </CardContent>
      </Card>

      {/* Records table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Roll No.</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Time</TableHead>
                <TableHead className="w-36">Change Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.map((r: any, i: number) => (
                <TableRow key={r.studentId}>
                  <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                  <TableCell className="font-mono text-sm">{r.rollNumber}</TableCell>
                  <TableCell className="text-sm">{r.name}</TableCell>
                  <TableCell>
                    <StatusBadge status={r.status} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {r.markedAt ? new Date(r.markedAt).toLocaleTimeString() : "-"}
                  </TableCell>
                  <TableCell>
                    {r.recordId && (
                      <Select
                        value={r.status}
                        onValueChange={(value) => updateStatus.mutate({ recordId: r.recordId, status: value })}
                      >
                        <SelectTrigger className="h-8 text-xs w-28" data-testid={`select-status-${r.studentId}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="present">Present</SelectItem>
                          <SelectItem value="absent">Absent</SelectItem>
                          <SelectItem value="late">Late</SelectItem>
                          <SelectItem value="excused">Excused</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    present: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    absent: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    late: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    excused: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    pending: "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[status] || styles.pending}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color?: string }) {
  const colors: Record<string, string> = {
    green: "text-green-600 dark:text-green-400",
    red: "text-red-600 dark:text-red-400",
    orange: "text-orange-600 dark:text-orange-400",
    blue: "text-blue-600 dark:text-blue-400",
  };
  return (
    <Card>
      <CardContent className="py-3 px-4 flex items-center gap-2">
        <span className={color ? colors[color] : "text-muted-foreground"}>{icon}</span>
        <div>
          <p className={`text-lg font-bold ${color ? colors[color] : ""}`}>{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
