import { useState, type ReactNode } from 'react';
import {
  Calendar,
  Instagram,
  Linkedin,
  Mail,
  Send,
  Sparkles,
  Twitter,
  Video,
} from 'lucide-react';
import type { EmailCampaignDto, SocialPostDto, UnifiedTenantDto } from '@/lib/api/platformClient';
import type { OperatingVertical } from '@/data/verticalData';
import { PageHeader } from '@/next/components/ConsolePrimitives';

function SectionCard({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0B0B0D] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-100 dark:border-zinc-900 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">{title}</h3>
          {description && (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{description}</p>
          )}
        </div>
        {actions && <div>{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export interface MarketingStudioViewProps {
  socialPosts: SocialPostDto[];
  emailCampaigns: EmailCampaignDto[];
  tenants: UnifiedTenantDto[];
  onCreateSocial: (payload: {
    title: string;
    vertical: OperatingVertical | 'all';
    brandId?: string;
    network: 'instagram' | 'linkedin' | 'x' | 'tiktok';
    copy: string;
    scheduledFor: string;
    status: 'scheduled' | 'published' | 'draft';
  }) => Promise<void>;
  onUpdateSocialStatus: (id: string, status: 'scheduled' | 'published' | 'draft') => Promise<void>;
  onCreateEmail: (payload: {
    name: string;
    subject: string;
    preheader: string;
    segment: 'all_partners' | 'core' | 'bws' | 'talent_commerce' | 'prospects';
    heroTitle: string;
    bodyText: string;
    ctaLabel: string;
    status: 'sent' | 'scheduled' | 'draft';
  }) => Promise<void>;
}

const NETWORK_OPTIONS: { id: 'instagram' | 'linkedin' | 'x' | 'tiktok'; label: string }[] = [
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X / Twitter' },
];

const SEGMENT_LABELS: Record<EmailCampaignDto['segment'], string> = {
  all_partners: 'All Partner Brands (42 recipients)',
  core: 'Core Wholesale Brands (18 recipients)',
  bws: 'BWS Spirits & Wine (14 recipients)',
  talent_commerce: 'Talent Commerce Desks (14 recipients)',
  prospects: 'Warm Lead Prospects (128 recipients)',
};

function networkIcon(network: SocialPostDto['network']) {
  if (network === 'instagram') return <Instagram className="w-3.5 h-3.5" />;
  if (network === 'linkedin') return <Linkedin className="w-3.5 h-3.5" />;
  if (network === 'tiktok') return <Video className="w-3.5 h-3.5" />;
  return <Twitter className="w-3.5 h-3.5" />;
}

export function MarketingStudioView({
  socialPosts,
  emailCampaigns,
  tenants,
  onCreateSocial,
  onUpdateSocialStatus,
  onCreateEmail,
}: MarketingStudioViewProps) {
  const [studioTab, setStudioTab] = useState<'social' | 'email'>('social');

  // Hootsuite-style Social Composer State
  const [socTitle, setSocTitle] = useState('');
  const [socNetwork, setSocNetwork] = useState<'instagram' | 'linkedin' | 'x' | 'tiktok'>('linkedin');
  const [socVertical, setSocVertical] = useState<OperatingVertical | 'all'>('all');
  const [socBrandId, setSocBrandId] = useState('');
  const [socCopy, setSocCopy] = useState('');
  const [socDate, setSocDate] = useState('2026-12-04T10:00');
  const [socBusy, setSocBusy] = useState(false);
  const [networkFilter, setNetworkFilter] = useState<'all' | SocialPostDto['network']>('all');

  // Mailchimp-style Email Builder State
  const [emName, setEmName] = useState('');
  const [emSubject, setEmSubject] = useState('');
  const [emPreheader, setEmPreheader] = useState('');
  const [emSegment, setEmSegment] = useState<EmailCampaignDto['segment']>('all_partners');
  const [emHeroTitle, setEmHeroTitle] = useState('');
  const [emBodyText, setEmBodyText] = useState('');
  const [emCtaLabel, setEmCtaLabel] = useState('Open Partner Portal');
  const [emBusy, setEmBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const visiblePosts =
    networkFilter === 'all' ? socialPosts : socialPosts.filter((p) => p.network === networkFilter);

  const handleSubmitSocial = async (status: 'scheduled' | 'published' | 'draft') => {
    if (!socTitle.trim() || !socCopy.trim()) {
      setNotice('Please provide a post title and caption copy before scheduling.');
      return;
    }
    setSocBusy(true);
    setNotice(null);
    try {
      await onCreateSocial({
        title: socTitle.trim(),
        vertical: socVertical,
        brandId: socBrandId || undefined,
        network: socNetwork,
        copy: socCopy.trim(),
        scheduledFor: new Date(socDate).toISOString(),
        status,
      });
      setSocTitle('');
      setSocCopy('');
      setNotice(`Post saved as ${status}.`);
    } finally {
      setSocBusy(false);
    }
  };

  const handleSubmitEmail = async (status: 'sent' | 'scheduled' | 'draft') => {
    if (!emName.trim() || !emSubject.trim() || !emBodyText.trim()) {
      setNotice('Campaign name, subject line, and body content are required.');
      return;
    }
    setEmBusy(true);
    setNotice(null);
    try {
      await onCreateEmail({
        name: emName.trim(),
        subject: emSubject.trim(),
        preheader: emPreheader.trim() || emSubject.trim(),
        segment: emSegment,
        heroTitle: emHeroTitle.trim() || emName.trim(),
        bodyText: emBodyText.trim(),
        ctaLabel: emCtaLabel.trim() || 'Open Partner Portal',
        status,
      });
      setEmName('');
      setEmSubject('');
      setEmPreheader('');
      setEmHeroTitle('');
      setEmBodyText('');
      setNotice(`Email campaign queued (${status}).`);
    } finally {
      setEmBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketing Studio"
        description="Unified Social Media Publisher (Hootsuite workflow) and Email Campaign Builder (Mailchimp workflow) for partner brand announcements and demand generation. Cold outreach & prospecting live in Outreach & Lead Sourcing."
        meta={
          <>
            <span>{socialPosts.length} social posts queued</span>
            <span>{emailCampaigns.length} email campaigns</span>
          </>
        }
        actions={
          <div className="inline-flex border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => setStudioTab('social')}
              className={`px-3.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                studioTab === 'social'
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Social Media Streams
            </button>
            <button
              type="button"
              onClick={() => setStudioTab('email')}
              className={`px-3.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 border-l border-zinc-300 dark:border-zinc-700 transition-colors ${
                studioTab === 'email'
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5" /> Email Campaigns
            </button>
          </div>
        }
      />

      {notice && (
        <div className="border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-4 py-2.5 text-xs text-zinc-800 dark:text-zinc-200 flex items-center justify-between">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-zinc-500 hover:text-black dark:hover:text-white text-[11px]"
          >
            Dismiss
          </button>
        </div>
      )}

      {studioTab === 'social' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-5">
            <SectionCard
              title="Hootsuite-Style Social Composer"
              description="Schedule multi-channel updates across partner verticals with live post preview."
            >
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                      Network
                    </label>
                    <select
                      value={socNetwork}
                      onChange={(e) => setSocNetwork(e.target.value as SocialPostDto['network'])}
                      className="w-full px-2.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                    >
                      {NETWORK_OPTIONS.map((n) => (
                        <option key={n.id} value={n.id}>
                          {n.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                      Workspace Vertical
                    </label>
                    <select
                      value={socVertical}
                      onChange={(e) => setSocVertical(e.target.value as OperatingVertical | 'all')}
                      className="w-full px-2.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                    >
                      <option value="all">All Workspaces (Mercenta)</option>
                      <option value="core">Core Wholesale</option>
                      <option value="bws">BWS Spirits & Wine (18+)</option>
                      <option value="talent_commerce">Talent Commerce</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                      Tag Partner Brand (Optional)
                    </label>
                    <select
                      value={socBrandId}
                      onChange={(e) => setSocBrandId(e.target.value)}
                      className="w-full px-2.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                    >
                      <option value="">Mercenta Corporate Channel</option>
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                      Publish Slot
                    </label>
                    <input
                      type="datetime-local"
                      value={socDate}
                      onChange={(e) => setSocDate(e.target.value)}
                      className="w-full px-2.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                    Internal Campaign / Post Title
                  </label>
                  <input
                    type="text"
                    value={socTitle}
                    onChange={(e) => setSocTitle(e.target.value)}
                    placeholder="e.g. Q4 UK Retail Holiday Spotlight"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                    Caption & Copy ({socCopy.length}/280 chars)
                  </label>
                  <textarea
                    rows={4}
                    value={socCopy}
                    onChange={(e) => setSocCopy(e.target.value)}
                    placeholder="Write social copy, hashtags, or Amazon UK storefront hook…"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                  />
                </div>

                {socVertical === 'bws' && (
                  <p className="text-[11px] text-[#FF6A00] bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-2">
                    BWS 18+ Reminder: Include Drinkaware / 18+ responsibility phrasing on spirits & wine creatives.
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={socBusy}
                    onClick={() => void handleSubmitSocial('scheduled')}
                    className="px-3.5 py-2 bg-[#FF6A00] hover:bg-[#e55f00] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Calendar className="w-3.5 h-3.5" /> Schedule Post
                  </button>
                  <button
                    type="button"
                    disabled={socBusy}
                    onClick={() => void handleSubmitSocial('published')}
                    className="px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900 disabled:opacity-50"
                  >
                    Publish Now
                  </button>
                  <button
                    type="button"
                    disabled={socBusy}
                    onClick={() => void handleSubmitSocial('draft')}
                    className="px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white disabled:opacity-50"
                  >
                    Save Draft
                  </button>
                </div>
              </div>
            </SectionCard>
          </div>

          <div className="xl:col-span-7">
            <SectionCard
              title="Channel Streams & Content Queue"
              description="Live multi-network publishing calendar sorted by scheduled slot."
              actions={
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setNetworkFilter('all')}
                    className={`px-2.5 py-1 border ${
                      networkFilter === 'all'
                        ? 'border-black dark:border-white font-semibold'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                    }`}
                  >
                    All ({socialPosts.length})
                  </button>
                  {NETWORK_OPTIONS.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setNetworkFilter(n.id)}
                      className={`px-2.5 py-1 border ${
                        networkFilter === n.id
                          ? 'border-black dark:border-white font-semibold'
                          : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                      }`}
                    >
                      {n.label}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="space-y-3">
                {visiblePosts.map((post) => (
                  <div
                    key={post.id}
                    className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {networkIcon(post.network)}
                          <span className="uppercase font-mono text-[11px]">{post.network}</span>
                        </span>
                        <span className="text-[11px] font-mono text-zinc-500">
                          · {post.vertical.toUpperCase()}
                        </span>
                        {post.brandName && (
                          <span className="text-[11px] font-medium text-[#FF6A00]">
                            · {post.brandName}
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-zinc-500">
                          · {post.scheduledFor.slice(0, 16).replace('T', ' ')} UTC
                        </span>
                      </div>
                      <h4 className="text-sm font-semibold text-zinc-950 dark:text-white">
                        {post.title}
                      </h4>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {post.copy}
                      </p>
                      <p className="text-[11px] font-mono text-zinc-500 tabular-nums">
                        Est. Reach: {post.impressionsEstimate.toLocaleString('en-GB')} impressions
                      </p>
                    </div>
                    <div className="flex sm:flex-col items-end gap-2 shrink-0">
                      <span
                        className={`text-[11px] font-mono uppercase px-2 py-0.5 border ${
                          post.status === 'published'
                            ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                            : post.status === 'scheduled'
                              ? 'border-[#FF6A00]/40 text-[#FF6A00]'
                              : 'border-zinc-300 dark:border-zinc-700 text-zinc-500'
                        }`}
                      >
                        {post.status}
                      </span>
                      {post.status !== 'published' && (
                        <button
                          type="button"
                          onClick={() => void onUpdateSocialStatus(post.id, 'published')}
                          className="text-[11px] font-medium underline text-zinc-700 dark:text-zinc-300 hover:text-black dark:hover:text-white"
                        >
                          Publish Now
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-6">
            <SectionCard
              title="Mailchimp-Style Email Campaign Builder"
              description="Build segmented partner newsletters and announcement blasts with live inbox preview."
            >
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                      Campaign Name
                    </label>
                    <input
                      type="text"
                      value={emName}
                      onChange={(e) => setEmName(e.target.value)}
                      placeholder="e.g. January FC Window Digest"
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                      Audience Segment
                    </label>
                    <select
                      value={emSegment}
                      onChange={(e) => setEmSegment(e.target.value as EmailCampaignDto['segment'])}
                      className="w-full px-2.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                    >
                      {(Object.keys(SEGMENT_LABELS) as EmailCampaignDto['segment'][]).map((seg) => (
                        <option key={seg} value={seg}>
                          {SEGMENT_LABELS[seg]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                    Email Subject Line
                  </label>
                  <input
                    type="text"
                    value={emSubject}
                    onChange={(e) => setEmSubject(e.target.value)}
                    placeholder="Subject shown in partner inbox…"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                      Preview Preheader
                    </label>
                    <input
                      type="text"
                      value={emPreheader}
                      onChange={(e) => setEmPreheader(e.target.value)}
                      placeholder="Short inbox preview snippet…"
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                      Primary CTA Button Label
                    </label>
                    <input
                      type="text"
                      value={emCtaLabel}
                      onChange={(e) => setEmCtaLabel(e.target.value)}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                    Hero Headline
                  </label>
                  <input
                    type="text"
                    value={emHeroTitle}
                    onChange={(e) => setEmHeroTitle(e.target.value)}
                    placeholder="Main email banner heading…"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                    Message Body
                  </label>
                  <textarea
                    rows={5}
                    value={emBodyText}
                    onChange={(e) => setEmBodyText(e.target.value)}
                    placeholder="Write structured partner update copy…"
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-950 dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={emBusy}
                    onClick={() => void handleSubmitEmail('sent')}
                    className="px-3.5 py-2 bg-[#FF6A00] hover:bg-[#e55f00] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Send Campaign Now
                  </button>
                  <button
                    type="button"
                    disabled={emBusy}
                    onClick={() => void handleSubmitEmail('scheduled')}
                    className="px-3.5 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-medium hover:bg-zinc-50 dark:hover:bg-zinc-900 disabled:opacity-50"
                  >
                    Schedule Dispatch
                  </button>
                  <button
                    type="button"
                    disabled={emBusy}
                    onClick={() => void handleSubmitEmail('draft')}
                    className="px-3 py-2 border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-zinc-600 dark:text-zinc-400"
                  >
                    Save Draft
                  </button>
                </div>
              </div>
            </SectionCard>
          </div>

          <div className="xl:col-span-6 space-y-6">
            <SectionCard
              title="Live Email Preview"
              description="Rendered partner inbox preview updates as you compose."
            >
              <div className="border border-zinc-200 dark:border-zinc-800 bg-[#F7F7F8] dark:bg-zinc-900 p-5 space-y-4">
                <div className="text-[11px] text-zinc-500 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                  <div>
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">Subject:</span>{' '}
                    {emSubject || 'Q4 Partner Fulfilment & Inventory Update'}
                  </div>
                  <div className="truncate">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">Preheader:</span>{' '}
                    {emPreheader || 'Key cut-off dates and fulfilment instructions'}
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
                    <span className="font-bold tracking-tight text-sm text-zinc-950 dark:text-white">
                      MERCENTA PARTNER DESK
                    </span>
                    <Sparkles className="w-4 h-4 text-[#FF6A00]" />
                  </div>
                  <h3 className="text-base font-semibold text-zinc-950 dark:text-white">
                    {emHeroTitle || emName || 'Partner Commercial & Logistics Briefing'}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed whitespace-pre-line">
                    {emBodyText ||
                      'Review active Amazon UK Purchase Orders, confirm collection dispatch slots via MyDHL+, or replenish stock ahead of holiday demand.'}
                  </p>
                  <div>
                    <span className="inline-block px-4 py-2 bg-[#FF6A00] text-white text-xs font-semibold">
                      {emCtaLabel || 'Open Partner Portal'}
                    </span>
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              title="Sent & Scheduled Campaigns"
              description="Open and click-through metrics across partner & prospect segments."
            >
              <div className="space-y-2.5">
                {emailCampaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                        {camp.name}
                      </div>
                      <div className="text-[11px] text-zinc-500 truncate">{camp.subject}</div>
                      <div className="text-[11px] font-mono text-zinc-500 mt-1 tabular-nums">
                        {camp.recipientsCount} recipients · {camp.openRatePct}% opens · {camp.clickRatePct}% clicks
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-mono uppercase px-2 py-0.5 border shrink-0 ${
                        camp.status === 'sent'
                          ? 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                          : 'border-[#FF6A00]/40 text-[#FF6A00]'
                      }`}
                    >
                      {camp.status}
                    </span>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        </div>
      )}
    </div>
  );
}
