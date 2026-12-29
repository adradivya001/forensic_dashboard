"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Inbox,
  Loader2,
  Mail,
  X,
  Send,
  Building2,
  Phone,
  Calendar,
} from "lucide-react";
import { CaseInquiry, CaseStatus } from "@/types/forensics";
import { useToast } from "@/components/ToastProvider";
import { ConfirmDialog } from "@/components/ConfirmDialog";

const STATUS_LABELS: Record<CaseStatus, string> = {
  new: "New",
  in_review: "In Review",
  closed: "Closed",
};

const STATUS_STYLES: Record<CaseStatus, string> = {
  new: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  in_review: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  closed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

export default function CasesPage() {
  const { showToast } = useToast();
  const [cases, setCases] = useState<CaseInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | CaseStatus>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Reply modal state
  const [replyTarget, setReplyTarget] = useState<CaseInquiry | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);
  const [sendingReply, setSendingReply] = useState(false);

  async function fetchCases() {
    setLoading(true);
    try {
      const res = await fetch("/api/proxy/cases", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load cases");
      setCases(Array.isArray(data) ? data : data.cases || []);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load case inquiries",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCases();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredCases = useMemo(() => {
    if (filter === "all") return cases;
    return cases.filter((c) => c.status === filter);
  }, [cases, filter]);

  async function handleStatusChange(id: string, status: CaseStatus) {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/proxy/cases", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");
      setCases((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status } : c))
      );
      showToast(`Case status updated to ${STATUS_LABELS[status]}.`, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to update status",
        "error"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function openReplyModal(inquiry: CaseInquiry) {
    setReplyTarget(inquiry);
    setSubject(`Re: Your Forensic Case Inquiry (${inquiry.discipline})`);
    setMessage("");
  }

  function handleReplyFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setConfirmSendOpen(true);
  }

  async function handleSendReply() {
    if (!replyTarget) return;
    setSendingReply(true);
    try {
      const res = await fetch("/api/proxy/cases/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caseId: replyTarget.id,
          email: replyTarget.email,
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send email");

      showToast(`Email sent to ${replyTarget.email}.`, "success");
      setConfirmSendOpen(false);
      setReplyTarget(null);
      setSubject("");
      setMessage("");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to send email reply",
        "error"
      );
    } finally {
      setSendingReply(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Case Inquiries</h1>
          <p className="text-sm text-slate-400 mt-1">
            Review submitted forensic inquiries, update status, and reply via email.
          </p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "new", "in_review", "closed"] as const).map((tab) => {
          const count =
            tab === "all"
              ? cases.length
              : cases.filter((c) => c.status === tab).length;
          const active = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors border ${
                active
                  ? "bg-sky-500/15 text-sky-300 border-sky-500/40"
                  : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
            >
              {tab === "all" ? "All" : STATUS_LABELS[tab]} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 p-12">
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <Inbox className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-300 font-medium">No case inquiries found</p>
          <p className="text-sm text-slate-500 mt-1">
            {filter === "all"
              ? "Submitted inquiries will appear here."
              : `No inquiries with status "${STATUS_LABELS[filter]}".`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCases.map((inquiry) => (
            <div
              key={inquiry.id}
              className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-lg font-semibold text-white">
                      {inquiry.fullName}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        STATUS_STYLES[inquiry.status] || STATUS_STYLES.new
                      }`}
                    >
                      {STATUS_LABELS[inquiry.status] || inquiry.status}
                    </span>
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      {inquiry.discipline}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 pt-1">
                    {inquiry.organization && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5" />
                        {inquiry.organization}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {inquiry.email}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5" />
                      {inquiry.phone}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(inquiry.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    value={inquiry.status}
                    disabled={updatingId === inquiry.id}
                    onChange={(e) =>
                      handleStatusChange(
                        inquiry.id,
                        e.target.value as CaseStatus
                      )
                    }
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-sky-500 focus:outline-none disabled:opacity-50"
                  >
                    <option value="new">New</option>
                    <option value="in_review">In Review</option>
                    <option value="closed">Closed</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => openReplyModal(inquiry)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 transition-colors"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Reply to Customer
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-3.5 text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                {inquiry.summary}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reply to Customer Modal */}
      {replyTarget && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-white">
                  Reply to {replyTarget.fullName}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  To: {replyTarget.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleReplyFormSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">
                  Message *
                </label>
                <textarea
                  required
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your response to the customer..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
                >
                  <Send className="h-4 w-4" />
                  Send Email
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmSendOpen}
        title="Send Customer Email"
        description={`Send this email to ${replyTarget?.email}? This will deliver the message directly via Nodemailer.`}
        confirmLabel="Send Email"
        variant="primary"
        loading={sendingReply}
        onConfirm={handleSendReply}
        onCancel={() => setConfirmSendOpen(false)}
      />
    </div>
  );
}
