import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, PlayCircle, AlertCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";

export default function StartSession() {
  const params = useParams<{ batchId: string }>();
  const batchId = parseInt(params.batchId!);
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const now = new Date();
  const dateStr = now.toISOString().split("T")[0];
  const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

  const [form, setForm] = useState({
    subject: "",
    date: dateStr,
    startTime: timeStr,
    sessionPin: String(Math.floor(1000 + Math.random() * 9000)),
  });

  const { data: batch } = useQuery<any>({
    queryKey: ["/api/batches", batchId],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/batches");
      const batches = await res.json();
      return batches.find((b: any) => b.id === batchId);
    },
  });

  const { data: activeSession } = useQuery<any>({
    queryKey: ["/api/sessions/active", batchId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/sessions/active/${batchId}`);
      return res.json();
    },
  });

  const startSession = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/sessions", {
        ...form,
        batchId,
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      navigate(`/session/${data.id}`);
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  if (activeSession) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <h2 className="text-xl font-bold">Start Session</h2>
        </div>
        <Card>
          <CardContent className="py-8 text-center space-y-4">
            <AlertCircle className="h-10 w-10 mx-auto text-orange-500" />
            <p className="font-medium">There's already an active session for this batch</p>
            <p className="text-sm text-muted-foreground">
              Subject: {activeSession.subject} &middot; Started at {activeSession.startTime}
            </p>
            <Link href={`/session/${activeSession.id}`}>
              <Button data-testid="button-go-to-session">Go to Active Session</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h2 className="text-xl font-bold text-foreground">Start Attendance Session</h2>
          <p className="text-sm text-muted-foreground">{batch?.name}</p>
        </div>
      </div>

      <Card className="max-w-md">
        <CardHeader>
          <CardTitle className="text-base">Session Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Subject / Topic</Label>
            <Input
              placeholder="e.g. Physiology Lecture 5"
              value={form.subject}
              onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}
              data-testid="input-subject"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Date</Label>
              <Input
                type="date"
                value={form.date}
                onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                data-testid="input-date"
              />
            </div>
            <div>
              <Label>Start Time</Label>
              <Input
                type="time"
                value={form.startTime}
                onChange={e => setForm(p => ({ ...p, startTime: e.target.value }))}
                data-testid="input-time"
              />
            </div>
          </div>
          <div>
            <Label>Session PIN (announce this verbally in class)</Label>
            <div className="flex items-center gap-2">
              <Input
                value={form.sessionPin}
                onChange={e => setForm(p => ({ ...p, sessionPin: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                className="font-mono text-lg font-bold tracking-widest text-center"
                maxLength={4}
                data-testid="input-session-pin"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => setForm(p => ({ ...p, sessionPin: String(Math.floor(1000 + Math.random() * 9000)) }))}
                data-testid="button-regenerate-pin"
              >
                Regenerate
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Students will need this PIN along with the QR code to mark attendance.
              This prevents students outside the room from marking via a shared screenshot.
            </p>
          </div>

          <Button
            className="w-full"
            size="lg"
            onClick={() => startSession.mutate()}
            disabled={!form.subject || !form.sessionPin || form.sessionPin.length < 4 || startSession.isPending}
            data-testid="button-start-session"
          >
            <PlayCircle className="h-5 w-5 mr-2" />
            {startSession.isPending ? "Starting..." : "Start Session"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
