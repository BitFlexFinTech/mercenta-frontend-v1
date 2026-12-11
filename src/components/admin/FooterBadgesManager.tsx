import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { NoticeBanner, SectionCard } from '@/next/components/ConsoleCharts';
/* §P11(b) — the example company number in the placeholder is DERIVED from the owner. */
import { COMPANY_REGISTRATION } from '@/config/company';
import { InlineStatus, LoadingRows, SlideOverDrawer } from '@/next/components/ConsolePrimitives';
import { FooterBadgeArtwork, FooterTrustStrip } from '@/components/shared/FooterTrustStrip';
import {
  createFooterBadge,
  deleteFooterBadge,
  fetchAdminFooterBadges,
  reorderFooterBadges,
  updateFooterBadge,
  type FooterBadgeArtworkVariant,
  type FooterBadgeCategory,
  type FooterBadgeDto,
} from '@/lib/api/platformClient';

const ARTWORK_OPTIONS: { value: FooterBadgeArtworkVariant; label: string; category: FooterBadgeCategory }[] = [
  { value: 'enterprise_nation', label: 'Enterprise Nation (Vector Mark)', category: 'partner_logo' },
  { value: 'btn', label: 'Beverage Trade Network (Vector Mark)', category: 'partner_logo' },
  { value: 'sme_climate', label: 'SME Climate Hub (Vector Mark)', category: 'partner_logo' },
  { value: 'race_to_zero', label: 'UN Race to Zero (Vector Mark)', category: 'partner_logo' },
  { value: 'dhl_express', label: 'DHL Express (≥84px Brand-Safe)', category: 'partner_logo' },
  { value: 'companies_house', label: 'Companies House Crest', category: 'uk_compliance' },
  { value: 'hmrc_vat', label: 'HMRC VAT Crest', category: 'uk_compliance' },
  { value: 'hmrc_awrs', label: 'HMRC AWRS Crest', category: 'uk_compliance' },
  { value: 'custom', label: 'Custom SVG / Image URL', category: 'partner_logo' },
];

interface BadgeDraft {
  id: string | null;
  category: FooterBadgeCategory;
  artworkVariant: FooterBadgeArtworkVariant;
  title: string;
  detail: string;
  subLabel: string;
  statusPill: string;
  linkUrl: string;
  customArtworkUrl: string;
  enabled: boolean;
}

const EMPTY_DRAFT: BadgeDraft = {
  id: null,
  category: 'partner_logo',
  artworkVariant: 'custom',
  title: '',
  detail: '',
  subLabel: '',
  statusPill: '',
  linkUrl: '',
  customArtworkUrl: '',
  enabled: true,
};

