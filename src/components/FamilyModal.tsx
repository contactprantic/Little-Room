import React, { useState } from 'react';
import { Check, Home, MailPlus, Trash2, UserCheck, Users } from 'lucide-react';
import type {
  HomeDoc,
  HomeInvite,
  HomeMember,
  UserHomeRef,
} from '../types/inventory';
import { ModalShell } from './InventoryModals';

interface FamilyModalProps {
  currentUserUid: string;
  activeHome: HomeDoc;
  homeRefs: UserHomeRef[];
  members: HomeMember[];
  outgoingInvites: HomeInvite[];
  incomingInvites: HomeInvite[];
  isSaving: boolean;
  onClose: () => void;
  onSwitchHome: (homeId: string) => Promise<void>;
  onCreateHome: (name: string, includeSample: boolean) => Promise<void>;
  onRenameHome: (name: string) => Promise<void>;
  onSendInvite: (email: string) => Promise<void>;
  onRevokeInvite: (inviteId: string) => Promise<void>;
  onAcceptInvite: (invite: HomeInvite) => Promise<void>;
  onRemoveMember: (memberUid: string) => Promise<void>;
  onLeaveHome: () => Promise<void>;
}

export const FamilyModal: React.FC<FamilyModalProps> = ({
  currentUserUid,
  activeHome,
  homeRefs,
  members,
  outgoingInvites,
  incomingInvites,
  isSaving,
  onClose,
  onSwitchHome,
  onCreateHome,
  onRenameHome,
  onSendInvite,
  onRevokeInvite,
  onAcceptInvite,
  onRemoveMember,
  onLeaveHome,
}) => {
  const isOwner = activeHome.ownerId === currentUserUid;
  const [inviteEmail, setInviteEmail] = useState('');
  const [homeNameInput, setHomeNameInput] = useState(activeHome.name);
  const [newHomeName, setNewHomeName] = useState('');
  const [showNewHome, setShowNewHome] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingOutgoing = outgoingInvites.filter(
    (inv) => inv.homeId === activeHome.id && inv.status === 'pending',
  );

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await onSendInvite(inviteEmail);
      setInviteEmail('');
      setFeedback('Invitation sent. When they sign in with that Google email, they can join this home.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send invite.');
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    try {
      await onRenameHome(homeNameInput);
      setFeedback('Home name updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not rename home.');
    }
  };

  const handleCreateHomeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHomeName.trim()) return;
    setError(null);
    try {
      await onCreateHome(newHomeName.trim(), false);
      setNewHomeName('');
      setShowNewHome(false);
      setFeedback('New home created.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create home.');
    }
  };

  return (
    <ModalShell
      title="Family & Shared Homes"
      subtitle="Only approved family members can see or edit this home."
      onClose={onClose}
    >
      <div className="space-y-6">
        {/* Incoming Family Invites */}
        {incomingInvites.length > 0 && (
          <div className="rounded-2xl p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2.5">
            <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
              Pending invitations for you
            </div>
            {incomingInvites.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 bg-white dark:bg-[#1C2233] rounded-xl p-3 border border-emerald-200 dark:border-emerald-800/60"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{inv.homeName}</div>
                  <div className="text-xs text-[#6B6257] dark:text-[#A5AEC2]">
                    Invited by {inv.invitedByName}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => onAcceptInvite(inv)}
                  className="px-3.5 py-2 rounded-xl bg-[#2E6B5E] text-white text-xs font-medium hover:bg-[#25574C] shrink-0 min-h-[38px] cursor-pointer"
                >
                  Join Home
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Switch / Create Homes */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5E554B] dark:text-[#C5CDE0]">
              Your homes
            </span>
            <button
              type="button"
              onClick={() => setShowNewHome((v) => !v)}
              className="text-xs font-medium text-[#2E6B5E] dark:text-amber-300 hover:underline cursor-pointer"
            >
              {showNewHome ? 'Cancel' : '+ Create another home'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {homeRefs.map((ref) => {
              const active = ref.homeId === activeHome.id;
              return (
                <button
                  key={ref.homeId}
                  type="button"
                  onClick={() => onSwitchHome(ref.homeId)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-left transition-colors min-h-[44px] cursor-pointer ${
                    active
                      ? 'bg-[#2E6B5E] text-white border-[#2E6B5E]'
                      : 'bg-[#FAF6EE] dark:bg-[#232B40] border-[#E4DBCD] dark:border-[#343F5E]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Home className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-medium truncate">{ref.name}</span>
                  </div>
                  <span className="text-[11px] opacity-80 shrink-0">
                    {ref.role === 'owner' ? 'Owner' : 'Member'}
                  </span>
                </button>
              );
            })}
          </div>

          {showNewHome && (
            <form onSubmit={handleCreateHomeSubmit} className="flex gap-2 pt-1">
              <input
                type="text"
                value={newHomeName}
                onChange={(e) => setNewHomeName(e.target.value)}
                placeholder="e.g. Grandma's House"
                maxLength={80}
                className="flex-1 h-10 px-3 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm"
              />
              <button
                type="submit"
                disabled={isSaving || !newHomeName.trim()}
                className="h-10 px-4 rounded-xl bg-[#2E6B5E] text-white text-xs font-medium cursor-pointer"
              >
                Create
              </button>
            </form>
          )}
        </div>

        {/* Rename Active Home (Owner only) */}
        {isOwner && (
          <form onSubmit={handleRenameSubmit} className="space-y-2">
            <label className="block text-xs font-semibold text-[#5E554B] dark:text-[#C5CDE0]">
              Home name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={homeNameInput}
                onChange={(e) => setHomeNameInput(e.target.value)}
                maxLength={80}
                className="flex-1 h-10 px-3 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm"
              />
              <button
                type="submit"
                disabled={isSaving || homeNameInput.trim() === activeHome.name}
                className="h-10 px-4 rounded-xl bg-[#F5EFE4] dark:bg-[#252E45] text-xs font-medium hover:bg-[#EAE1D0] dark:hover:bg-[#313B57] disabled:opacity-50 cursor-pointer inline-flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
          </form>
        )}

        {/* Approved Family Members */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5E554B] dark:text-[#C5CDE0]">
            <Users className="w-4 h-4" />
            <span>Approved members ({members.length})</span>
          </div>
          <div className="divide-y divide-[#EFE8DC] dark:divide-[#283148] rounded-2xl border border-[#E4DBCD] dark:border-[#2B344D] bg-[#FAF6EE] dark:bg-[#171D2B]">
            {members.map((m) => (
              <div key={m.uid} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <UserCheck className="w-4 h-4 text-[#2E6B5E] dark:text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {m.displayName}
                      {m.uid === currentUserUid && (
                        <span className="ml-1.5 text-xs text-[#7B7165] dark:text-[#9AA3B8]">
                          (You)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#7B7165] dark:text-[#9AA3B8]">
                      {m.role === 'owner' ? 'Home Owner' : 'Family Member'}
                    </div>
                  </div>
                </div>
                {isOwner && m.uid !== currentUserUid && (
                  <button
                    type="button"
                    onClick={() => onRemoveMember(m.uid)}
                    className="text-xs font-medium text-rose-700 dark:text-rose-300 hover:underline px-2 py-1 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
                {!isOwner && m.uid === currentUserUid && (
                  <button
                    type="button"
                    onClick={onLeaveHome}
                    className="text-xs font-medium text-rose-700 dark:text-rose-300 hover:underline px-2 py-1 cursor-pointer"
                  >
                    Leave
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Invite Family Member (Owner only) */}
        {isOwner && (
          <div className="space-y-3 pt-1">
            <form onSubmit={handleInviteSubmit} className="space-y-2">
              <label className="block text-xs font-semibold text-[#5E554B] dark:text-[#C5CDE0]">
                Invite a family member by Google email
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="partner@gmail.com"
                  maxLength={254}
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm"
                />
                <button
                  type="submit"
                  disabled={isSaving || !inviteEmail.trim()}
                  className="h-11 px-4 rounded-xl bg-[#2E6B5E] text-white text-xs font-medium hover:bg-[#25574C] disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <MailPlus className="w-4 h-4" />
                  Invite
                </button>
              </div>
            </form>

            {pendingOutgoing.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs text-[#6B6257] dark:text-[#A5AEC2]">
                  Waiting for acceptance
                </div>
                {pendingOutgoing.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAF6EE] dark:bg-[#171D2B] border border-[#E4DBCD] dark:border-[#2B344D] text-xs"
                  >
                    <span className="truncate">{inv.invitedEmail}</span>
                    <button
                      type="button"
                      onClick={() => onRevokeInvite(inv.id)}
                      aria-label={`Revoke invite for ${inv.invitedEmail}`}
                      className="text-rose-700 dark:text-rose-300 inline-flex items-center gap-1 hover:underline shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {feedback && (
          <p className="text-xs text-emerald-700 dark:text-emerald-300">{feedback}</p>
        )}
        {error && <p className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}
      </div>
    </ModalShell>
  );
};
