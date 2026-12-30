import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "@/store/useStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Check, X, Eye, ShieldCheck, Clock, RefreshCw } from "lucide-react";

interface AccessRequestItem {
  id: string;
  applicantName: string;
  applicantEmail: string;
  turfName: string;
  contactNumber: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | string;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  turf?: { id: string; name: string; location?: string };
  reviewedBy?: { id: string; name: string; email: string } | null;
}

export function AccessRequestsSection() {
  const navigate = useNavigate();
  const { logout, showToast } = useStore();
  const [requests, setRequests] = useState<AccessRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("ALL");
  const [selectedRequest, setSelectedRequest] = useState<AccessRequestItem | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const getHeaders = (): Record<string, string> => {
    const token = localStorage.getItem("admin_token");
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  };

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/access-requests", {
        headers: getHeaders(),
      });
      if (res.status === 401 || res.status === 403) {
        logout();
        navigate("/login", { replace: true });
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setRequests(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error("Failed to fetch access requests:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleDecision = async (id: string, action: "approve" | "reject", note?: string) => {
    setProcessingId(id);
    try {
      const res = await fetch(`http://localhost:5000/api/access-requests/${id}/${action}`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({ reviewNote: note?.trim() || undefined }),
      });

      if (res.status === 401 || res.status === 403) {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || "Unauthorized action");
        if (res.status === 401) {
          logout();
          navigate("/login", { replace: true });
        }
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data.error || `Failed to ${action} request`);
        return;
      }

      setRequests((prev) =>
        prev.map((item) => (item.id === id ? data.request : item))
      );
      setSelectedRequest(null);
      setReviewNote("");
      showToast(action === "approve" ? "Access request approved." : "Access request rejected.");
    } catch (error) {
      console.error(`Failed to ${action} access request:`, error);
      showToast(`Failed to ${action} request.`);
    } finally {
      setProcessingId(null);
    }
  };

  const pendingCount = requests.filter((r) => r.status === "PENDING").length;
  const filteredRequests = requests.filter((r) =>
    statusFilter === "ALL" ? true : r.status === statusFilter
  );

  return (
    <Card className="shadow-soft">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <CardTitle>Access Requests</CardTitle>
            {pendingCount > 0 && (
              <Badge variant="destructive" className="text-xs">
                {pendingCount} Pending
              </Badge>
            )}
          </div>
          <CardDescription>
            Review and approve or reject turf owner admin access requests.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["ALL", "PENDING", "APPROVED", "REJECTED"] as const).map((tab) => (
            <Button
              key={tab}
              size="sm"
              variant={statusFilter === tab ? "default" : "outline"}
              onClick={() => setStatusFilter(tab)}
            >
              {tab === "ALL" ? "All" : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={fetchRequests} title="Refresh">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            Loading access requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground border rounded-lg bg-zinc-50">
            No access requests found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-2">Applicant</th>
                  <th className="py-3 px-2">Turf</th>
                  <th className="py-3 px-2">Contact</th>
                  <th className="py-3 px-2">Reason</th>
                  <th className="py-3 px-2">Submitted</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredRequests.map((req) => (
                  <tr
                    key={req.id}
                    className={req.status === "PENDING" ? "bg-amber-50/40" : "hover:bg-zinc-50/60"}
                  >
                    <td className="py-3 px-2">
                      <div className="font-semibold">{req.applicantName}</div>
                      <div className="text-xs text-muted-foreground">{req.applicantEmail}</div>
                    </td>
                    <td className="py-3 px-2 font-medium">{req.turf?.name || req.turfName}</td>
                    <td className="py-3 px-2 text-muted-foreground">{req.contactNumber}</td>
                    <td className="py-3 px-2 max-w-[220px] truncate text-muted-foreground" title={req.reason}>
                      {req.reason}
                    </td>
                    <td className="py-3 px-2 text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-2">
                      <Badge
                        variant={
                          req.status === "APPROVED"
                            ? "default"
                            : req.status === "REJECTED"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {req.status === "PENDING" && <Clock className="h-3 w-3 mr-1" />}
                        {req.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedRequest(req);
                            setReviewNote(req.reviewNote || "");
                          }}
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Details
                        </Button>
                        {req.status === "PENDING" && (
                          <>
                            <Button
                              size="sm"
                              disabled={processingId === req.id}
                              onClick={() => handleDecision(req.id, "approve")}
                            >
                              <Check className="h-3.5 w-3.5 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={processingId === req.id}
                              onClick={() => handleDecision(req.id, "reject")}
                            >
                              <X className="h-3.5 w-3.5 mr-1" />
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <Modal
        isOpen={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        title="Access Request Details"
        description="Review the applicant's details before approving or rejecting."
      >
        {selectedRequest && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-zinc-50 p-4 rounded-lg border">
              <div>
                <p className="text-xs text-muted-foreground">Applicant Name</p>
                <p className="font-semibold">{selectedRequest.applicantName}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-semibold break-all">{selectedRequest.applicantEmail}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Turf Name</p>
                <p className="font-semibold">{selectedRequest.turf?.name || selectedRequest.turfName}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Contact Number</p>
                <p className="font-semibold">{selectedRequest.contactNumber}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <p className="font-semibold">{selectedRequest.status}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Submitted At</p>
                <p className="font-semibold">{new Date(selectedRequest.createdAt).toLocaleString()}</p>
              </div>
            </div>

            <div>
              <p className="text-xs text-muted-foreground mb-1">Reason for Requesting Access</p>
              <p className="p-3 rounded-lg border bg-white">{selectedRequest.reason}</p>
            </div>

            {selectedRequest.status === "PENDING" ? (
              <div className="space-y-3 pt-2">
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Review Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Add an optional note for the applicant..."
                    className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="destructive"
                    disabled={processingId === selectedRequest.id}
                    onClick={() => handleDecision(selectedRequest.id, "reject", reviewNote)}
                  >
                    <X className="h-4 w-4 mr-1" />
                    Reject
                  </Button>
                  <Button
                    disabled={processingId === selectedRequest.id}
                    onClick={() => handleDecision(selectedRequest.id, "approve", reviewNote)}
                  >
                    <Check className="h-4 w-4 mr-1" />
                    Approve Access
                  </Button>
                </div>
              </div>
            ) : (
              selectedRequest.reviewedBy && (
                <div className="text-xs text-muted-foreground border-t pt-3">
                  Reviewed by {selectedRequest.reviewedBy.name} ({selectedRequest.reviewedBy.email})
                  {selectedRequest.reviewedAt ? ` on ${new Date(selectedRequest.reviewedAt).toLocaleString()}` : ""}
                  {selectedRequest.reviewNote ? ` — Note: ${selectedRequest.reviewNote}` : ""}
                </div>
              )
            )}
          </div>
        )}
      </Modal>
    </Card>
  );
}
