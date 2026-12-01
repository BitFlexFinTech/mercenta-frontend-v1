/**
 * §PHASE 3 — the fulfilment (3PL) seam's public surface: the deterministic Supply
 * Route Profile, the fail-closed Logistics Escalation Engine, and the mock-first
 * **WePrep** adapter. Import from here.
 *
 * The WePrep adapter follows the SAME mock-first policy as the DHL and Palletline
 * seams: callers NEVER decide mock vs real themselves. When a verified, non-sandbox
 * connection exists in the Integrations wizard the real Edge-Function-backed client
 * is returned; anything else — including a sandbox connection and an explicit
 * `mock:` secretRef — returns the fully functional MOCK client with identical
 * signatures and shapes. Swapping mock → real later means entering real
 * credentials in the wizard — zero code changes elsewhere. A `mock:` secret ref is
 * never forwarded to a live transport.
 */
import type { FetchLike } from '@/lib/spapi/client';
import {
  createWePrepClient,
  type WePrepClient,
  type WePrepCredentials,
} from './client';
import { createMockWePrepClient } from './mockClient';
import { isMockWePrepSecret } from './transform';

export type {
  FreightMode,
  RouteVariability,
  SupplyRouteInput,
  SupplyRouteProfile,
} from './supplyRoute';
export { SUPPLY_ROUTE_BASIS, buildSupplyRouteProfile } from './supplyRoute';
export type { SupplyRouteRecordInput } from './routeFromRecords';
export {
  ROUTE_DERIVATION_BASIS,
  deriveSupplyRouteInput,
  freightModeForShipmentStatus,
} from './routeFromRecords';
export type {
  LogisticsRouteDecision,
  LogisticsEscalationInput,
  LogisticsEscalationResult,
} from './escalation';
export { evaluateLogisticsEscalation } from './escalation';

export type {
  WePrepClient,
  WePrepCredentials,
  WePrepInboundMilestone,
  WePrepDispatchMilestone,
  WePrepInboundReceiptInput,
  WePrepInboundReceiptResult,
  WePrepInboundReceiptStatusResult,
  WePrepInventoryLevelResult,
  WePrepDispatchInput,
  WePrepDispatchResult,
  WePrepDispatchStatusResult,
  WePrepInvoiceResult,
} from './client';
export {
  DELTA_DISPATCH_MILESTONE_TO_STATUS,
  weprepDispatchMilestoneToShipmentStatus,
  STATUS_TO_DELTA_LABEL,
  DELTA_MOCK_CREDENTIALS,
  isMockWePrepSecret,
} from './transform';
export {
  resetMockWePrepState,
  simulateWePrepTransientFailure,
  mockDispatchForReference,
  mockWePrepCost,
  mockWePrepInventoryLevel,
} from './mockClient';

export interface WePrepConnectionInput {
  credentials: WePrepCredentials | null;
  edgeFunctionBase: string;
}

export function createWePrepClientForConnection(
  input: WePrepConnectionInput
): { client: WePrepClient; mode: 'real' | 'mock' } {
  const { credentials, edgeFunctionBase } = input;
  if (credentials && credentials.verified && !isMockWePrepSecret(credentials.secretRef)) {
    return { client: createWePrepClient(() => credentials, edgeFunctionBase), mode: 'real' };
  }
  return { client: createMockWePrepClient(), mode: 'mock' };
}

/** Transport-injectable variant for automated tests. */
export function createWePrepClientForConnectionWithTransport(
  input: WePrepConnectionInput,
  transport: FetchLike
): { client: WePrepClient; mode: 'real' | 'mock' } {
  const { credentials, edgeFunctionBase } = input;
  if (credentials && credentials.verified && !isMockWePrepSecret(credentials.secretRef)) {
    return {
      client: createWePrepClient(() => credentials, edgeFunctionBase, transport),
      mode: 'real',
    };
  }
  return { client: createMockWePrepClient(), mode: 'mock' };
}
