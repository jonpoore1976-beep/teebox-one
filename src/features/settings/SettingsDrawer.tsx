import React, { useState } from 'react';
import {
  AlertTriangle,
  Database,
  FileSpreadsheet,
  LogOut,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { InstallGuideModal } from '../../components/InstallAppBanner';
import { useTeeBox } from '../../store/TeeBoxContext';

const SAMPLE_CSV = `name,region,suburb,postcode,access_type,courses
Cobram Barooga Golf Club,Central Victoria & Murray,Barooga,3644,Public,Old Course|West Course
Portland Golf Club,Western & Grampians,Portland,3305,Semi-Private,18-Hole Coastal Course
Wodonga Golf Club,Central Victoria & Murray,Wodonga,3690,Public,18-Hole Championship Course`;

const SAMPLE_JSON = JSON.stringify(
  [
    {
      name: 'Mansfield Golf Club',
      region: 'Central Victoria & Murray',
      suburb: 'Mansfield',
      postcode: '3722',
      access_type: 'Public',
      courses: [{ name: '18-Hole Alpine View Course', holes: 18, par: 72, lengthMetres: 6035 }],
    },
    {
      name: 'Warragul South Links',
      region: 'Gippsland',
      suburb: 'Warragul',
      postcode: '3820',
      access_type: 'Semi-Private',
      courses: [{ name: '9-Hole Executive Course', holes: 9, par: 35, lengthMetres: 2790 }],
    },
  ],
  null,
  2
);

export const SettingsDrawer: React.FC = () => {
  const {
    appMode,
    authEmail,
    enterSandboxMode,
    exitSandboxToLive,
    signOut,
    deleteMyAccount,
    state,
    settingsOpen,
    setSettingsOpen,
    resetDemoData,
    clearDemoData,
    bulkImportClubs,
  } = useTeeBox();

  const [importText, setImportText] = useState('');
  const [importResult, setImportResult] = useState<{
    added: number;
    skipped: number;
    errors: string[];
  } | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmDeleteAccountOpen, setConfirmDeleteAccountOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);

  if (!settingsOpen) return null;

  const handleImport = () => {
    const res = bulkImportClubs(importText);
    setImportResult(res);
    if (res.added > 0) setImportText('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImportText(String(reader.result ?? ''));
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E8E4] bg-[#164234] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-[#D4A359]" />
            <div>
              <h2 className="text-sm font-extrabold">TeeBox Pilot Settings & Data</h2>
              <p className="text-[11px] text-white/80">
                Victorian Directory Importer & Demo Controls
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            className="rounded-lg p-1 text-white/80 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Pilot Stats Summary */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-2.5">
              <div className="font-mono-num text-base font-extrabold text-[#164234]">
                {state.clubs.length}
              </div>
              <div className="text-[10px] font-bold uppercase text-[#5A6B6E]">VIC Clubs</div>
            </div>
            <div className="rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-2.5">
              <div className="font-mono-num text-base font-extrabold text-[#164234]">
                {state.clubs.reduce((acc, c) => acc + c.courses.length, 0)}
              </div>
              <div className="text-[10px] font-bold uppercase text-[#5A6B6E]">Courses</div>
            </div>
            <div className="rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] p-2.5">
              <div className="font-mono-num text-base font-extrabold text-[#164234]">
                {state.posts.length}
              </div>
              <div className="text-[10px] font-bold uppercase text-[#5A6B6E]">Feed Posts</div>
            </div>
          </div>

          {/* 0. Account Mode & App Store Privacy / Deletion Controls */}
          <section className="space-y-2.5 rounded-2xl border border-[#E2E8E4] bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4.5 w-4.5 text-[#164234]" />
                <h3 className="text-xs font-extrabold text-[#1E292B]">
                  {appMode === 'live' ? 'Live Account (teebox.one)' : 'Interactive Demo Sandbox'}
                </h3>
              </div>
              <span className="rounded-full bg-[#EDF4F1] px-2 py-0.5 text-[10px] font-bold text-[#164234]">
                {appMode === 'live' ? 'Production' : 'Sandbox'}
              </span>
            </div>

            {appMode === 'live' ? (
              <div className="space-y-2">
                {authEmail && (
                  <p className="text-[11px] text-[#5A6B6E]">
                    Signed in as <strong className="text-[#1E292B]">{authEmail}</strong>
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      enterSandboxMode();
                      setSettingsOpen(false);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D4A359]/60 bg-[#FBF6EC] py-2 text-xs font-bold text-[#164234] hover:bg-[#F3E5C5]"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Demo Sandbox
                  </button>
                  <button
                    type="button"
                    onClick={signOut}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8E4] bg-[#F7F8F6] py-2 text-xs font-bold text-[#1E292B] hover:bg-[#EDF4F1]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccountOpen(true)}
                  className="flex w-full items-center justify-between rounded-xl border border-red-200 bg-red-50/60 px-3.5 py-2.5 text-left text-xs font-bold text-red-700 hover:bg-red-50"
                >
                  <span>Permanently Delete My Account</span>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  exitSandboxToLive();
                  setSettingsOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-xl border border-[#164234]/25 bg-[#EDF4F1] px-3.5 py-2.5 text-left text-xs font-bold text-[#164234] hover:bg-[#DFECE6]"
              >
                <span>Switch to Live Sign-In (Email Code)</span>
                <LogOut className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setInstallGuideOpen(true)}
              className="flex w-full items-center justify-between rounded-xl border border-[#D4A359]/50 bg-[#FBF6EC] px-3.5 py-2.5 text-left text-xs font-bold text-[#164234] hover:bg-[#F3E5C5]"
            >
              <span>Add TeeBox App to Home Screen</span>
              <Smartphone className="h-4 w-4 text-[#D4A359]" />
            </button>
          </section>

          {/* 1. Bulk Import Victorian Clubs (JSON/CSV) */}
          <section className="space-y-3 rounded-2xl border border-[#E2E8E4] bg-[#FAFBF9] p-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4.5 w-4.5 text-[#164234]" />
              <div>
                <h3 className="text-xs font-extrabold text-[#1E292B]">
                  Bulk Import Victorian Clubs (JSON / CSV)
                </h3>
                <p className="text-[11px] text-[#5A6B6E]">
                  Expand cleanly up to all ~390 Victorian venues with automatic duplicate detection.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setImportText(SAMPLE_CSV)}
                className="rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1 text-[11px] font-bold text-[#164234] hover:bg-[#EDF4F1]"
              >
                Load Sample CSV
              </button>
              <button
                type="button"
                onClick={() => setImportText(SAMPLE_JSON)}
                className="rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1 text-[11px] font-bold text-[#164234] hover:bg-[#EDF4F1]"
              >
                Load Sample JSON
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E2E8E4] bg-white px-2.5 py-1 text-[11px] font-bold text-[#5A6B6E] hover:bg-[#EDF4F1] hover:text-[#164234]">
                <Upload className="h-3 w-3" />
                Upload File
                <input
                  type="file"
                  accept=".csv,.json,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              rows={5}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste JSON array or CSV rows: name,region,suburb,postcode,access_type,courses"
              className="font-mono-num w-full rounded-xl border border-[#E2E8E4] bg-white p-2.5 text-[11px] focus:border-[#164234] focus:outline-none"
            />

            <button
              type="button"
              onClick={handleImport}
              disabled={!importText.trim()}
              className="w-full rounded-xl bg-[#164234] py-2 text-xs font-bold text-white hover:bg-[#1F5947] disabled:opacity-45"
            >
              Import & Deduplicate Clubs
            </button>

            {importResult && (
              <div className="rounded-xl border border-[#E2E8E4] bg-white p-3 text-xs">
                <div className="font-bold text-[#164234]">
                  Import Summary: +{importResult.added} added · {importResult.skipped} duplicates
                  skipped
                </div>
                {importResult.errors.length > 0 && (
                  <ul className="mt-1 list-disc pl-4 text-[11px] text-red-600">
                    {importResult.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* 2. Demo Data Controls */}
          <section className="space-y-3 rounded-2xl border border-[#E2E8E4] bg-white p-4">
            <div className="flex items-center gap-2">
              <Database className="h-4.5 w-4.5 text-[#164234]" />
              <h3 className="text-xs font-extrabold text-[#1E292B]">Demo Data Management</h3>
            </div>

            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setSettingsOpen(false);
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[#164234]/25 bg-[#EDF4F1] px-4 py-3 text-left transition-colors hover:bg-[#DFECE6]"
            >
              <div>
                <div className="text-xs font-extrabold text-[#164234]">Reset Demo Data</div>
                <div className="text-[11px] text-[#5A6B6E]">
                  Restores all golfers, coaches, Club Hubs, Victorian courses, feed & roll-calls.
                </div>
              </div>
              <RotateCcw className="h-4 w-4 shrink-0 text-[#164234]" />
            </button>

            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="flex w-full items-center justify-between rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-left transition-colors hover:bg-red-50"
            >
              <div>
                <div className="text-xs font-extrabold text-red-800">
                  Clear All Demo Data (Clean Slate)
                </div>
                <div className="text-[11px] text-red-700/80">
                  Wipes seeded posts, groups & messages while keeping your profile + Victorian
                  Club Directory.
                </div>
              </div>
              <Trash2 className="h-4 w-4 shrink-0 text-red-600" />
            </button>
          </section>

          {/* Pending Requests Log */}
          {(state.missingClubRequests.length > 0 || state.claimClubRequests.length > 0) && (
            <section className="space-y-2 rounded-2xl border border-[#E2E8E4] bg-[#FAFBF9] p-4">
              <h3 className="text-xs font-extrabold text-[#1E292B]">Submitted Directory Queue</h3>
              {state.missingClubRequests.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-[#E2E8E4] bg-white p-2 text-[11px]"
                >
                  <span className="font-bold text-[#164234]">Missing Club:</span> {r.clubName} (
                  {r.suburb}, {r.state})
                </div>
              ))}
              {state.claimClubRequests.map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-[#D4A359]/40 bg-[#FBF6EC] p-2 text-[11px]"
                >
                  <span className="font-bold text-[#8A6021]">Club Hub Claim:</span> {r.contactName}{' '}
                  ({r.email})
                </div>
              ))}
            </section>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Clean Slate */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-sm font-extrabold">Clear All Demo Data?</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#5A6B6E]">
              This will wipe seeded golfers, feed posts, playing groups, and messages for clean live
              testing. Your active profile and the full Victorian Club & Course directory
              will be preserved.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="rounded-xl border border-[#E2E8E4] px-3.5 py-2 text-xs font-bold text-[#5A6B6E]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearDemoData();
                  setConfirmClearOpen(false);
                  setSettingsOpen(false);
                }}
                className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Yes, Start Clean Slate
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Confirmation Modal for Permanent Account Deletion (App Store Guideline 5.1.1v) */}
      {confirmDeleteAccountOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#E2E8E4] bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-sm font-extrabold">Permanently Delete Account?</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#5A6B6E]">
              This permanently removes your TeeBox account, Living Golf Resume, GolfLink ID, posts,
              and messages from our Sydney database. This action cannot be undone.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAccountOpen(false)}
                className="rounded-xl border border-[#E2E8E4] px-3.5 py-2 text-xs font-bold text-[#5A6B6E]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmDeleteAccountOpen(false);
                  await deleteMyAccount();
                }}
                className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
      <InstallGuideModal
        open={installGuideOpen}
        onClose={() => setInstallGuideOpen(false)}
      />
    </div>
  );
};
