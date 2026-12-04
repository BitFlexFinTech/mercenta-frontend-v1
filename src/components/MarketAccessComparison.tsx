import React from 'react';

/**
 * MARKET ACCESS COMPARISON - the one reusable Infrastructure & VaaS comparison
 * matrix. Four market-entry routes compared factually across commercial,
 * operational and institutional criteria, in Mercenta's black / white /
 * safety-orange institutional aesthetic.
 *
 * ONE component, rendered once (homepage + optional preview) - never a
 * duplicate hardcoded table. Competitor / DIY figures are clearly labelled
 * "Typical UK Market Benchmarks" (illustrative, not Mercenta quotations).
 */

type Criteria =
  | 'model'
  | 'setupCost'
  | 'ongoing'
  | 'ipAndTrademark'
  | 'customsAndExport'
  | 'poStorefrontAds';

const ROWS: Array<{ key: Criteria; label: string }> = [
  { key: 'model', label: 'Model & 1P access' },
  { key: 'setupCost', label: 'Typical setup cost' },
  { key: 'ongoing', label: 'Ongoing partnership' },
  { key: 'ipAndTrademark', label: 'UKIPO & IP ownership' },
  { key: 'customsAndExport', label: 'Customs, export & compliance' },
  { key: 'poStorefrontAds', label: 'POs, Storefront & A+ & Ads' },
];

interface Column {
  name: string;
  highlight?: boolean;
  cells: Record<Criteria, string>;
}

const COLUMNS: readonly Column[] = [
  {
    name: 'Mercenta Partners (Cross-Border VaaS & Retail Infrastructure)',
    highlight: true,
    cells: {
      model:
        'Turnkey 1P Vendor Central access across 10 UK categories, built specifically for international & emerging-market exporters.',
      setupCost:
        '£1,500 one-off launch - Custom Amazon UK Storefront, A+ Content (up to 5 ASINs + Brand Story), Brand Registry, 1P onboarding, UKIPO trademark filing if needed, Ads Manager setup.',
      ongoing:
        'Aligned ongoing commercial retainer + performance revenue share, plus the brand committed Monthly Amazon Ads media budget, managed via Mercenta Ads Manager.',
      ipAndTrademark:
        'UKIPO trademark filing & UK Address for Service included; 100% brand IP ownership retained by the Brand Owner.',
      customsAndExport:
        'End-to-end origin-to-UK-shelf customs, compliance & PO orchestration. Auditable KYC/AML/UK compliance built for British Embassy, DBT & DFI/BII export programmes.',
      poStorefrontAds:
        'Automated Brand Storefront + SP-API A+ Content included in launch; dedicated Amazon Ads API campaign management.',
    },
  },
  {
    name: 'Traditional UK Vendor-as-a-Service',
    cells: {
      model:
        'Vendor-as-a-service, but typically requires brands to already hold a UK/EU entity, registered trademark and UK-landed stock.',
      setupCost:
        'Ongoing retainer + revenue share from the start (a setup figure is not normally quoted separately).',
      ongoing: 'Ongoing monthly retainer + revenue share.',
      ipAndTrademark:
        'Not included - the brand is normally expected to hold a registered trademark already.',
      customsAndExport:
        'Limited origin-to-UK customs/export infrastructure for emerging-market brands.',
      poStorefrontAds:
        'Varies; storefront/ad management is often an additional fee.',
    },
  },
{
    name: 'UK Amazon Creative & Ads Agencies',
    cells: {
      model:
        'Amazon content, creative and advertising services - no 1P Vendor Central wholesale access, no PO orchestration.',
      setupCost:
        '£3,500-£6,000+ typical UK agency setup (creative + launch), plus monthly retainers.',
      ongoing: 'Monthly retainers for ongoing creative and ad management.',
      ipAndTrademark: 'No UK customs or IP filing support.',
      customsAndExport: 'None - agency work stops at creative/advertising.',
      poStorefrontAds:
        'Creative + Ads only; no purchase-order orchestration, no Vendor Central access.',
    },
  },
  {
    name: 'Setting Up a UK Subsidiary Independently (DIY)',
    cells: {
      model:
        'You form a UK company and build UK retail operations yourself - then wait years for an invite-only Amazon Vendor Central account.',
      setupCost:
        '£15,000-£40,000+ independent UK entity, VAT/EORI & warehousing setup.',
      ongoing:
        'Internal ad buyers, warehousing, accounting and legal overhead run year-round.',
      ipAndTrademark:
        'You manage IP attorneys and UK trade mark registration yourself.',
      customsAndExport:
        'You arrange UK VAT/EORI, warehousing, import compliance and customs yourself.',
      poStorefrontAds:
        'Everything - POs, storefront, A+ and ads - is built and run in-house.',
    },
  },
];

