import { ArrowLeft, Building2, Download, Mail, User } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Reveal, Stagger, StaggerItem } from "@/components/shared/motion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getInitials } from "@/components/shared/user";
import { Button } from "@/components/ui/button";
import { DeleteAccountContainer } from "@/features/account/components/DeleteAccount.container";
import { getT } from "@/lib/i18n/server";
import { requireSession } from "@/server/services/session";

export const metadata: Metadata = { title: "Profile" };

const ProfilePage = async () => {
  const { user } = await requireSession("/profile");
  const t = await getT();
  const details = [
    { label: t("profile.fullName"), value: user.name, icon: User },
    { label: t("profile.email"), value: user.email, icon: Mail },
    { label: t("profile.company"), value: user.companyName || "—", icon: Building2 },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 text-muted-foreground"
      >
        <Link href="/dashboard">
          <ArrowLeft aria-hidden /> {t("common.backToDashboard")}
        </Link>
      </Button>
      <Reveal className="flex items-center gap-4">
        <Avatar className="size-16 ring-4 ring-primary/15">
          <AvatarFallback className="bg-gradient-to-br from-primary to-info text-lg font-semibold text-primary-foreground">
            {getInitials(user.name)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{user.name}</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
      </Reveal>
      <Stagger as="div" trigger="mount" className="space-y-4">
        <StaggerItem className="rounded-2xl border bg-card shadow-sm">
          <h2 className="border-b px-5 py-3 text-sm font-semibold">
            {t("profile.details")}
          </h2>
          <dl className="divide-y">
            {details.map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="flex items-center gap-3 px-5 py-3.5 text-sm"
              >
                <Icon aria-hidden className="size-4 text-muted-foreground" />
                <dt className="w-28 text-muted-foreground">{label}</dt>
                <dd className="min-w-0 truncate font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </StaggerItem>
        <StaggerItem className="rounded-2xl border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold">{t("profile.dataTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("profile.dataBody")}
          </p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            {/* A plain link: the route handler responds with a file download. */}
            <a href="/api/account/export" download>
              <Download aria-hidden /> {t("profile.dataButton")}
            </a>
          </Button>
        </StaggerItem>
        <StaggerItem className="rounded-2xl border border-danger/25 bg-danger-soft/40 p-5">
          <h2 className="text-sm font-semibold">{t("profile.deleteTitle")}</h2>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">
            {t("profile.deleteBody")}
          </p>
          <DeleteAccountContainer email={user.email} />
        </StaggerItem>
      </Stagger>
    </main>
  );
};

export default ProfilePage;
