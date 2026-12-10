import { create } from 'zustand';
import { KycStatus } from '@/features/onboarding/kyc/types';

export type EmailGateStatus = 'missing' | 'unverified';

// Keeps the shared KYC/email gates and their temporary email-verification state.
interface KycGateState {
  gateStatus: KycStatus | null;
  gateEntryPoint: string | null;
  emailGateStatus: EmailGateStatus | null;
  emailGateEntryPoint: string | null;
  openGate: (status: KycStatus, entryPoint: string) => void;
  closeGate: () => void;
  openEmailGate: (status: EmailGateStatus, entryPoint: string) => void;
  closeEmailGate: () => void;
}

export const useKycGateStore = create<KycGateState>((set) => ({
  gateStatus: null,
  gateEntryPoint: null,
  emailGateStatus: null,
  emailGateEntryPoint: null,
  openGate: (status, gateEntryPoint) =>
    set({
      gateStatus: status,
      gateEntryPoint,
      emailGateStatus: null,
      emailGateEntryPoint: null,
    }),
  closeGate: () => set({ gateStatus: null, gateEntryPoint: null }),
  openEmailGate: (status, emailGateEntryPoint) =>
    set({
      emailGateStatus: status,
      emailGateEntryPoint,
      gateStatus: null,
      gateEntryPoint: null,
    }),
  closeEmailGate: () => set({ emailGateStatus: null, emailGateEntryPoint: null }),
}));