function CellMarkup({ text }: { text: string }) {
  return <div className="text-sm leading-relaxed text-inherit">{text}</div>;
}

export function MarketAccessComparison() {
  return (
    <section aria-label="Infrastructure & VaaS comparison" className="border-t border-hairline px-6 py-20">
      <div className="mx-auto max-w-7xl">
        <p className="font-mono text-ds-label uppercase tracking-[0.22em] text-[var(--mr-accent)]">
          Infrastructure &amp; VaaS Comparison
        </p>
        <h2 className="mt-3 max-w-3xl font-display text-3xl font-extrabold tracking-tight text-[var(--mr-text-strong)] md:text-5xl">
          Your products on UK shelves without building a UK business
        </h2>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--mr-text-muted)]">
          One connected route from origin to UK shelf - four ways brands enter UK retail, compared across
          commercial, operational and institutional criteria.
        </p>
<div className="mt-10 overflow-x-auto rounded-2xl border border-hairline">
          <table className="w-full border-collapse text-left" role="table">
            <thead>
              <tr className="border-b border-hairline">
                <th scope="col" className="w-[16%] p-4 align-top font-mono text-ds-label uppercase tracking-wider text-[var(--mr-text-muted)]">
                  Criterion
                </th>
                {COLUMNS.map((c) => (
                  <th
                    key={c.name}
                    scope="col"
                    className={[
                      'w-[21%] p-4 align-top text-sm font-semibold',
                      c.highlight ? 'bg-[var(--mr-accent)] text-[var(--mr-on-accent)]' : 'text-[var(--mr-text-strong)]',
                    ].join(' ')}
                  >
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r, ri) => (
                <tr key={r.key} className={ri % 2 === 0 ? 'bg-[var(--mr-surface)]' : 'bg-[var(--mr-surface-hover)]'}>
                  <th scope="row" className="p-4 align-top font-mono text-ds-label uppercase tracking-wider text-[var(--mr-text-muted)]">
                    {r.label}
                  </th>
                  {COLUMNS.map((c) => (
                    <td
                      key={c.name}
                      className={[
                        'p-4 align-top',
                        c.highlight ? 'bg-[var(--mr-accent)] text-[var(--mr-on-accent)]' : 'text-[var(--mr-text-strong)]',
                      ].join(' ')}
                    >
                      <CellMarkup text={c.cells[r.key]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[var(--mr-text-muted)]">
          <span className="font-semibold text-[var(--mr-text-strong)]">Typical UK Market Benchmarks.</span>{' '}
          Competitor and DIY setup figures are illustrative typical UK market benchmarks for comparison, not
          Mercenta quotations and not a guarantee of any third party's pricing.
        </p>

        <div className="mt-10 grid gap-6 rounded-2xl bg-black p-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="font-mono text-ds-label uppercase tracking-[0.22em] text-[#FF6A00]">
              Export Programme &amp; Development Finance Alignment
            </p>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-white">
              Built to serve British Embassies / High Commissions (DBT) and Development Finance Institutions
              (including BII-backed export initiatives): auditable UK retail market access, 100% brand IP
              retention in the exporter&rsquo;s sole legal name, and a transparent, fixed-cost £1,500 entry
              with performance-aligned growth.
            </p>
          </div>
          <div className="rounded-xl border border-[#FF6A00]/40 px-5 py-4 text-center">
            <div className="font-display text-3xl font-extrabold text-[#FF6A00]">£1,500</div>
            <div className="mt-1 text-xs text-white/80">transparent one-off UK launch</div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default MarketAccessComparison;