export function FooterBadgesManager({ canMutate = true }: { canMutate?: boolean }) {
  const [badges, setBadges] = useState<FooterBadgeDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewSurface, setPreviewSurface] = useState<'light' | 'dark'>('light');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState<BadgeDraft>(EMPTY_DRAFT);
  const [savingDraft, setSavingDraft] = useState(false);

  const loadBadges = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminFooterBadges();
      setBadges(res.badges);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load footer badges.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBadges();
  }, [loadBadges]);

  const handleToggleEnabled = async (badge: FooterBadgeDto) => {
    if (!canMutate || busyId) return;
    setBusyId(badge.id);
    setError(null);
    setNotice(null);
    try {
      const res = await updateFooterBadge(badge.id, { enabled: !badge.enabled });
      setBadges(res.badges);
      setNotice(
        `${badge.title} is now ${!badge.enabled ? 'visible on the homepage footer' : 'hidden from the homepage footer'}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle badge visibility.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (!canMutate || busyId) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= badges.length) return;
    const nextOrder = [...badges];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);

    setBusyId(moved.id);
    setError(null);
    setNotice(null);
    try {
      const res = await reorderFooterBadges(nextOrder.map((b) => b.id));
      setBadges(res.badges);
      setNotice(`Moved "${moved.title}" to position #${targetIdx + 1}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder badges.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (badge: FooterBadgeDto) => {
    if (!canMutate || busyId) return;
    setBusyId(badge.id);
    setError(null);
    setNotice(null);
    try {
      const res = await deleteFooterBadge(badge.id);
      setBadges(res.badges);
      setConfirmDeleteId(null);
      setNotice(`Deleted "${badge.title}" from footer badges.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete badge.');
    } finally {
      setBusyId(null);
    }
  };

  const openCreateDrawer = () => {
    setDraft(EMPTY_DRAFT);
    setError(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (badge: FooterBadgeDto) => {
    setDraft({
      id: badge.id,
      category: badge.category,
      artworkVariant: badge.artworkVariant,
      title: badge.title,
      detail: badge.detail,
      subLabel: badge.subLabel ?? '',
      statusPill: badge.statusPill ?? '',
      linkUrl: badge.linkUrl ?? '',
      customArtworkUrl: badge.customArtworkUrl ?? '',
      enabled: badge.enabled,
    });
    setError(null);
    setDrawerOpen(true);
  };

  const handleArtworkFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 64_000) {
      setError('Uploaded logo file must be 64KB or smaller.');
      return;
    }

    if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setDraft((prev) => ({
          ...prev,
          artworkVariant: 'custom',
          customArtworkUrl: text,
        }));
      };
      reader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setDraft((prev) => ({
        ...prev,
        artworkVariant: 'custom',
        customArtworkUrl: dataUrl,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDraft = async () => {
    if (!canMutate || savingDraft) return;
    if (!draft.title.trim() || !draft.detail.trim()) {
      setError('Title and Label / Detail are required.');
      return;
    }
    setSavingDraft(true);
    setError(null);
    setNotice(null);
    try {
      if (draft.id) {
        const res = await updateFooterBadge(draft.id, {
          category: draft.category,
          artworkVariant: draft.artworkVariant,
          title: draft.title.trim(),
          detail: draft.detail.trim(),
          subLabel: draft.subLabel.trim() || null,
          statusPill: draft.statusPill.trim() || null,
          linkUrl: draft.linkUrl.trim() || null,
          customArtworkUrl: draft.customArtworkUrl.trim() || null,
          enabled: draft.enabled,
        });
        setBadges(res.badges);
        setNotice(`Updated "${res.badge.title}".`);
      } else {
        const res = await createFooterBadge({
          category: draft.category,
          artworkVariant: draft.artworkVariant,
          title: draft.title.trim(),
          detail: draft.detail.trim(),
          subLabel: draft.subLabel.trim() || undefined,
          statusPill: draft.statusPill.trim() || undefined,
          linkUrl: draft.linkUrl.trim() || undefined,
          customArtworkUrl: draft.customArtworkUrl.trim() || undefined,
          enabled: draft.enabled,
        });
        setBadges(res.badges);
        setNotice(`Added "${res.badge.title}" to the homepage footer trust strip.`);
      }
      setDrawerOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save footer badge.');
    } finally {
      setSavingDraft(false);
    }
  };

  const enabledBadges = badges.filter((b) => b.enabled);
  const hiddenCount = badges.length - enabledBadges.length;

  if (loading) {
    return <LoadingRows rows={5} label="Loading footer badges…" />;
  }

  return (
    <div className="space-y-6">
      {notice && <NoticeBanner tone="success" title="Footer Badges Updated" message={notice} />}
      {error && <NoticeBanner tone="danger" title="Footer Badges Error" message={error} />}

      <SectionCard
        title="Footer Badges & Trust Manager"
        description="Control which partner memberships, logistics carriers, and UK regulatory compliance badges appear inside the public homepage footer."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadBadges()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[12px] font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              disabled={!canMutate}
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FF6A00] text-white text-[12px] font-medium hover:bg-[#E55F00] disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Badge
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3 text-[12px]">
            <div className="flex flex-wrap items-center gap-3">
              <InlineStatus label={`${enabledBadges.length} Visible on Homepage`} tone="success" />
              <InlineStatus
                label={`${hiddenCount} Hidden`}
                tone={hiddenCount > 0 ? 'warning' : 'neutral'}
              />
              <span className="text-zinc-500 dark:text-zinc-400">
                Super Admin only · Changes apply immediately to the live public footer
              </span>
            </div>
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800 border border-zinc-200 dark:border-zinc-800">
            {badges.map((badge, index) => {
              const isBusy = busyId === badge.id;
              const isConfirmingDelete = confirmDeleteId === badge.id;
              return (
                <div
                  key={badge.id}
                  className={`p-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between ${
                    badge.enabled
                      ? 'bg-white dark:bg-zinc-950'
                      : 'bg-zinc-50/70 dark:bg-zinc-900/50 opacity-80'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                    <span className="font-mono text-[11px] tabular-nums text-zinc-400 w-6 shrink-0">
                      #{index + 1}
                    </span>

                    <div className="shrink-0">
                      {badge.category === 'partner_logo' ? (
                        <FooterBadgeArtwork
                          variant={badge.artworkVariant}
                          title={badge.title}
                          customArtworkUrl={badge.customArtworkUrl}
                        />
                      ) : (
                        <div className="inline-flex min-w-[84px] items-center justify-center border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-800 dark:text-zinc-200">
                          UK GOV / REG
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-semibold text-zinc-950 dark:text-zinc-100">
                          {badge.title}
                        </span>
                        <span className="border border-zinc-200 dark:border-zinc-700 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-zinc-600 dark:text-zinc-400">
                          {badge.category === 'partner_logo' ? 'Partner Logo' : 'UK Compliance'}
                        </span>
                        {badge.statusPill && (
                          <span className="border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                            {badge.statusPill}
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] font-medium text-zinc-800 dark:text-zinc-300">
                        {badge.detail}
                        {badge.subLabel ? (
                          <span className="text-zinc-500 dark:text-zinc-400 font-normal">
                            {' '}
                            · {badge.subLabel}
                          </span>
                        ) : null}
                      </div>
                      {badge.linkUrl && (
                        <div className="flex items-center gap-1 text-[11px] font-mono text-zinc-500 truncate">
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{badge.linkUrl}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* Reorder arrows */}
                    <div className="inline-flex border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900">
                      <button
                        type="button"
                        disabled={!canMutate || isBusy || index === 0}
                        onClick={() => void handleMove(index, -1)}
                        aria-label={`Move ${badge.title} up`}
                        className="px-2 py-1.5 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={!canMutate || isBusy || index === badges.length - 1}
                        onClick={() => void handleMove(index, 1)}
                        aria-label={`Move ${badge.title} down`}
                        className="px-2 py-1.5 border-l border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* 1-click Visibility Toggle */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={badge.enabled}
                      disabled={!canMutate || isBusy}
                      onClick={() => void handleToggleEnabled(badge)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border transition-colors disabled:opacity-40 ${
                        badge.enabled
                          ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50'
                      }`}
                    >
                      {badge.enabled ? (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          Enabled
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          Disabled
                        </>
                      )}
                    </button>

                    {/* Edit button */}
                    <button
                      type="button"
                      disabled={!canMutate || isBusy}
                      onClick={() => openEditDrawer(badge)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[12px] font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-40"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      Edit
                    </button>

                    {/* Two-step Delete */}
                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!canMutate || isBusy}
                          onClick={() => void handleDelete(badge)}
                          className="px-2.5 py-1.5 bg-red-600 text-white text-[11px] font-medium hover:bg-red-700"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 border border-zinc-300 dark:border-zinc-700 text-[11px] text-zinc-700 dark:text-zinc-300"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canMutate || isBusy}
                        onClick={() => setConfirmDeleteId(badge.id)}
                        aria-label={`Delete ${badge.title}`}
                        className="px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:border-red-400 hover:text-red-600 disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </SectionCard>

      {/* Live Homepage Footer Strip Preview */}
      <SectionCard
        title="Live Homepage Footer Strip Preview"
        description="Exact responsive layout rendered above the legal disclosure and copyright bar on the public website."
        actions={
          <div className="inline-flex border border-zinc-300 dark:border-zinc-700 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setPreviewSurface('light')}
              className={`px-2.5 py-1 ${
                previewSurface === 'light'
                  ? 'bg-zinc-950 text-white'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              Light Surface
            </button>
            <button
              type="button"
              onClick={() => setPreviewSurface('dark')}
              className={`px-2.5 py-1 border-l border-zinc-300 dark:border-zinc-700 ${
                previewSurface === 'dark'
                  ? 'bg-zinc-950 text-white'
                  : 'bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
              }`}
            >
              Dark Surface
            </button>
          </div>
        }
      >
        <div
          className={`border p-6 ${
            previewSurface === 'dark'
              ? 'border-zinc-800 bg-[#09090B]'
              : 'border-zinc-200 bg-white'
          }`}
        >
          {enabledBadges.length > 0 ? (
            <div className="-mt-14">
              <FooterTrustStrip badges={enabledBadges} previewSurface={previewSurface} />
            </div>
          ) : (
            <p className="text-[12px] text-zinc-500 text-center py-6">
              All badges are currently disabled. Enable at least one badge to display the trust strip on the homepage footer.
            </p>
          )}
        </div>
      </SectionCard>

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={draft.id ? `Edit Badge: ${draft.title}` : 'Add Footer Badge'}
        subtitle="Configure badge copy, visual mark, verification status pill, and optional external link."
      >
        <div className="space-y-4 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                Group Category
              </span>
              <select
                value={draft.category}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    category: e.target.value as FooterBadgeCategory,
                  }))
                }
                className="w-full px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
              >
                <option value="partner_logo">Group A — Partner &amp; Membership Logo</option>
                <option value="uk_compliance">Group B — UK Corporate &amp; Compliance</option>
              </select>
            </label>

            <label className="block">
              <span className="font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                Artwork Preset
              </span>
              <select
                value={draft.artworkVariant}
                onChange={(e) => {
                  const variant = e.target.value as FooterBadgeArtworkVariant;
                  const opt = ARTWORK_OPTIONS.find((o) => o.value === variant);
                  setDraft((prev) => ({
                    ...prev,
                    artworkVariant: variant,
                    ...(opt && variant !== 'custom' ? { category: opt.category } : {}),
                  }));
                }}
                className="w-full px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
              >
                {ARTWORK_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
              Heading / Title *
            </span>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g. DHL Express or COMPANIES HOUSE REGISTERED"
              className="w-full px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
            />
          </label>

          <label className="block">
            <span className="font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
              Primary Label / Registration Detail *
            </span>
            <input
              type="text"
              value={draft.detail}
              onChange={(e) => setDraft((prev) => ({ ...prev, detail: e.target.value }))}
              placeholder={`e.g. Enterprise Nation Member or Company No. ${COMPANY_REGISTRATION.companyNumber}`}
              className="w-full px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                Sub-label (Optional)
              </span>
              <input
                type="text"
                value={draft.subLabel}
                onChange={(e) => setDraft((prev) => ({ ...prev, subLabel: e.target.value }))}
                placeholder="e.g. Registered in England & Wales"
                className="w-full px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
              />
            </label>

            <label className="block">
              <span className="font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
                Status Pill (Optional)
              </span>
              <input
                type="text"
                value={draft.statusPill}
                onChange={(e) => setDraft((prev) => ({ ...prev, statusPill: e.target.value }))}
                placeholder="e.g. Application Pending / Reserved"
                className="w-full px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900"
              />
            </label>
          </div>

          <label className="block">
            <span className="font-medium text-zinc-700 dark:text-zinc-300 block mb-1">
              Destination Link URL (Optional, https:// or /)
            </span>
            <input
              type="text"
              value={draft.linkUrl}
              onChange={(e) => setDraft((prev) => ({ ...prev, linkUrl: e.target.value }))}
              placeholder="https://find-and-update.company-information.service.gov.uk/..."
              className="w-full px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-[11px]"
            />
          </label>

          <div className="border border-zinc-200 dark:border-zinc-800 p-3 space-y-2.5 bg-zinc-50/70 dark:bg-zinc-900/40">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-zinc-800 dark:text-zinc-200">
                Custom SVG or Logo Image (Optional override)
              </span>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 cursor-pointer hover:bg-zinc-50 text-[11px] font-medium">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload SVG / PNG
                <input
                  type="file"
                  accept=".svg,.png,.jpg,.jpeg,.webp"
                  onChange={handleArtworkFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              rows={2}
              value={draft.customArtworkUrl}
              onChange={(e) => setDraft((prev) => ({ ...prev, customArtworkUrl: e.target.value }))}
              placeholder="Paste https:// logo URL or clean <svg>...</svg> markup (sanitized server-side)"
              className="w-full px-2.5 py-1.5 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-mono text-[11px]"
            />
            {draft.customArtworkUrl && (
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, customArtworkUrl: '' }))}
                className="text-[11px] text-zinc-500 hover:text-zinc-900 underline"
              >
                Clear custom artwork and use preset
              </button>
            )}
          </div>

          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.enabled}
              onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
              className="accent-[#FF6A00]"
            />
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              Visible on public homepage footer immediately
            </span>
          </label>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canMutate || savingDraft}
              onClick={() => void handleSaveDraft()}
              className="px-4 py-2 bg-[#FF6A00] text-white font-medium hover:bg-[#E55F00] disabled:opacity-40"
            >
              {savingDraft ? 'Saving…' : draft.id ? 'Save Changes' : 'Create Badge'}
            </button>
          </div>
        </div>
      </SlideOverDrawer>
    </div>
  );
}
