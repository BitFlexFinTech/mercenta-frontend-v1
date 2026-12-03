import { useCallback, useEffect, useState } from 'react';
import {
  createMarketingEmailCampaign,
  createMarketingSocialPost,
  fetchAdminOverview,
  fetchMarketingStudio,
  updateMarketingSocialStatus,
  type EmailCampaignDto,
  type SocialPostDto,
  type UnifiedTenantDto,
} from '@/lib/api/platformClient';
import { LoadingRows } from '@/next/components/ConsolePrimitives';
import { MarketingStudioView } from './MarketingStudioView';

export function MarketingStudioScreen() {
  const [loading, setLoading] = useState(true);
  const [socialPosts, setSocialPosts] = useState<SocialPostDto[]>([]);
  const [emailCampaigns, setEmailCampaigns] = useState<EmailCampaignDto[]>([]);
  const [tenants, setTenants] = useState<UnifiedTenantDto[]>([]);

  const load = useCallback(async () => {
    try {
      const [studio, overview] = await Promise.all([
        fetchMarketingStudio(),
        fetchAdminOverview('all'),
      ]);
      setSocialPosts(studio.socialPosts);
      setEmailCampaigns(studio.emailCampaigns);
      setTenants(overview.tenants);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && socialPosts.length === 0) {
    return <LoadingRows rows={6} />;
  }

  return (
    <MarketingStudioView
      socialPosts={socialPosts}
      emailCampaigns={emailCampaigns}
      tenants={tenants}
      onCreateSocial={async (payload) => {
        const res = await createMarketingSocialPost(payload);
        setSocialPosts((prev) => [res.post, ...prev]);
      }}
      onUpdateSocialStatus={async (id, status) => {
        const res = await updateMarketingSocialStatus(id, status);
        setSocialPosts((prev) => prev.map((p) => (p.id === id ? res.post : p)));
      }}
      onCreateEmail={async (payload) => {
        const res = await createMarketingEmailCampaign(payload);
        setEmailCampaigns((prev) => [res.emailCampaign, ...prev]);
      }}
    />
  );
}
