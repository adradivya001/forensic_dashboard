"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Loader2, FileText, X, Edit3 } from "lucide-react";
import { BlogArticle } from "@/types/forensics";
import { useToast } from "@/components/ToastProvider";
import { ConfirmDialog } from "@/components/ConfirmDialog";

const PRESET_CATEGORIES = [
  "Digital Forensics",
  "Document Examination",
  "Fingerprints",
  "Legal Standards",
];

const EMPTY_ARTICLE: Omit<BlogArticle, "id"> & { id: string } = {
  id: "",
  title: "",
  category: "Digital Forensics",
  author: "",
  date: new Date().toISOString().split("T")[0],
  readTime: "5 min read",
  driveId: "",
  summary: "",
};

export default function BlogPage() {
  const { showToast } = useToast();
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_ARTICLE);
  const [customCategory, setCustomCategory] = useState("");
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BlogArticle | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function fetchArticles() {
    setLoading(true);
    try {
      const res = await fetch("/api/proxy/articles", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load articles");
      setArticles(Array.isArray(data) ? data : data.articles || []);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load articles",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchArticles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_ARTICLE);
    setCustomCategory("");
    setShowCreateModal(true);
  }

  function openEditModal(article: BlogArticle) {
    setEditingId(article.id);
    const isPreset = PRESET_CATEGORIES.includes(article.category);
    setForm({
      id: article.id,
      title: article.title,
      category: isPreset ? article.category : "__custom__",
      author: article.author,
      date: article.date,
      readTime: article.readTime,
      driveId: article.driveId,
      summary: article.summary,
    });
    setCustomCategory(isPreset ? "" : article.category);
    setShowCreateModal(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const categoryValue =
        form.category === "__custom__"
          ? customCategory.trim() || "General"
          : form.category;

      const payload: Record<string, string> = {
        title: form.title.trim(),
        category: categoryValue,
        author: form.author.trim(),
        date: form.date.trim(),
        readTime: form.readTime.trim(),
        driveId: form.driveId.trim(),
        summary: form.summary.trim(),
      };
      if (editingId) {
        payload.id = editingId;
      } else if (form.id.trim()) {
        payload.id = form.id.trim();
      }

      const res = await fetch("/api/proxy/articles", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.error ||
            (editingId ? "Failed to update article" : "Failed to create article")
        );

      showToast(
        editingId ? "Article updated successfully." : "Article published successfully.",
        "success"
      );
      setShowCreateModal(false);
      setEditingId(null);
      setForm(EMPTY_ARTICLE);
      setCustomCategory("");
      await fetchArticles();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save article",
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
        `/api/proxy/articles?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete article");

      showToast(`Deleted "${deleteTarget.title}".`, "success");
      setDeleteTarget(null);
      await fetchArticles();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to delete article",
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
            Blog & Research Articles
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Publish and manage forensic research articles and PDF viewers.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Article
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 p-12">
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        </div>
      ) : articles.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <FileText className="h-10 w-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-300 font-medium">No articles found</p>
          <p className="text-sm text-slate-500 mt-1">
            Create your first research article to display on the website.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {articles.map((article) => (
            <div
              key={article.id}
              className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 text-xs font-medium text-sky-300">
                    {article.category}
                  </span>
                  <span className="text-xs text-slate-400">
                    {article.date} · {article.readTime}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    ID: {article.id}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-white">
                  {article.title}
                </h3>
                <p className="text-sm text-slate-300 line-clamp-2">
                  {article.summary}
                </p>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                  <span>Author: {article.author}</span>
                  <span>
                    Drive PDF:{" "}
                    {article.driveId.startsWith("http") ? (
                      <a
                        href={article.driveId}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-400 hover:text-sky-300 underline"
                      >
                        Open PDF
                      </a>
                    ) : (
                      <code className="text-slate-300 bg-slate-950 px-1.5 py-0.5 rounded">
                        {article.driveId}
                      </code>
                    )}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start">
                <button
                  type="button"
                  onClick={() => openEditModal(article)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-white hover:bg-slate-700 transition-colors"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(article)}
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

      {/* Create Article Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-white">
                {editingId ? "Edit Research Article" : "Create Research Article"}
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
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    placeholder="e.g., Chain of Custody in Digital Evidence"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  >
                    {PRESET_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__custom__">Custom Category...</option>
                  </select>
                </div>

                {form.category === "__custom__" && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">
                      Custom Category *
                    </label>
                    <input
                      type="text"
                      required
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      placeholder="Enter category name"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Author *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.author}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, author: e.target.value }))
                    }
                    placeholder="Dr. A. Kumar"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Date *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.date}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, date: e.target.value }))
                    }
                    placeholder="2026-12-29"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Read Time *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.readTime}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, readTime: e.target.value }))
                    }
                    placeholder="6 min read"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Google Drive PDF URL or File ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.driveId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, driveId: e.target.value }))
                    }
                    placeholder="https://drive.google.com/file/d/.../view?usp=sharing or 1AbC..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Article ID (optional)
                  </label>
                  <input
                    type="text"
                    value={form.id}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, id: e.target.value }))
                    }
                    placeholder="Auto-generated if omitted"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Summary *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={form.summary}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, summary: e.target.value }))
                    }
                    placeholder="Brief abstract of the research article..."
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
                      : "Publishing..."
                    : editingId
                    ? "Save Changes"
                    : "Publish Article"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Article"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Article"
        variant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
