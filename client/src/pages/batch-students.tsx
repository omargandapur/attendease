import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Upload, Download, Trash2, Eye, EyeOff, FileSpreadsheet } from "lucide-react";
import { useState } from "react";

export default function BatchStudents() {
  const params = useParams<{ id: string }>();
  const batchId = parseInt(params.id!);
  const { toast } = useToast();
  const [showPins, setShowPins] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [singleStudent, setSingleStudent] = useState({ rollNumber: "", name: "" });
  const [bulkText, setBulkText] = useState("");

  const { data: batch } = useQuery<any>({ queryKey: ["/api/batches", batchId], queryFn: async () => {
    const res = await apiRequest("GET", `/api/batches`);
    const batches = await res.json();
    return batches.find((b: any) => b.id === batchId);
  }});

  const { data: students = [], isLoading } = useQuery<any[]>({ queryKey: ["/api/students", batchId], queryFn: async () => {
    const res = await apiRequest("GET", `/api/students?batchId=${batchId}`);
    return res.json();
  }});

  const { data: sessions = [] } = useQuery<any[]>({ queryKey: ["/api/sessions", batchId], queryFn: async () => {
    const res = await apiRequest("GET", `/api/sessions?batchId=${batchId}`);
    return res.json();
  }});

  const addStudent = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/students", { ...singleStudent, batchId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students", batchId] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setSingleStudent({ rollNumber: "", name: "" });
      toast({ title: "Student added" });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const bulkAdd = useMutation({
    mutationFn: async () => {
      const lines = bulkText.trim().split("\n").filter(l => l.trim());
      const studentList = lines.map(line => {
        const parts = line.split(/[,\t]+/).map(p => p.trim());
        return { rollNumber: parts[0], name: parts.slice(1).join(" ") || parts[0] };
      }).filter(s => s.rollNumber);
      
      const res = await apiRequest("POST", "/api/students/bulk", { students: studentList, batchId });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/students", batchId] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      setBulkText("");
      setAddDialogOpen(false);
      toast({ title: `${data.added} students added`, description: data.errors.length ? `${data.errors.length} duplicates skipped` : undefined });
    },
    onError: (e: any) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteStudent = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/students/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/students", batchId] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: "Student removed" });
    },
  });

  const downloadPins = () => {
    window.open(`/api/students/pins/${batchId}`, "_blank");
  };

  const downloadSummary = () => {
    window.open(`/api/export/summary/${batchId}`, "_blank");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-foreground" data-testid="text-batch-title">{batch?.name || "Batch"}</h2>
          <p className="text-sm text-muted-foreground">Session: {batch?.session} &middot; {students.length} students</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={downloadSummary} data-testid="button-export-summary">
            <FileSpreadsheet className="h-3.5 w-3.5 mr-1.5" />
            Export Summary
          </Button>
          <Button variant="outline" size="sm" onClick={downloadPins} data-testid="button-download-pins">
            <Download className="h-3.5 w-3.5 mr-1.5" />
            PINs CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowPins(!showPins)} data-testid="button-toggle-pins">
            {showPins ? <EyeOff className="h-3.5 w-3.5 mr-1.5" /> : <Eye className="h-3.5 w-3.5 mr-1.5" />}
            {showPins ? "Hide PINs" : "Show PINs"}
          </Button>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-student">
                <Plus className="h-4 w-4 mr-2" />
                Add Students
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add Students to {batch?.name}</DialogTitle>
              </DialogHeader>
              <Tabs defaultValue="bulk">
                <TabsList className="w-full">
                  <TabsTrigger value="bulk" className="flex-1">Bulk Add</TabsTrigger>
                  <TabsTrigger value="single" className="flex-1">Single</TabsTrigger>
                </TabsList>
                <TabsContent value="bulk" className="space-y-4 mt-4">
                  <div>
                    <Label>Paste student list (one per line)</Label>
                    <p className="text-xs text-muted-foreground mb-2">
                      Format: RollNumber, Full Name (comma or tab separated)
                    </p>
                    <Textarea
                      rows={10}
                      placeholder={"001, Muhammad Ahmad\n002, Fatima Khan\n003, Ali Hassan"}
                      value={bulkText}
                      onChange={e => setBulkText(e.target.value)}
                      className="font-mono text-sm"
                      data-testid="input-bulk-students"
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => bulkAdd.mutate()}
                    disabled={!bulkText.trim() || bulkAdd.isPending}
                    data-testid="button-submit-bulk"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {bulkAdd.isPending ? "Adding..." : "Add All Students"}
                  </Button>
                </TabsContent>
                <TabsContent value="single" className="space-y-4 mt-4">
                  <div>
                    <Label>Roll Number</Label>
                    <Input
                      placeholder="e.g. 001"
                      value={singleStudent.rollNumber}
                      onChange={e => setSingleStudent(p => ({ ...p, rollNumber: e.target.value }))}
                      data-testid="input-single-roll"
                    />
                  </div>
                  <div>
                    <Label>Full Name</Label>
                    <Input
                      placeholder="e.g. Muhammad Ahmad"
                      value={singleStudent.name}
                      onChange={e => setSingleStudent(p => ({ ...p, name: e.target.value }))}
                      data-testid="input-single-name"
                    />
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => addStudent.mutate()}
                    disabled={!singleStudent.rollNumber || !singleStudent.name || addStudent.isPending}
                    data-testid="button-submit-single"
                  >
                    {addStudent.isPending ? "Adding..." : "Add Student"}
                  </Button>
                </TabsContent>
              </Tabs>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Past sessions */}
      {sessions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Past Sessions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {sessions.slice(0, 10).map((s: any) => (
                <Link key={s.id} href={`/report/${s.id}`}>
                  <Button variant="outline" size="sm" className="text-xs" data-testid={`button-session-${s.id}`}>
                    {s.subject} - {s.date}
                    {s.isActive && <span className="ml-1.5 h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse inline-block" />}
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Student table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading students...</div>
          ) : students.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <p>No students yet. Add students to get started.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">#</TableHead>
                  <TableHead>Roll No.</TableHead>
                  <TableHead>Name</TableHead>
                  {showPins && <TableHead>PIN</TableHead>}
                  <TableHead className="w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((student: any, i: number) => (
                  <TableRow key={student.id}>
                    <TableCell className="text-muted-foreground text-xs">{i + 1}</TableCell>
                    <TableCell className="font-mono text-sm" data-testid={`text-roll-${student.id}`}>{student.rollNumber}</TableCell>
                    <TableCell data-testid={`text-name-${student.id}`}>{student.name}</TableCell>
                    {showPins && (
                      <TableCell className="font-mono text-sm font-bold text-primary" data-testid={`text-pin-${student.id}`}>
                        {student.pin}
                      </TableCell>
                    )}
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive h-8 w-8"
                        onClick={() => deleteStudent.mutate(student.id)}
                        data-testid={`button-delete-student-${student.id}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
