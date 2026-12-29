"use client";

import React, { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import { SiteSettings } from "@/types/forensics";
import { useToast } from "@/components/ToastProvider";

const EMPTY_SETTINGS: SiteSettings = {
  location: "",
  shortLocation: "",
  email: "",
  phone: "",
  whatsapp: "",
  whatsappMessage: "",
  hours: "",
  shortHours: "",
};

export default function SettingsPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<SiteSettings>(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function fetchSettings() {
    setLoading(true);
    try {
      const res = await fetch("/api/proxy/settings", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load settings");
      const raw = data.settings || data.data || data || {};
      setSettings({
        location: raw.location ?? "",
        shortLocation: raw.shortLocation ?? raw.short_location ?? "",
        email: raw.email ?? "",
        phone: raw.phone ?? "",
        whatsapp: raw.whatsapp ?? "",
        whatsappMessage: raw.whatsappMessage ?? raw.whatsapp_message ?? "",
        hours: raw.hours ?? "",
        shortHours: raw.shortHours ?? raw.short_hours ?? "",
      });
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load settings",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = Object.fromEntries(
      Object.entries(settings)
        .map(([key, value]) => [
          key,
          typeof value === "string" ? value.trim() : "",
        ])
        .filter(([, value]) => value !== "")
    );

    if (Object.keys(payload).length === 0) {
      showToast("Please enter at least one field to update.", "info");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/proxy/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");
      showToast("Site settings updated successfully.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save settings",
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  function updateField(field: keyof SiteSettings, value: string) {
    setSettings((prev) => ({ ...prev, [field]: value }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Site Settings</h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage laboratory address, contact details, and operating hours.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-slate-900/50 p-12">
          <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Full Laboratory Address (location)
              </label>
              <input
                type="text"
                value={settings.location}
                onChange={(e) => updateField("location", e.target.value)}
                placeholder="Ananthapur, Andhra Pradesh, India"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Short Address (shortLocation)
              </label>
              <input
                type="text"
                value={settings.shortLocation}
                onChange={(e) => updateField("shortLocation", e.target.value)}
                placeholder="Ananthapur, AP"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Contact Email (email)
              </label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="contact@a1forensics.com"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Phone Number (phone)
              </label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                WhatsApp Number (whatsapp)
              </label>
              <input
                type="text"
                value={settings.whatsapp}
                onChange={(e) => updateField("whatsapp", e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Full Operating Hours (hours)
              </label>
              <input
                type="text"
                value={settings.hours}
                onChange={(e) => updateField("hours", e.target.value)}
                placeholder="Mon - Sat: 9:00 AM - 6:00 PM"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Short Operating Hours (shortHours)
              </label>
              <input
                type="text"
                value={settings.shortHours}
                onChange={(e) => updateField("shortHours", e.target.value)}
                placeholder="Mon-Sat 9am-6pm"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                Default WhatsApp Message (whatsappMessage)
              </label>
              <textarea
                rows={3}
                value={settings.whatsappMessage || ""}
                onChange={(e) => updateField("whatsappMessage", e.target.value)}
                placeholder="Hello A1 Forensics, I would like to inquire about a forensic service."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-800">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50 transition-colors"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
