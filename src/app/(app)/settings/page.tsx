"use client";

import { useState } from "react";
import {
  Radio,
  Save,
  Settings2,
  Shield,
  Sliders,
  Sparkles,
  Volume2
} from "lucide-react";
import { useToast } from "@/components/toast";

type SettingsTab = "general" | "gateways" | "media" | "team";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Operator Lead" | "Operations Support";
  status: "ACTIVE" | "PENDING";
  twoFactor: boolean;
  lastLogin: string;
}

const MOCK_ADMINS: AdminUser[] = [
  {
    id: "usr_01",
    name: "Oluwaseun Adeyemi",
    email: "o.adeyemi@telemagicgroup.com",
    role: "Super Admin",
    status: "ACTIVE",
    twoFactor: true,
    lastLogin: "2026-11-22T18:40:00Z"
  },
  {
    id: "usr_02",
    name: "Ibrahim Musa",
    email: "i.musa@telemagicgroup.com",
    role: "Operator Lead",
    status: "ACTIVE",
    twoFactor: true,
    lastLogin: "2026-11-22T14:15:00Z"
  },
  {
    id: "usr_03",
    name: "Ngozi Okafor",
    email: "n.okafor@telemagicgroup.com",
    role: "Operations Support",
    status: "ACTIVE",
    twoFactor: false,
    lastLogin: "2026-11-21T09:30:00Z"
  }
];

const mono = "font-mono";
const card =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";

const control =
  "h-10 rounded-md border border-slate-200 bg-slate-50/80 text-sm text-slate-700 outline-none transition-all duration-200 " +
  "hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-indigo-500 dark:focus:bg-white/[0.05]";

