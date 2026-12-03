import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  MapPin,
  Minus,
  Monitor,
  Plus,
  Search,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AmazonStoreProductCardDto,
  AmazonUkStoreDto,
  TalentAgencyDto,
} from '@/lib/api/platformClient';
import { AgencyLogo } from '@/components/talent/common/AgencyLogo';

interface AmazonUkStoreReplicaProps {
  store: AmazonUkStoreDto;
  agency?: Pick<
    TalentAgencyDto,
    'id' | 'name' | 'shortCode' | 'logoVariant' | 'customLogoUrl' | 'accentHex'
  >;
  canEdit?: boolean;
  onSaveEdits?: (patch: {
    heroTitle?: string;
    heroSubtitle?: string;
    brandStoryQuote?: string;
    approvalStatus?: AmazonUkStoreDto['approvalStatus'];
  }) => Promise<void>;
  onNavigate?: (viewId: string) => void;
}

const formatGbpParts = (price: number) => {
  const fixed = price.toFixed(2);
  const [whole, pence] = fixed.split('.');
  return { whole, pence };
};

const isStudioPackshot = (url?: string) =>
  Boolean(url && (url.includes('/api/talent/mockup.svg') || url.endsWith('.svg')));

export const AmazonUkStoreReplica: React.FC<AmazonUkStoreReplicaProps> = ({
  store,
  agency,
  canEdit = false,
  onSaveEdits,
}) => {
  const catalogRef = useRef<HTMLDivElement | null>(null);
  const storyRef = useRef<HTMLDivElement | null>(null);

  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [activeNavPage, setActiveNavPage] = useState<string>(store.navPages[0] ?? 'Featured Drop');
  const [following, setFollowing] = useState(false);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [inspectProduct, setInspectProduct] = useState<AmazonStoreProductCardDto | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingBanner, setEditingBanner] = useState(false);
  const [heroTitleDraft, setHeroTitleDraft] = useState(store.heroTitle);
  const [heroSubtitleDraft, setHeroSubtitleDraft] = useState(store.heroSubtitle);
  const [storyDraft, setStoryDraft] = useState(store.brandStoryQuote);
  const [saving, setSaving] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [basketCounts, setBasketCounts] = useState<Record<string, number>>({});
  const [basketOpen, setBasketOpen] = useState(false);

  useEffect(() => {
    setActiveNavPage(store.navPages[0] ?? 'Featured Drop');
    setHeroTitleDraft(store.heroTitle);
    setHeroSubtitleDraft(store.heroSubtitle);
    setStoryDraft(store.brandStoryQuote);
    setActiveHotspotId(null);
    setPortraitFailed(false);
    setLogoFailed(false);
    setSearchQuery('');
  }, [store]);

  const brandPrimary = store.brandPrimaryHex || '#131921';
  const brandAccent = store.brandAccentHex || '#FF9900';
  const brandMonogram =
    store.brandMonogram ||
    store.storeName
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() ||
    'TC';
  const brandWordmark = store.brandWordmark || store.storeName.split('·')[0].trim();
  const signatureDisplay =
    store.talentSignatureText || store.talentName.replace(/\s*\([^)]*\)/g, '').trim();

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const isAllTab =
      activeNavPage === 'Home' ||
      activeNavPage === store.navPages[0] ||
      activeNavPage.toLowerCase() === 'brand story';

    const byTabAndQuery = store.products.filter((p) => {
      const pageMatch =
        isAllTab || p.categoryPage.toLowerCase() === activeNavPage.toLowerCase();
      const queryMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.asin.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q);
      return pageMatch && queryMatch;
    });

    return byTabAndQuery;
  }, [store.products, store.navPages, activeNavPage, searchQuery]);

  const hotspotModule = store.aPlusModules.find((m) => m.type === 'InteractiveHotspots');
  const threeUpModule = store.aPlusModules.find((m) => m.type === 'StandardThreeUp');
  const headerTextModule = store.aPlusModules.find((m) => m.type === 'HeaderText');

  const activeHotspot =
    hotspotModule?.hotspots?.find((h) => h.id === activeHotspotId) ??
    hotspotModule?.hotspots?.[0] ??
    null;

  const basketItems = useMemo(() => {
    return Object.entries(basketCounts)
      .filter(([, qty]) => qty > 0)
      .map(([productId, qty]) => {
        const product = store.products.find((p) => p.id === productId);
        return product ? { product, qty } : null;
      })
      .filter((item): item is { product: AmazonStoreProductCardDto; qty: number } => Boolean(item));
  }, [basketCounts, store.products]);

  const totalBasketQty = useMemo(
    () => basketItems.reduce((acc, item) => acc + item.qty, 0),
    [basketItems]
  );

  const totalBasketGbp = useMemo(
    () => basketItems.reduce((acc, item) => acc + item.product.priceGbp * item.qty, 0),
    [basketItems]
  );

  const addToBasket = (productId: string) => {
    setBasketCounts((prev) => ({
      ...prev,
      [productId]: (prev[productId] ?? 0) + 1,
    }));
  };

  const adjustBasketQty = (productId: string, delta: number) => {
    setBasketCounts((prev) => {
      const next = Math.max(0, (prev[productId] ?? 0) + delta);
      const copy = { ...prev };
      if (next === 0) {
        delete copy[productId];
      } else {
        copy[productId] = next;
      }
      return copy;
    });
  };

  const handleSave = async () => {
    if (!onSaveEdits) return;
    setSaving(true);
    try {
      await onSaveEdits({
        heroTitle: heroTitleDraft,
        heroSubtitle: heroSubtitleDraft,
        brandStoryQuote: storyDraft,
      });
      setEditingBanner(false);
    } finally {
      setSaving(false);
    }
  };

  const followerDisplay = store.followersCount + (following ? 1 : 0);
  const heroPreviewProducts = store.products.slice(0, 2);

  return (
    <div className="space-y-3">
      {/* Control Strip outside replica frame */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          {agency && (
            <AgencyLogo
              variant={agency.logoVariant}
              shortCode={agency.shortCode}
              agencyName={agency.name}
              customLogoUrl={agency.customLogoUrl}
              accentHex={agency.accentHex}
              size="sm"
            />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                {store.storeName}
              </span>
              <span
                className={`text-[10px] font-mono uppercase px-2 py-0.5 border ${
                  store.approvalStatus === 'Live on Amazon UK'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                }`}
              >
                {store.approvalStatus}
              </span>
            </div>
            <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mt-0.5">
              <span>https://www.amazon.co.uk/stores/{store.amazonUkSlug}</span>
              <ExternalLink className="w-3 h-3 text-zinc-400" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canEdit && onSaveEdits && (
            <button
              type="button"
              onClick={() => setEditingBanner((prev) => !prev)}
              className="px-3 py-1.5 text-xs font-medium border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-[#FF6A00] transition-colors cursor-pointer"
            >
              {editingBanner ? 'Close Editor' : 'Edit Store Copy'}
            </button>
          )}
          <div className="inline-flex border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono cursor-pointer transition-colors ${
                viewport === 'desktop'
                  ? 'bg-[#FF6A00] text-black font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono cursor-pointer transition-colors ${
                viewport === 'mobile'
                  ? 'bg-[#FF6A00] text-black font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile 390px</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline Editor Drawer (for Agency Design Studio) */}
      {editingBanner && (
        <div className="bg-white dark:bg-[#0B0B0D] border border-[#FF6A00] p-4 space-y-3">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
            Amazon UK Storefront &amp; Brand Story Copy Editor
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                value={heroTitleDraft}
                onChange={(e) => setHeroTitleDraft(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white focus:outline-none focus:border-[#FF6A00]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Hero Subtitle
              </label>
              <input
                type="text"
                value={heroSubtitleDraft}
                onChange={(e) => setHeroSubtitleDraft(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white focus:outline-none focus:border-[#FF6A00]"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-zinc-600 dark:text-zinc-400 mb-1">
              From the Brand Editorial Statement
            </label>
            <textarea
              rows={2}
              value={storyDraft}
              onChange={(e) => setStoryDraft(e.target.value)}
              className="w-full px-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white focus:outline-none focus:border-[#FF6A00]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingBanner(false)}
              className="px-3 py-1.5 text-xs border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="px-3 py-1.5 text-xs font-semibold bg-[#FF6A00] text-black hover:bg-[#e55f00] disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Syncing Storefront...' : 'Save Storefront Replica'}
            </button>
          </div>
        </div>
      )}

      {/* Authentic Amazon.co.uk Canvas */}
      <div
        className={
          viewport === 'mobile'
            ? 'max-w-[390px] mx-auto border-4 border-zinc-800 shadow-2xl overflow-hidden bg-white text-[#0F1111]'
            : 'w-full border border-zinc-300 dark:border-zinc-700 overflow-hidden bg-white text-[#0F1111]'
        }
      >
        {/* 1. Amazon UK Global Top Utility Bar (#131921) */}
        <div className="bg-[#131921] text-white px-3 sm:px-5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-baseline gap-0.5 select-none">
              <span className="text-lg font-extrabold tracking-tight text-white">amazon</span>
              <span className="text-xs font-bold text-[#FF9900]">.co.uk</span>
            </div>
            {viewport === 'desktop' && (
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] leading-tight text-zinc-200">
                <MapPin className="w-3.5 h-3.5 text-white shrink-0" />
                <div>
                  <div className="text-[10px] text-zinc-400">Delivering to London SW1A</div>
                  <div className="font-bold">Update location</div>
                </div>
              </div>
            )}
          </div>

          {viewport === 'desktop' && (
            <div className="hidden md:flex flex-1 max-w-xl">
              <div className="flex w-full bg-white rounded-sm overflow-hidden">
                <span className="px-2.5 py-1.5 bg-[#E6E6E6] text-[11px] text-[#565959] border-r border-zinc-300 font-medium shrink-0">
                  Brand Store
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={`Search in ${store.storeName}...`}
                  className="flex-1 px-3 py-1.5 text-xs text-[#0F1111] focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Search store"
                  className="px-3 bg-[#FEBD69] hover:bg-[#F3A847] text-[#131921] flex items-center justify-center cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center gap-4 shrink-0 text-xs">
            <div className="hidden sm:block leading-tight">
              <div className="text-[10px] text-zinc-300">UK Prime</div>
              <div className="font-bold text-[11px]">Next-Day</div>
            </div>
            <button
              type="button"
              onClick={() => setBasketOpen(true)}
              className="relative flex items-center gap-1.5 font-bold hover:text-[#FF9900] transition-colors cursor-pointer"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-[#FF9900]" />
                <span className="absolute -top-2 -right-2 min-w-[16px] h-4 px-1 bg-[#FF9900] text-[#131921] text-[10px] font-extrabold leading-4 text-center rounded-full tabular-nums">
                  {totalBasketQty}
                </span>
              </div>
              <span className="hidden sm:inline text-xs">Basket</span>
            </button>
          </div>
        </div>

        {/* 2. Amazon Brand Store Header & Category Tab Strip */}
        <div className="bg-[#232F3E] text-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-700">
          <div className="flex items-center gap-3">
            {store.brandLogoUrl && !logoFailed ? (
              <div className="w-10 h-10 bg-white border border-white/25 p-1 flex items-center justify-center shrink-0">
                <img
                  src={store.brandLogoUrl}
                  alt={brandWordmark}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoFailed(true)}
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: brandPrimary,
                  borderColor: brandAccent,
                }}
                className="w-10 h-10 text-white border-2 font-extrabold flex items-center justify-center text-xs uppercase tracking-wider shrink-0"
              >
                {brandMonogram}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold tracking-tight text-white">
                  {store.storeName}
                </h3>
                <span className="text-[10px] px-1.5 py-0.5 bg-[#37475A] text-zinc-200 font-mono">
                  Brand Registry Verified
                </span>
              </div>
              <div className="text-[11px] text-zinc-300 tabular-nums">
                {followerDisplay.toLocaleString()} followers · UK Retail Storefront
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFollowing((f) => !f)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              following
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-[#37475A] border-zinc-500 text-white hover:bg-[#485769]'
            }`}
          >
            {following ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{following ? 'Following Store' : '+ Follow'}</span>
          </button>
        </div>

        <div className="bg-white border-b border-[#D5D9D9] px-4 sm:px-6 flex items-center gap-5 overflow-x-auto">
          {store.navPages.map((page) => {
            const active = activeNavPage === page;
            return (
              <button
                key={page}
                type="button"
                onClick={() => {
                  setActiveNavPage(page);
                  if (page.toLowerCase() === 'brand story') {
                    storyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className={`py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#C7511F] text-[#0F1111] font-bold'
                    : 'border-transparent text-[#565959] hover:text-[#C7511F]'
                }`}
              >
                {page}
              </button>
            );
          })}
        </div>

        {/* 3. Tailored Per-Talent Editorial Storefront Hero */}
        <div
          style={{
            background: `linear-gradient(135deg, ${brandPrimary} 0%, #09090B 66%, #18181B 100%)`,
          }}
          className="relative text-white overflow-hidden border-b border-zinc-800"
        >
          {/* Accent top hairline */}
          <div style={{ backgroundColor: brandAccent }} className="h-1 w-full" />

          <div
            className={`relative z-10 p-5 sm:p-7 lg:p-8 grid gap-6 items-center ${
              viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
            }`}
          >
            {/* Left: Identity Lockup, Headline, Signature & Shop CTA */}
            <div className={viewport === 'mobile' ? 'space-y-4' : 'lg:col-span-7 space-y-4'}>
              <div className="flex flex-wrap items-center gap-3">
                {store.brandLogoUrl && !logoFailed ? (
                  <div className="h-8 px-2 bg-white flex items-center justify-center border border-white/20">
                    <img
                      src={store.brandLogoUrl}
                      alt={brandWordmark}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoFailed(true)}
                      className="h-6 w-auto object-contain"
                    />
                  </div>
                ) : (
                  <span
                    style={{ borderColor: brandAccent, color: brandAccent }}
                    className="px-2 py-0.5 text-[11px] font-mono font-bold uppercase tracking-widest border"
                  >
                    {brandMonogram} · {brandWordmark}
                  </span>
                )}
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-300">
                  {agency ? `${agency.shortCode} × ` : ''}Official Amazon.co.uk Storefront
                </span>
              </div>

              <div className="space-y-2">
                <h4 className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-white leading-tight [text-wrap:balance]">
                  {store.heroTitle}
                </h4>
                <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed max-w-xl">
                  {store.heroSubtitle}
                </p>
              </div>

              {/* Calligraphic Autograph / Signature Lockup */}
              <div className="pt-1 flex flex-wrap items-center gap-4">
                <div className="border-l-2 pl-3 py-0.5" style={{ borderColor: brandAccent }}>
                  {store.signatureImageUrl ? (
                    <img
                      src={store.signatureImageUrl}
                      alt={`${signatureDisplay} Signature`}
                      referrerPolicy="no-referrer"
                      className="h-9 w-auto object-contain brightness-0 invert"
                    />
                  ) : (
                    <div
                      style={{ fontFamily: "'Brush Script MT', 'Segoe Script', Georgia, serif" }}
                      className="text-2xl italic tracking-wide text-white leading-none"
                    >
                      {signatureDisplay}
                    </div>
                  )}
                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-300 mt-1">
                    Verified Talent Autograph Edition · {brandWordmark}
                  </div>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveNavPage(store.navPages[0] ?? 'Featured Drop');
                    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  style={{ backgroundColor: brandAccent }}
                  className="px-4 py-2 text-xs font-bold text-[#0F1111] hover:brightness-110 transition-all cursor-pointer"
                >
                  Shop Featured Drop ({store.products.length} ASINs)
                </button>
                <span className="text-[11px] font-mono text-zinc-300">
                  UK Prime 1P Stocked · Brand Registry Sealed
                </span>
              </div>
            </div>

            {/* Right: Real Talent Portrait + Featured Custom Branded Product Cards */}
            <div
              className={
                viewport === 'mobile'
                  ? 'grid grid-cols-3 gap-2.5 items-stretch'
                  : 'lg:col-span-5 grid grid-cols-12 gap-3 items-stretch'
              }
            >
              {/* Framed Talent Portrait */}
              <div
                className={
                  viewport === 'mobile'
                    ? 'col-span-1 relative border border-white/20 bg-zinc-900 overflow-hidden aspect-[3/4]'
                    : 'col-span-5 relative border border-white/20 bg-zinc-900 overflow-hidden min-h-[210px]'
                }
              >
                {store.talentPortraitUrl && !portraitFailed ? (
                  <img
                    src={store.talentPortraitUrl}
                    alt={store.talentName}
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div
                    style={{ backgroundColor: brandPrimary }}
                    className="w-full h-full flex items-center justify-center text-2xl font-bold text-white"
                  >
                    {brandMonogram}
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-2">
                  <div className="text-[11px] font-bold text-white truncate">
                    {store.talentName.replace(/\s*\([^)]*\)/g, '')}
                  </div>
                  <div className="text-[9px] font-mono text-zinc-300 truncate uppercase">
                    {brandWordmark}
                  </div>
                </div>
              </div>

              {/* Two Featured Signature SKU Previews */}
              <div
                className={
                  viewport === 'mobile'
                    ? 'col-span-2 grid grid-cols-2 gap-2'
                    : 'col-span-7 grid grid-cols-2 gap-2.5'
                }
              >
                {heroPreviewProducts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setInspectProduct(item)}
                    className="bg-white text-left border border-white/25 p-2 flex flex-col justify-between hover:border-[#FF9900] transition-colors cursor-pointer group"
                  >
                    <div className="aspect-square w-full bg-[#F7F8F8] border border-zinc-200 overflow-hidden mb-1.5">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full ${
                          isStudioPackshot(item.imageUrl)
                            ? 'object-contain bg-white p-1'
                            : 'object-cover'
                        }`}
                      />
                    </div>
                    <div>
                      <div className="text-[10px] font-semibold text-[#0F1111] line-clamp-2 leading-tight group-hover:text-[#C7511F]">
                        {item.title}
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0F1111] tabular-nums">
                          £{item.priceGbp.toFixed(2)}
                        </span>
                        <span className="text-[9px] font-mono text-[#007185]">prime</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 4. Featured Products Grid (Amazon UK Prime Card Grammar) */}
        <div ref={catalogRef} className="p-4 sm:p-6 bg-[#F7F8F8] border-b border-[#D5D9D9]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-base font-bold text-[#0F1111]">
                {activeNavPage === 'Home' || activeNavPage === store.navPages[0]
                  ? `${brandWordmark} · Complete UK Capsule`
                  : activeNavPage}
              </h4>
              <p className="text-xs text-[#565959]">
                Ships from &amp; sold by Amazon UK · Custom {brandMonogram} crest &amp; verified signature editions
              </p>
            </div>
            <span className="text-xs font-mono text-[#565959] tabular-nums">
              {filteredProducts.length} ASIN{filteredProducts.length === 1 ? '' : 's'}
            </span>
          </div>

          <div
            className={`grid gap-3 ${
              viewport === 'mobile'
                ? 'grid-cols-1'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'
            }`}
          >
            {filteredProducts.map((product) => {
              const price = formatGbpParts(product.priceGbp);
              const inBasketQty = basketCounts[product.id] ?? 0;
              return (
                <div
                  key={product.id}
                  className="bg-white border border-[#D5D9D9] p-3 flex flex-col justify-between hover:border-[#007185] transition-colors"
                >
                  <div>
                    <div className="relative bg-white mb-2.5 overflow-hidden border border-[#E7E9EC] aspect-square">
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full ${
                          isStudioPackshot(product.imageUrl)
                            ? 'object-contain bg-white p-1.5'
                            : 'object-cover'
                        }`}
                      />
                      {product.badgeText && (
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-[#CC0C39] text-white text-[10px] font-bold">
                          {product.badgeText}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectProduct(product)}
                      className="text-left text-xs font-medium text-[#0F1111] hover:text-[#C7511F] line-clamp-2 leading-snug cursor-pointer"
                    >
                      {product.title}
                    </button>

                    <div className="flex items-center gap-1 mt-1.5">
                      <div className="flex items-center text-[#DE7921]">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`w-3 h-3 ${
                              idx < Math.round(product.rating)
                                ? 'fill-[#DE7921]'
                                : 'text-zinc-300'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-[#007185] font-medium tabular-nums">
                        {product.reviewCount}
                      </span>
                    </div>

                    <div className="mt-2 flex items-baseline gap-0.5 text-[#0F1111]">
                      <span className="text-xs align-top">£</span>
                      <span className="text-xl font-bold leading-none tabular-nums">
                        {price.whole}
                      </span>
                      <span className="text-xs font-semibold align-top tabular-nums">
                        {price.pence}
                      </span>
                    </div>

                    {product.primeEligible && (
                      <div className="mt-1 flex items-center gap-1 text-[11px] font-bold text-[#00A8E1]">
                        <Check className="w-3 h-3 text-[#FF9900]" />
                        <span>prime</span>
                        <span className="text-[#565959] font-normal">FREE UK Delivery</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#E7E9EC] space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#565959]">
                      <span>{product.asin}</span>
                      <button
                        type="button"
                        onClick={() => setInspectProduct(product)}
                        className="text-[#007185] hover:text-[#C7511F] font-sans font-semibold cursor-pointer"
                      >
                        Quick Inspect
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => addToBasket(product.id)}
                      className="w-full py-1.5 text-[11px] font-semibold bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] text-[#0F1111] rounded-full cursor-pointer transition-colors"
                    >
                      {inBasketQty > 0
                        ? `Add to Basket (${inBasketQty} in Basket)`
                        : 'Add to Basket'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5. A+ Brand Story Module */}
        <div ref={storyRef} className="bg-white p-5 sm:p-6 border-b border-[#D5D9D9]">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-[#C7511F]" />
            <h4 className="text-sm font-bold text-[#0F1111] uppercase tracking-wide">
              From the Brand · Official A+ Story
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-[#F3F4F6] border border-[#D5D9D9] p-4">
            <div className={viewport === 'mobile' ? 'col-span-12' : 'md:col-span-5'}>
              <img
                src={store.brandStoryBgUrl}
                alt="From the Brand editorial"
                referrerPolicy="no-referrer"
                className={`w-full h-44 border border-[#D5D9D9] ${
                  isStudioPackshot(store.brandStoryBgUrl)
                    ? 'object-contain bg-white p-3'
                    : 'object-cover'
                }`}
              />
            </div>
            <div
              className={
                viewport === 'mobile' ? 'col-span-12 space-y-2' : 'md:col-span-7 space-y-2'
              }
            >
              <div className="text-xs font-mono uppercase tracking-wider text-[#565959]">
                {headerTextModule?.subhead ?? 'UK Distribution & Quality Assurance'}
              </div>
              <h5 className="text-base font-bold text-[#0F1111]">
                {headerTextModule?.heading ?? `${store.talentName} · Official UK Storefront`}
              </h5>
              <p className="text-xs text-[#333333] leading-relaxed italic">
                &ldquo;{store.brandStoryQuote}&rdquo;
              </p>
              {headerTextModule?.bodyCopy && (
                <p className="text-xs text-[#565959] leading-relaxed">
                  {headerTextModule.bodyCopy}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 6. Standard A+ 3-Column Feature Showcase */}
        {threeUpModule && (
          <div className="bg-white p-5 sm:p-6 border-b border-[#D5D9D9]">
            <h4 className="text-sm font-bold text-[#0F1111] mb-1">{threeUpModule.heading}</h4>
            <p className="text-xs text-[#565959] mb-4">{threeUpModule.subhead}</p>
            <div
              className={`grid gap-4 ${
                viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
              }`}
            >
              {(threeUpModule.features ?? []).map((feat, idx) => {
                const featImg = store.products[idx]?.imageUrl ?? threeUpModule.imageUrl;
                return (
                  <div key={idx} className="border border-[#D5D9D9] bg-[#FAFAFA] p-3 space-y-2">
                    <div className="aspect-square max-h-44 w-full overflow-hidden border border-[#E7E9EC] bg-white">
                      <img
                        src={featImg}
                        alt={feat.title}
                        referrerPolicy="no-referrer"
                        className={`w-full h-full ${
                          isStudioPackshot(featImg) ? 'object-contain bg-white p-2' : 'object-cover'
                        }`}
                      />
                    </div>
                    <div className="text-[10px] font-mono uppercase text-[#C7511F] font-semibold">
                      {feat.spec}
                    </div>
                    <div className="text-xs font-bold text-[#0F1111]">{feat.title}</div>
                    <p className="text-[11px] text-[#565959] leading-relaxed">{feat.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 7. Premium A+ Interactive Hotspot Explorer */}
        {hotspotModule && (
          <div className="bg-[#F7F8F8] p-5 sm:p-6 border-b border-[#D5D9D9]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h4 className="text-sm font-bold text-[#0F1111]">{hotspotModule.heading}</h4>
                <p className="text-xs text-[#565959]">
                  {hotspotModule.subhead} — Click hotspots on the product image to inspect specs
                </p>
              </div>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-[#232F3E] text-white">
                Premium A+ Hotspot Module
              </span>
            </div>

            <div
              className={`grid gap-4 ${
                viewport === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'
              }`}
            >
              <div
                className={
                  viewport === 'mobile'
                    ? 'col-span-12 relative border border-[#D5D9D9] bg-white overflow-hidden'
                    : 'md:col-span-7 relative border border-[#D5D9D9] bg-white overflow-hidden'
                }
              >
                <img
                  src={hotspotModule.imageUrl}
                  alt={hotspotModule.heading}
                  referrerPolicy="no-referrer"
                  className={`w-full h-64 ${
                    isStudioPackshot(hotspotModule.imageUrl)
                      ? 'object-contain bg-white p-3'
                      : 'object-cover'
                  }`}
                />
                {(hotspotModule.hotspots ?? []).map((spot, idx) => {
                  const isActive = activeHotspot?.id === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspotId(spot.id)}
                      style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 font-mono text-xs font-bold flex items-center justify-center transition-transform cursor-pointer ${
                        isActive
                          ? 'bg-[#FF6A00] text-black border-white scale-110 shadow-lg'
                          : 'bg-[#131921]/90 text-white border-white hover:bg-[#FF6A00] hover:text-black'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div
                className={
                  viewport === 'mobile'
                    ? 'col-span-12'
                    : 'md:col-span-5 flex flex-col justify-between bg-white border border-[#D5D9D9] p-4'
                }
              >
                <div className="space-y-3">
                  <div className="text-[11px] font-mono uppercase text-[#C7511F] font-semibold">
                    Selected Specification Pin
                  </div>
                  {activeHotspot ? (
                    <>
                      <div className="text-sm font-bold text-[#0F1111]">{activeHotspot.label}</div>
                      <p className="text-xs text-[#333333] leading-relaxed">
                        {activeHotspot.detail}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-[#565959]">
                      Select a pin to inspect fabric &amp; packaging tolerances.
                    </p>
                  )}
                </div>
                <div className="pt-3 mt-4 border-t border-[#E7E9EC] space-y-1.5">
                  {(hotspotModule.hotspots ?? []).map((spot, idx) => (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspotId(spot.id)}
                      className={`w-full text-left px-2.5 py-1.5 text-[11px] flex items-center gap-2 border cursor-pointer ${
                        activeHotspot?.id === spot.id
                          ? 'border-[#FF6A00] bg-orange-50 text-[#0F1111] font-semibold'
                          : 'border-[#E7E9EC] text-[#565959] hover:border-zinc-400'
                      }`}
                    >
                      <span className="font-mono font-bold text-[#C7511F]">#{idx + 1}</span>
                      <span>{spot.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 8. A+ ASIN Comparison Chart */}
        {store.products.length > 0 && (
          <div className="bg-white p-5 sm:p-6">
            <h4 className="text-sm font-bold text-[#0F1111] mb-3">
              Compare Official UK Storefront Items
            </h4>
            <div className="overflow-x-auto border border-[#D5D9D9]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F3F4F6] border-b border-[#D5D9D9]">
                    <th className="p-2.5 font-semibold text-[#565959]">Product</th>
                    <th className="p-2.5 font-semibold text-[#565959]">ASIN</th>
                    <th className="p-2.5 font-semibold text-[#565959]">Material / Formulation</th>
                    <th className="p-2.5 font-semibold text-[#565959]">UK Fulfilment</th>
                    <th className="p-2.5 font-semibold text-[#565959] text-right">RRP</th>
                  </tr>
                </thead>
                <tbody>
                  {store.products.map((prod) => (
                    <tr key={prod.id} className="border-b border-[#E7E9EC] last:border-b-0">
                      <td className="p-2.5 font-medium text-[#007185]">{prod.title}</td>
                      <td className="p-2.5 font-mono text-[#565959]">{prod.asin}</td>
                      <td className="p-2.5 text-[#333333]">{prod.material}</td>
                      <td className="p-2.5 text-[#333333]">{prod.dispatchHub}</td>
                      <td className="p-2.5 font-bold text-right tabular-nums text-[#0F1111]">
                        £{prod.priceGbp.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Product Detail Quick Inspect Modal */}
      {inspectProduct && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
                  Amazon.co.uk ASIN Quick Inspect · {inspectProduct.asin}
                </div>
                <h4 className="text-base font-bold text-zinc-900 dark:text-white mt-0.5">
                  {inspectProduct.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setInspectProduct(null)}
                className="p-1 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <img
                src={inspectProduct.imageUrl}
                alt={inspectProduct.title}
                referrerPolicy="no-referrer"
                className={`w-full h-52 border border-zinc-200 dark:border-zinc-800 ${
                  isStudioPackshot(inspectProduct.imageUrl)
                    ? 'object-contain bg-white p-2'
                    : 'object-cover'
                }`}
              />
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">Amazon UK Price:</span>{' '}
                  <span className="font-bold text-zinc-900 dark:text-white tabular-nums">
                    £{inspectProduct.priceGbp.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">Specification:</span>{' '}
                  <span className="font-medium text-zinc-900 dark:text-white">
                    {inspectProduct.material}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">Dispatch Hub:</span>{' '}
                  <span className="font-medium text-zinc-900 dark:text-white">
                    {inspectProduct.dispatchHub}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">Store Tab:</span>{' '}
                  <span className="font-medium text-zinc-900 dark:text-white">
                    {inspectProduct.categoryPage}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 dark:text-zinc-400">Rating:</span>{' '}
                  <span className="font-medium text-zinc-900 dark:text-white tabular-nums">
                    {inspectProduct.rating.toFixed(1)} ★ ({inspectProduct.reviewCount} reviews)
                  </span>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  addToBasket(inspectProduct.id);
                  setInspectProduct(null);
                  setBasketOpen(true);
                }}
                className="px-4 py-1.5 text-xs font-semibold bg-[#FFD814] hover:bg-[#F7CA00] border border-[#FCD200] text-[#0F1111] rounded-full cursor-pointer"
              >
                Add to UK Basket
              </button>
              <button
                type="button"
                onClick={() => setInspectProduct(null)}
                className="px-4 py-1.5 text-xs font-semibold bg-[#FF6A00] text-black cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Demo Basket Modal */}
      {basketOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0B0B0D] border border-zinc-200 dark:border-zinc-800 max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-3">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF6A00] font-semibold">
                  Amazon.co.uk Prime Preview Basket
                </div>
                <h4 className="text-base font-bold text-zinc-900 dark:text-white">
                  {brandWordmark} ({totalBasketQty} item{totalBasketQty === 1 ? '' : 's'})
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setBasketOpen(false)}
                className="p-1 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-black dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {basketItems.length === 0 ? (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 py-4">
                Your Amazon.co.uk preview basket is empty. Add any custom talent SKU from the storefront grid to test checkout packaging and ASIN subtotal calculation.
              </p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto">
                {basketItems.map(({ product, qty }) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-3 border border-zinc-200 dark:border-zinc-800 p-2.5"
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.title}
                      referrerPolicy="no-referrer"
                      className={`w-14 h-14 border border-zinc-200 dark:border-zinc-800 shrink-0 ${
                        isStudioPackshot(product.imageUrl)
                          ? 'object-contain bg-white p-1'
                          : 'object-cover'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                        {product.title}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
                        {product.asin} · £{product.priceGbp.toFixed(2)} each
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustBasketQty(product.id, -1)}
                        className="p-1 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-xs font-mono font-bold text-zinc-900 dark:text-white tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustBasketQty(product.id, 1)}
                        className="p-1 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustBasketQty(product.id, -qty)}
                        className="p-1 ml-1 text-zinc-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-zinc-200 dark:border-zinc-800 pt-3">
              <div className="text-xs text-zinc-600 dark:text-zinc-400">
                Subtotal (Amazon UK Prime):{' '}
                <span className="text-base font-bold text-zinc-900 dark:text-white tabular-nums">
                  £{totalBasketGbp.toFixed(2)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setBasketOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-[#FF6A00] text-black cursor-pointer"
              >
                Continue Storefront Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
