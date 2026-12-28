import { LanguageSwitcher } from "@/features/i18n/components/LanguageSwitcher";

import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { UserMenu } from "./UserMenu";

interface AppHeaderProps {
  user: { name: string; email: string };
}

/** Global header for authenticated screens (FR-GLB-01). */
export const AppHeader = ({ user }: AppHeaderProps) => (
  <header className="sticky top-0 z-40 border-b border-glass-border bg-background">
    <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
      <Logo href="/dashboard" compact />
      <div className="flex items-center gap-1.5">
        <LanguageSwitcher />
        <ThemeToggle />
        <UserMenu user={user} />
      </div>
    </div>
  </header>
);
