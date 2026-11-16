import {
  LandmarkIcon,
  type LucideIcon,
  PiggyBankIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import type { ServerAccount } from '@/hooks/use-server-accounts';

/** Each account type with its label and icon, in display order. */
export const accountTypes: {
  value: ServerAccount['type'];
  label: string;
  icon: LucideIcon;
}[] = [
  { value: 'CHECKING', label: 'Checking', icon: LandmarkIcon },
  { value: 'SAVINGS', label: 'Savings', icon: PiggyBankIcon },
  { value: 'CASH', label: 'Cash', icon: WalletIcon },
];
