"use client";

import React, { useEffect, useState } from "react";
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Edit3,
  Loader2,
  X,
  Trash2,
  Save,
  Briefcase,
} from "lucide-react";
import { ServiceDiscipline, ServiceSubItem } from "@/types/forensics";
import { useToast } from "@/components/ToastProvider";
import { ConfirmDialog } from "@/components/ConfirmDialog";

function createEmptyDiscipline(): ServiceDiscipline {
  return {
    id: `disc-${Date.now()}`,
    slug: "",
    pillLabel: "",
    title: "",
    homeTitle: "",
    subtitle: "",
    icon: "Shield",
    ctaLabel: "Request Consultation",
    items: [],
  };
}

function createEmptySubItem(): ServiceSubItem {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: "",
    description: "",
    homeTitle: "",
    homeDescription: "",
  };
}

export default function ServicesPage() {
  const { showToast } = useToast();
  const [services, setServices] = useState<ServiceDiscipline[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingOrder, setSavingOrder] = useState(false);

  // Modal state
  const [editing, setEditing] = useState<ServiceDiscipline | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [savingModal, setSavingModal] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<ServiceDiscipline | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  async function fetchServices() {
    setLoading(true);
    try {
      const res = await fetch("/api/proxy/services", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load services");
      setServices(Array.isArray(data) ? data : data.services || []);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load services",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchServices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function moveDiscipline(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= services.length) return;

    const reordered = [...services];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    setServices(reordered);

    setSavingOrder(true);
    try {
      const res = await fetch("/api/proxy/services", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ services: reordered }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save order");
      showToast("Service order updated.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save order",
        "error"
      );
      await fetchServices();
    } finally {
      setSavingOrder(false);
    }
  }

  function openNewModal() {
    setIsNew(true);
    setEditing(createEmptyDiscipline());
  }

  function openEditModal(discipline: ServiceDiscipline) {
    setIsNew(false);
    setEditing(JSON.parse(JSON.stringify(discipline)));
  }

  async function handleSaveModal(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingModal(true);

    try {
      const method = isNew ? "POST" : "PUT";
      const body = isNew
        ? editing
        : {
            services: services.map((s) =>
              s.id === editing.id ? editing : s
            ),
          };
      const res = await fetch("/api/proxy/services", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save service");

      showToast(
        isNew ? "Service discipline added." : "Service discipline updated.",
        "success"
      );
      setEditing(null);
      await fetchServices();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save service",
        "error"
      );
    } finally {
      setSavingModal(false);
    }
  }

  function addSubItem() {
    if (!editing) return;
    setEditing({
      ...editing,
      items: [...editing.items, createEmptySubItem()],
    });
  }

  function updateSubItem(
    idx: number,
    field: keyof ServiceSubItem,
    value: string
  ) {
    if (!editing) return;
    const next = [...editing.items];
    next[idx] = { ...next[idx], [field]: value };
    setEditing({ ...editing, items: next });
  }

  function removeSubItem(idx: number) {
    if (!editing) return;
    setEditing({
      ...editing,
      items: editing.items.filter((_, i) => i !== idx),
    });
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const remaining = services.filter((s) => s.id !== deleteTarget.id);
      const res = await fetch("/api/proxy/services", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ services: remaining }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete service");

      showToast(`Deleted "${deleteTarget.title}".`, "success");
      setDeleteTarget(null);
      await fetchServices();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete service",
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
          <h1 className="text-2xl font-bold text-white">
            Services & Disciplines
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage forensic disciplines, sub-services, and display order.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Discipline
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 p-12">
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        </div>
      ) : services.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <Briefcase className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-300 font-medium">No services found</p>
          <p className="text-sm text-slate-500 mt-1">
            Add your first forensic discipline to get started.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {services.map((disc, idx) => (
            <div
              key={disc.id}
              className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 text-xs font-medium text-sky-300">
                    {disc.pillLabel || disc.slug}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    /{disc.slug}
                  </span>
                  <span className="text-xs text-slate-400">
                    · {disc.items?.length || 0} sub-items
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-white">
                  {disc.title}
                </h3>
                <p className="text-sm text-slate-400 line-clamp-2">
                  {disc.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0 || savingOrder}
                  onClick={() => moveDiscipline(idx, -1)}
                  className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                  title="Move Up"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === services.length - 1 || savingOrder}
                  onClick={() => moveDiscipline(idx, 1)}
                  className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                  title="Move Down"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(disc)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(disc)}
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

      {/* Edit / Create Discipline Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-white">
                {isNew ? "Add Service Discipline" : `Edit: ${editing.title}`}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.id}
                    onChange={(e) =>
                      setEditing({ ...editing, id: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.slug}
                    onChange={(e) =>
                      setEditing({ ...editing, slug: e.target.value })
                    }
                    placeholder="digital-forensics"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Pill Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.pillLabel}
                    onChange={(e) =>
                      setEditing({ ...editing, pillLabel: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Icon *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.icon}
                    onChange={(e) =>
                      setEditing({ ...editing, icon: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) =>
                      setEditing({ ...editing, title: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Home Title (optional)
                  </label>
                  <input
                    type="text"
                    value={editing.homeTitle || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, homeTitle: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Subtitle *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={editing.subtitle}
                    onChange={(e) =>
                      setEditing({ ...editing, subtitle: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    CTA Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.ctaLabel}
                    onChange={(e) =>
                      setEditing({ ...editing, ctaLabel: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Sub-Items */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Sub-Items ({editing.items.length})
                  </h3>
                  <button
                    type="button"
                    onClick={addSubItem}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Sub-Item
                  </button>
                </div>

                {editing.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-slate-400">
                        #{idx + 1} · {item.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeSubItem(idx)}
                        className="text-red-400 hover:text-red-300"
                        title="Remove sub-item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Title *"
                        value={item.title}
                        onChange={(e) =>
                          updateSubItem(idx, "title", e.target.value)
                        }
                        className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-sky-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Home Title (optional)"
                        value={item.homeTitle || ""}
                        onChange={(e) =>
                          updateSubItem(idx, "homeTitle", e.target.value)
                        }
                        className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-sky-500 focus:outline-none"
                      />
                      <textarea
                        required
                        rows={2}
                        placeholder="Description *"
                        value={item.description}
                        onChange={(e) =>
                          updateSubItem(idx, "description", e.target.value)
                        }
                        className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-sky-500 focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        placeholder="Home Description (optional)"
                        value={item.homeDescription || ""}
                        onChange={(e) =>
                          updateSubItem(idx, "homeDescription", e.target.value)
                        }
                        className="sm:col-span-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white focus:border-sky-500 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingModal}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
                >
                  {savingModal ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {savingModal ? "Saving..." : "Save Discipline"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Service Discipline"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Service"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
