import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { QrCode, StopCircle, Users, CheckCircle, XCircle, Clock, RefreshCw } from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";

// We'll generate QR codes using a public API
function getQrCodeUrl(data: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(data)}&bgcolor=ffffff&color=000000&margin=10`;
}

export default function LiveSession() {
  const params = useParams<{ id: string }>();
  const sessionId = parseInt(params.id!);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [qrData, setQrData] = useState<{ qrToken: string; tokenExpiry: number } | null>(null);
  const [countdown, setCountdown] = useState(45);
  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch session records
  const { data: reportData, isLoading } = useQuery<any>({
    queryKey: ["/api/records", sessionId],
    refetchInterval: 5000, // Refresh every 5 seconds to show new check-ins
  });

  const session = reportData?.session;
  const isActive = session?.isActive;

  // Fetch and auto-refresh QR token
  const fetchQr = useCallback(async () => {
    try {
      const res = await apiRequest("GET", `/api/sessions/${sessionId}/qr`);
      const data = await res.json();
      setQrData(data);
      const remaining = Math.max(0, Math.ceil((data.tokenExpiry - Date.now()) / 1000));
      setCountdown(remaining);
    } catch (e) {
      console.error("Failed to fetch QR:", e);
    }
  }, [sessionId]);

  useEffect(() => {
    if (!isActive) return;
    fetchQr();
    
    // Refresh QR every 40 seconds (token lasts 45)
    refreshTimerRef.current = setInterval(() => {
      fetchQr();
    }, 40000);

    return () => {
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
    };
  }, [isActive, fetchQr]);

  // Countdown timer
  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          fetchQr(); // Auto-refresh when countdown hits 0
          return 45;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isActive, fetchQr]);

  const closeSession = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/sessions/${sessionId}/close`);
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/records", sessionId] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Session closed", description: `${data.absentMarked} students marked absent` });
    },
  });

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading session...</div>;
  }

  if (!session) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Session not found</div>;
  }

  // Build QR content: URL that students scan
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const checkinUrl = qrData ? `${baseUrl}/#/checkin/${qrData.qrToken}?sid=${sessionId}` : "";

  const stats = reportData?.stats;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground" data-testid="text-session-title">
            {session.subject}
          </h2>
          <p className="text-sm text-muted-foreground">
            {reportData?.batch?.name} &middot; {session.date} &middot; {session.startTime}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isActive && (
            <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 animate-pulse">
              LIVE
            </Badge>
          )}
          {isActive ? (
            <Button
              variant="destructive"
              onClick={() => {
                if (confirm("Close this session? Remaining students will be marked absent.")) {
                  closeSession.mutate();
                }
              }}
              disabled={closeSession.isPending}
              data-testid="button-close-session"
            >
              <StopCircle className="h-4 w-4 mr-2" />
              {closeSession.isPending ? "Closing..." : "End Session"}
            </Button>
          ) : (
            <Link href={`/report/${sessionId}`}>
              <Button variant="outline" data-testid="button-view-report">View Full Report</Button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* QR Code Display - Large */}
        <div className="lg:col-span-1">
          {isActive && qrData ? (
            <Card className="sticky top-6">
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-sm font-medium">Scan to Mark Attendance</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center space-y-4">
                <div className="relative bg-white p-3 rounded-xl shadow-sm">
                  <img
                    src={getQrCodeUrl(checkinUrl)}
                    alt="Attendance QR Code"
                    className="w-56 h-56"
                    crossOrigin="anonymous"
                    data-testid="img-qr-code"
                  />
                </div>

                {/* Countdown bar */}
                <div className="w-full space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <RefreshCw className="h-3 w-3" />
                      Auto-refreshes
                    </span>
                    <span className={countdown < 10 ? "text-orange-500 font-medium" : ""}>{countdown}s</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-1000"
                      style={{ width: `${(countdown / 45) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Session PIN display */}
                <div className="w-full border border-dashed border-primary/30 rounded-lg p-3 text-center bg-primary/5">
                  <p className="text-xs text-muted-foreground mb-1">Session PIN (announce verbally)</p>
                  <p className="text-3xl font-bold font-mono tracking-widest text-primary" data-testid="text-session-pin">
                    {session.sessionPin}
                  </p>
                </div>

                <p className="text-xs text-muted-foreground text-center leading-relaxed">
                  Display this QR on the projector. Students scan it with their phone camera, 
                  enter their Roll No., personal PIN, and the session PIN shown above.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                <QrCode className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p>Session has ended</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Live attendance list */}
        <div className="lg:col-span-2 space-y-4">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MiniStat icon={<Users className="h-4 w-4" />} label="Total" value={stats?.total || 0} />
            <MiniStat icon={<CheckCircle className="h-4 w-4" />} label="Present" value={stats?.present || 0} color="green" />
            <MiniStat icon={<XCircle className="h-4 w-4" />} label="Absent" value={stats?.absent || 0} color="red" />
            <MiniStat icon={<Clock className="h-4 w-4" />} label={isActive ? "Pending" : "Late"} value={isActive ? (stats?.pending || 0) : (stats?.late || 0)} color="orange" />
          </div>

          {/* Student list */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Roll</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reportData?.records?.map((r: any, i: number) => (
                    <TableRow key={r.studentId} className={r.status === "present" ? "bg-green-50/50 dark:bg-green-950/10" : ""}>
                      <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                      <TableCell className="font-mono text-sm">{r.rollNumber}</TableCell>
                      <TableCell className="text-sm">{r.name}</TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {r.markedAt ? new Date(r.markedAt).toLocaleTimeString() : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </div>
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

function MiniStat({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color?: string }) {
  const colors: Record<string, string> = {
    green: "text-green-600 dark:text-green-400",
    red: "text-red-600 dark:text-red-400",
    orange: "text-orange-600 dark:text-orange-400",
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