export default function SettingsPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [saving, setSaving] = useState(false);

  // Form State
  const [platformName, setPlatformName] = useState("SmartVoice Suite Production");
  const [festiveMode, setFestiveMode] = useState(true);
  const [defaultTenant, setDefaultTenant] = useState("TELEMAGIC");
  const [ussdShortcode, setUssdShortcode] = useState("*410#");
  const [sdpTimeoutSec, setSdpTimeoutSec] = useState("8");
  const [waWebhookVerifyToken, setWaWebhookVerifyToken] = useState("sv_waba_festive_2026_secret_key");
  const [audioFormat, setAudioFormat] = useState("PCM_WAV_16KHZ");
  const [maxAudioDuration, setMaxAudioDuration] = useState("30");
  const [sftpHost, setSftpHost] = useState("sftp.operator-cms.telemagicgroup.com");

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast({
        variant: "success",
        title: "Settings saved",
        description: "Platform configuration has been synchronized across cluster nodes."
      });
    }, 600);
  };

  const tabs: { id: SettingsTab; label: string; icon: typeof Settings2 }[] = [
    { id: "general", label: "General & Launch", icon: Sliders },
    { id: "gateways", label: "Gateways & Integrations", icon: Radio },
    { id: "media", label: "Media & Synthesis", icon: Volume2 },
    { id: "team", label: "Admin RBAC & Access", icon: Shield }
  ];

  return (
    <div className="relative min-h-full">
      {/* Atmosphere Glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[520px] w-[520px] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18),transparent_65%)]" />
        <div className="absolute right-0 top-32 h-[450px] w-[450px] bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.04),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.08),transparent_65%)]" />
      </div>

      <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`text-[10px] uppercase tracking-[0.28em] text-slate-400 dark:text-slate-500 ${mono}`}>
              System Configuration
            </p>
            <h2 className="mt-2 text-[26px] font-light tracking-tight text-slate-900 dark:text-white">
              Platform <span className="text-indigo-600 dark:text-indigo-400">Settings</span>
            </h2>
            <p className="mt-1 text-[14px] font-light text-slate-500 dark:text-slate-400">
              Manage core operating parameters, gateway bindings, and security access controls (TEN-FR-004/006).
            </p>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </header>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 dark:border-white/[0.08]">
          <nav className="-mb-px flex gap-6" aria-label="Tabs">
            {tabs.map((tab) => {
              const TabIcon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 border-b-2 py-3 text-xs font-medium transition-colors ${
                    active
                      ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                      : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  <TabIcon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab 1: General & Launch */}
        {activeTab === "general" && (
          <div className="space-y-6">
            <div className={`p-6 ${card}`}>
              <h3 className="text-base font-medium text-slate-900 dark:text-white">Launch Baseline & Environment</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Core identity and delivery constraints per FRD Delivery Principle.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Platform Cluster Name
                  </label>
                  <input
                    type="text"
                    value={platformName}
                    onChange={(e) => setPlatformName(e.target.value)}
                    className={`${control} mt-1.5 w-full px-3.5`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Default Platform Tenant
                  </label>
                  <input
                    type="text"
                    value={defaultTenant}
                    onChange={(e) => setDefaultTenant(e.target.value)}
                    className={`${control} mt-1.5 w-full px-3.5 ${mono}`}
                  />
                </div>
              </div>

              {/* Festive Launch Toggle */}
              <div className="mt-6 flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-500/20 dark:bg-indigo-500/5">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Festive Period Launch Mode (MVP)
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Enforces strict 4-week delivery scope: prioritizes operator charging correctness, SMS handoffs, and media ingestion reliability.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFestiveMode(!festiveMode)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                    festiveMode ? "bg-indigo-600" : "bg-slate-200 dark:bg-white/[0.1]"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                      festiveMode ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Gateways & Integrations */}
        {activeTab === "gateways" && (
          <div className="space-y-6">
            <div className={`p-6 ${card}`}>
              <h3 className="text-base font-medium text-slate-900 dark:text-white">Operator Channel Integrations (§8)</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                USSD discovery codes, SDP ParlayX charging timeouts, and WhatsApp Cloud webhook settings.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    USSD Discovery Entry Short Code (Proposed)
                  </label>
                  <input
                    type="text"
                    value={ussdShortcode}
                    onChange={(e) => setUssdShortcode(e.target.value)}
                    className={`${control} mt-1.5 w-full px-3.5 ${mono}`}
                  />
                  <p className="mt-1 text-[11px] text-slate-400">Default product discovery entry point subject to operator approval.</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    SDP ParlayX Timeout Threshold (Seconds)
                  </label>
                  <input
                    type="number"
                    value={sdpTimeoutSec}
                    onChange={(e) => setSdpTimeoutSec(e.target.value)}
                    className={`${control} mt-1.5 w-full px-3.5 ${mono}`}
                  />
                  <p className="mt-1 text-[11px] text-slate-400">Threshold before treating transaction outcome as unknown/pending (BR-009).</p>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    WhatsApp Inbound Webhook Verification Secret
                  </label>
                  <input
                    type="password"
                    value={waWebhookVerifyToken}
                    onChange={(e) => setWaWebhookVerifyToken(e.target.value)}
                    className={`${control} mt-1.5 w-full px-3.5 ${mono}`}
                  />
                  <p className="mt-1 text-[11px] text-slate-400">Used by CONV-FR-001 to verify inbound webhook authenticity before processing.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Media & Synthesis Engine */}
        {activeTab === "media" && (
          <div className="space-y-6">
            <div className={`p-6 ${card}`}>
              <h3 className="text-base font-medium text-slate-900 dark:text-white">Media Pipeline & CMS Ingestion Constraints (§5.3)</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Technical validation profile for generated Linear PCM WAV caller tunes.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Audio Format & Sample Rate
                  </label>
                  <select
                    value={audioFormat}
                    onChange={(e) => setAudioFormat(e.target.value)}
                    className={`${control} mt-1.5 w-full px-3.5`}
                  >
                    <option value="PCM_WAV_16KHZ">Linear PCM WAV — 16 kHz Mono (Operator Spec)</option>
                    <option value="PCM_WAV_8KHZ">Linear PCM WAV — 8 kHz Mono (Legacy Spec)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Maximum Audio Duration (Seconds)
                  </label>
                  <input
                    type="number"
                    value={maxAudioDuration}
                    onChange={(e) => setMaxAudioDuration(e.target.value)}
                    className={`${control} mt-1.5 w-full px-3.5 ${mono}`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Operator CMS Secure SFTP Ingestion Host
                  </label>
                  <input
                    type="text"
                    value={sftpHost}
                    onChange={(e) => setSftpHost(e.target.value)}
                    className={`${control} mt-1.5 w-full px-3.5 ${mono}`}
                  />
                  <p className="mt-1 text-[11px] text-slate-400">Destination for generated audio assets and metadata_ingest.xml (MED-FR-004/005).</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Team & RBAC */}
        {activeTab === "team" && (
          <div className="space-y-6">
            <div className={`p-6 ${card}`}>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-white/[0.06]">
                <div>
                  <h3 className="text-base font-medium text-slate-900 dark:text-white">Platform Administrators & Access</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Manage role-based permissions and two-factor authentication (Security NFR).
                  </p>
                </div>
              </div>

              <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800/50">
                {MOCK_ADMINS.map((admin) => (
                  <div key={admin.id} className="flex items-center justify-between py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-xs font-semibold text-indigo-600 dark:bg-white/[0.05] dark:text-indigo-400">
                        {admin.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-900 dark:text-white">{admin.name}</p>
                        <p className={`text-[11px] text-slate-400 ${mono}`}>{admin.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700 dark:bg-white/[0.05] dark:text-slate-300">
                        {admin.role}
                      </span>
                      <span className={`inline-flex items-center gap-1 text-xs ${admin.twoFactor ? "text-teal-600 dark:text-teal-400" : "text-amber-500"}`}>
                        <Shield className="h-3.5 w-3.5" />
                        {admin.twoFactor ? "2FA Active" : "2FA Off"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
