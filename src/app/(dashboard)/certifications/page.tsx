"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Loader2, Award, X, Edit3 } from "lucide-react";
import { Certification } from "@/types/forensics";
import { useToast } from "@/components/ToastProvider";
import { ConfirmDialog } from "@/components/ConfirmDialog";

const EMPTY_CERT: Omit<Certification, "id"> & { id: string } = {
  id: "",
  title: "",
  issuer: "",
  year: new Date().getFullYear().toString(),
  credentialId: "",
  description: "",
  driveId: "",
};

export default function CertificationsPage() {
  const { showToast } = useToast();
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_CERT);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Certification | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchCertifications() {
    setLoading(true);
    try {
      const res = await fetch("/api/proxy/certifications", {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.error || "Failed to load certifications");
      const rawList = Array.isArray(data) ? data : data.certifications || [];
      setCertifications(
        rawList.map((c: Record<string, unknown>) => ({
          id: String(c.id ?? ""),
          title: String(c.title ?? ""),
          issuer: String(c.issuer ?? ""),
          year: c.year ? String(c.year) : "",
          credentialId: String(c.credentialId ?? c.credential_id ?? ""),
          description: c.description ? String(c.description) : "",
          driveId: String(c.driveId ?? c.drive_id ?? ""),
        }))
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load certifications",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCertifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_CERT);
    setShowCreateModal(true);
  }

  function openEditModal(cert: Certification) {
    setEditingId(cert.id);
    setForm({
      id: cert.id,
      title: cert.title,
      issuer: cert.issuer,
      year: cert.year || "",
      credentialId: cert.credentialId || "",
      description: cert.description || "",
      driveId: cert.driveId || "",
    });
    setShowCreateModal(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const payload: Record<string, string> = {
        title: form.title.trim(),
        issuer: form.issuer.trim(),
      };
      if (editingId) {
        payload.id = editingId;
      } else if (form.id.trim()) {
        payload.id = form.id.trim();
      }
      if (form.year?.trim()) payload.year = form.year.trim();
      if (form.credentialId?.trim())
        payload.credentialId = form.credentialId.trim();
      if (form.description?.trim())
        payload.description = form.description.trim();
      if (form.driveId?.trim()) payload.driveId = form.driveId.trim();

      const res = await fetch("/api/proxy/certifications", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.error ||
            (editingId
              ? "Failed to update certification"
              : "Failed to add certification")
        );

      showToast(
        editingId
          ? "Certification updated successfully."
          : "Certification added successfully.",
        "success"
      );
      setShowCreateModal(false);
      setEditingId(null);
      setForm(EMPTY_CERT);
      await fetchCertifications();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save certification",
        "error"
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/proxy/certifications?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok)
        throw new Error(data.error || "Failed to delete certification");

      showToast(`Deleted "${deleteTarget.title}".`, "success");
      setDeleteTarget(null);
      await fetchCertifications();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete certification",
        "error"
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Certifications</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage laboratory accreditations, ISO standards, and forensic
            certifications.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Certification
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 p-12">
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        </div>
      ) : certifications.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <Award className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-300 font-medium">No certifications found</p>
          <p className="text-sm text-slate-500 mt-1">
            Add your first certification or accreditation to display on the
            website.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {certifications.map((cert) => (
            <div
              key={cert.id}
              className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 text-xs font-medium text-sky-300">
                    {cert.issuer}
                  </span>
                  {cert.year && (
                    <span className="text-xs text-slate-400">{cert.year}</span>
                  )}
                  {cert.credentialId && (
                    <span className="text-xs text-slate-400 font-mono">
                      Ref: {cert.credentialId}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-semibold text-white">
                  {cert.title}
                </h3>
                {cert.description && (
                  <p className="text-sm text-slate-300">{cert.description}</p>
                )}
                {cert.driveId && (
                  <p className="text-xs text-slate-400">
                    Drive PDF:{" "}
                    {cert.driveId.startsWith("http") ? (
                      <a
                        href={cert.driveId}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:text-sky-300 underline"
                      >
                        Open PDF
                      </a>
                    ) : (
                      <code className="text-slate-300 bg-slate-950 px-1.5 py-0.5 rounded">
                        {cert.driveId}
                      </code>
                    )}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start">
                <button
                  type="button"
                  onClick={() => openEditModal(cert)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700 transition-colors"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(cert)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-800/50 bg-red-950/40 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-900/50 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Certification Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? "Edit Certification" : "Add Certification"}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Certification Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    placeholder="e.g., ISO/IEC 17025:2017 Testing & Calibration"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Issuing Body *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.issuer}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, issuer: e.target.value }))
                    }
                    placeholder="e.g., NABL / ISO"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Year
                  </label>
                  <input
                    type="text"
                    value={form.year || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, year: e.target.value }))
                    }
                    placeholder="2026"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Credential / Certificate ID
                  </label>
                  <input
                    type="text"
                    value={form.credentialId || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, credentialId: e.target.value }))
                    }
                    placeholder="e.g., TC-12345"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Google Drive PDF URL or File ID (optional)
                  </label>
                  <input
                    type="text"
                    value={form.driveId || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, driveId: e.target.value }))
                    }
                    placeholder="https://drive.google.com/file/d/.../view?usp=sharing or 1AbC..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Description (optional)
                  </label>
                  <textarea
                    rows={3}
                    value={form.description || ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    placeholder="Scope of accreditation or certification details..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                >
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  {creating
                    ? editingId
                      ? "Saving..."
                      : "Adding..."
                    : editingId
                    ? "Save Changes"
                    : "Add Certification"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Certification"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Certification"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
