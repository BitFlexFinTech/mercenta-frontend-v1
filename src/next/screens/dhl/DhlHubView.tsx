import React from 'react';
import { DhlMyDhlPortal } from './DhlMyDhlPortal';

export interface DhlHubViewProps {
  isSuperAdmin?: boolean;
}

export const DhlHubView: React.FC<DhlHubViewProps> = ({ isSuperAdmin }) => {
  return <DhlMyDhlPortal isSuperAdmin={isSuperAdmin} />;
};
