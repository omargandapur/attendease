import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import { CheckCircle, XCircle, QrCode, Loader2 } from "lucide-react";

export default function StudentCheckin() {
  const params = useParams<{ token: string }>();
  const [location] = useLocation();
  
  // Parse query params from hash
  const hashPart = typeof window !== "undefined" ? window.location.hash : "";
  const queryStr = hashPart.split("?")[1] || "";
  const urlParams = new URLSearchParams(queryStr);

  const qrToken = params.token || "";
  const sessionId = urlParams.get("sid") || "";

  const [form, setForm] = useState({
    rollNumber: "",
    pin: "",
    sessionPin: "",
  });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [studentName, setStudentName] = useState("");

  const handleSubmit = async () => {
    if (!form.rollNumber || !form.pin || !qrToken || !sessionId) {
      setStatus("error");
      setMessage("Please fill all fields and scan a valid QR code");
      return;
    }

    setStatus("loading");
    try {
      // First verify the session PIN matches
      const sessionRes = await apiRequest("GET", `/api/sessions/${sessionId}`);
      const sessionData = await sessionRes.json();
      
      if (sessionData.sessionPin !== form.sessionPin) {
        setStatus("error");
        setMessage("Incorrect session PIN. Listen to the PIN announced by your teacher.");
        return;
      }

      const res = await apiRequest("POST", "/api/attend", {
        rollNumber: form.rollNumber.trim(),
        pin: form.pin.trim(),
        qrToken,
        sessionId: parseInt(sessionId),
      });
      const data = await res.json();
      setStatus("success");
      setMessage(data.message || "Attendance marked successfully!");
      setStudentName(data.record?.studentName || "");
    } catch (e: any) {
      setStatus("error");
      try {
        // apiRequest throws an error with the response body as message
        const msgStr = e.message || '';
        // Try to parse JSON from error message
        const jsonMatch = msgStr.match(/\{.*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          setMessage(parsed.error || parsed.message || msgStr);
        } else {
          setMessage(msgStr || "Failed to mark attendance. Please try again.");
        }
      } catch {
        setMessage(e.message || "Failed to mark attendance. Please try again.");
      }
    }
  };

  if (!qrToken || !sessionId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-muted/30 p-4">
        <Card className="w-full max-w-sm">
          <CardContent className="py-12 text-center space-y-4">
            <QrCode className="h-12 w-12 mx-auto text-muted-foreground" />
            <h2 className="text-lg font-bold">Scan QR Code</h2>
            <p className="text-sm text-muted-foreground">
              Open your phone camera and scan the QR code displayed in class to mark your attendance.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-50 to-background dark:from-green-950/20 dark:to-background p-4">
        <Card className="w-full max-w-sm">
          <CardContent className="py-12 text-center space-y-4">
            <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto">
              <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <h2 className="text-lg font-bold text-green-700 dark:text-green-400" data-testid="text-success">Attendance Marked</h2>
            <p className="text-sm text-muted-foreground">{message}</p>
            <p className="text-xs text-muted-foreground">You can close this page now.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-muted/30 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center pb-4">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
            <QrCode className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="text-lg">Mark Attendance</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">Enter your details to confirm your presence</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === "error" && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30">
              <XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
              <p className="text-sm text-red-700 dark:text-red-400" data-testid="text-error">{message}</p>
            </div>
          )}

          <div>
            <Label>Roll Number</Label>
            <Input
              placeholder="Enter your roll number"
              value={form.rollNumber}
              onChange={e => setForm(p => ({ ...p, rollNumber: e.target.value }))}
              autoComplete="off"
              data-testid="input-checkin-roll"
            />
          </div>

          <div>
            <Label>Your Personal PIN</Label>
            <Input
              type="password"
              placeholder="4-digit PIN"
              maxLength={4}
              value={form.pin}
              onChange={e => setForm(p => ({ ...p, pin: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
              autoComplete="off"
              data-testid="input-checkin-pin"
            />
            <p className="text-xs text-muted-foreground mt-1">Your unique PIN assigned by the teacher</p>
          </div>

          <div>
            <Label>Session PIN</Label>
            <Input
              type="text"
              placeholder="4-digit PIN from teacher"
              maxLength={4}
              value={form.sessionPin}
              onChange={e => setForm(p => ({ ...p, sessionPin: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
              autoComplete="off"
              data-testid="input-session-pin"
            />
            <p className="text-xs text-muted-foreground mt-1">The PIN announced by the teacher in class</p>
          </div>

          <Button
            className="w-full"
            size="lg"
            onClick={handleSubmit}
            disabled={status === "loading" || !form.rollNumber || !form.pin || form.pin.length < 4 || !form.sessionPin || form.sessionPin.length < 4}
            data-testid="button-mark-attendance"
          >
            {status === "loading" ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              "Mark My Attendance"
            )}
          </Button>

          <div className="text-center">
            <p className="text-xs text-muted-foreground">
              Three-factor verification: QR Code + Personal PIN + Session PIN
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
