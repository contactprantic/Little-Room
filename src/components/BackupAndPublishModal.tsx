import React, { useRef, useState } from 'react';
import { Download, Globe, Sparkles, Upload } from 'lucide-react';
import { buildHomeBackupBundle } from '../services/homeService';
import type {
  FurnitureDoc,
  HomeBackupBundle,
  HomeDoc,
  InventoryItemDoc,
  PhotoAssetDoc,
  RoomDoc,
} from '../types/inventory';
import { ModalShell } from './InventoryModals';

interface BackupAndPublishModalProps {
  activeHome: HomeDoc;
  rooms: RoomDoc[];
  furniture: FurnitureDoc[];
  items: InventoryItemDoc[];
  photos: PhotoAssetDoc[];
  hasSampleItems: boolean;
  isGuestPreview: boolean;
  isBusy: boolean;
  onClose: () => void;
  onImportBackup: (bundle: HomeBackupBundle) => Promise<void>;
  onRequestClearSamples: () => void;
}

export const BackupAndPublishModal: React.FC<BackupAndPublishModalProps> = ({
  activeHome,
  rooms,
  furniture,
  items,
  photos,
  hasSampleItems,
  isGuestPreview,
  isBusy,
  onClose,
  onImportBackup,
  onRequestClearSamples,
}) => {
  const [tab, setTab] = useState<'backup' | 'publish'>('backup');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const bundle = buildHomeBackupBundle(activeHome.name, rooms, furniture, items, photos);
    const json = JSON.stringify(bundle, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = activeHome.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'little-home';
    a.href = url;
    a.download = `${slug}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Backup file downloaded.');
    setErrorMsg(null);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as HomeBackupBundle;
      await onImportBackup(parsed);
      setStatusMsg('Backup imported into your home.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not read backup file.');
    }
  };

  return (
    <ModalShell
      title="Backup & Web Publishing"
      subtitle="Save a copy of your home inventory or learn how to share the app."
      onClose={onClose}
    >
      <div className="space-y-5">
        <div className="flex gap-1 p-1 rounded-xl bg-[#F4EFE4] dark:bg-[#171D2B]">
          <button
            type="button"
            onClick={() => setTab('backup')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              tab === 'backup'
                ? 'bg-white dark:bg-[#252E45] text-[#231F1C] dark:text-[#F4EFE6] shadow-xs'
                : 'text-[#6B6257] dark:text-[#A5AEC2]'
            }`}
          >
            Backup & Sample Data
          </button>
          <button
            type="button"
            onClick={() => setTab('publish')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              tab === 'publish'
                ? 'bg-white dark:bg-[#252E45] text-[#231F1C] dark:text-[#F4EFE6] shadow-xs'
                : 'text-[#6B6257] dark:text-[#A5AEC2]'
            }`}
          >
            How to Publish
          </button>
        </div>

        {tab === 'backup' ? (
          <div className="space-y-4">
            <div className="rounded-2xl p-4 bg-[#FAF6EE] dark:bg-[#171D2B] border border-[#E4DBCD] dark:border-[#2B344D] space-y-3">
              <div className="text-sm font-semibold">Export or restore your inventory</div>
              <p className="text-xs text-[#6B6257] dark:text-[#A5AEC2] leading-relaxed">
                Download a backup file containing all your rooms, furniture, drawers, items, and uploaded photos. You can import a backup file anytime to restore or duplicate items into a home.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E6B5E] text-white text-xs font-medium hover:bg-[#25574C] min-h-[42px] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Backup (.json)
                </button>

                {!isGuestPreview && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#252E45] border border-[#DDD3C3] dark:border-[#343F5E] text-xs font-medium hover:bg-[#F5EFE4] dark:hover:bg-[#2E3954] min-h-[42px] cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      Import Backup
                    </button>
                  </>
                )}
              </div>
            </div>

            {hasSampleItems && !isGuestPreview && (
              <div className="rounded-2xl p-4 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
                  <Sparkles className="w-4 h-4" />
                  <span>Sample house items</span>
                </div>
                <p className="text-xs text-amber-900/80 dark:text-amber-200/80 leading-relaxed">
                  Items marked &ldquo;Sample&rdquo; (like the demo Cleaning Kit and Pen Drive) help you explore the house. Remove them anytime once you start adding your own belongings.
                </p>
                <button
                  type="button"
                  onClick={onRequestClearSamples}
                  className="px-4 py-2 rounded-xl bg-white dark:bg-[#1C2233] border border-amber-300 dark:border-amber-700 text-xs font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/60 min-h-[40px] cursor-pointer"
                >
                  Remove Sample Items
                </button>
              </div>
            )}

            {statusMsg && (
              <p className="text-xs text-emerald-700 dark:text-emerald-300">{statusMsg}</p>
            )}
            {errorMsg && (
              <p className="text-xs text-rose-700 dark:text-rose-300">{errorMsg}</p>
            )}
          </div>
        ) : (
          <div className="space-y-3 text-sm text-[#4C443B] dark:text-[#C5CDE0] leading-relaxed">
            <div className="flex items-center gap-2 font-semibold text-[#231F1C] dark:text-[#F4EFE6]">
              <Globe className="w-4 h-4 text-[#2E6B5E] dark:text-amber-300" />
              <span>Publishing Little Home without code or a terminal</span>
            </div>
            <ol className="list-decimal pl-5 space-y-2 text-xs leading-relaxed">
              <li>
                <strong>Deploy from Google AI Studio:</strong> Click the <strong>Share</strong> or <strong>Deploy App</strong> button in the top-right corner of Google AI Studio to publish Little Home to a live web address on Cloud Run.
              </li>
              <li>
                <strong>Allow your live web address for Google Sign-In:</strong> If you publish to a new web address and Google Sign-In asks to authorize the domain, open the Firebase Console → <em>Authentication → Settings → Authorized domains</em> and paste the published web address.
              </li>
              <li>
                <strong>Invite your family:</strong> Open the published link on your phone or computer, sign in with Google, open <strong>Family</strong> in Little Home, and enter each family member&rsquo;s Gmail address. Only people you invite can open your house.
              </li>
              <li>
                <strong>Add to your phone home screen:</strong> On iPhone (Safari → Share → <em>Add to Home Screen</em>) or Android (Chrome → Menu → <em>Add to Home screen</em>), Little Home opens like a cozy phone app.
              </li>
            </ol>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
