"use client";

import { Check, Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createT, LOCALES, type Locale } from "@/lib/i18n";
import { useLocale, useT } from "@/lib/i18n/client";

import { setLocaleAction } from "../actions";

/** Header language switcher (12.2): stores the preference, then re-renders Server Components in that language. */
export const LanguageSwitcher = () => {
  const router = useRouter();
  const locale = useLocale();
  const t = useT();
  const [isPending, startTransition] = useTransition();
  const current = LOCALES.find((option) => option.value === locale) ?? LOCALES[0];

  const choose = (next: Locale) => {
    if (next === locale) return;
    startTransition(async () => {
      const result = await setLocaleAction({ locale: next }).catch(() => null);
      if (!result?.success) {
        toast.error(t("errors.generic"));
        return;
      }
      router.refresh();
      toast.success(createT(next)("header.languageChanged"));
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-7 gap-1 rounded-full px-2.5 text-xs" disabled={isPending} aria-label={`${t("header.language")}: ${current.label}`}>
          <Languages aria-hidden className="size-3.5" />
          {current.short}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t("header.language")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LOCALES.map((option) => (
          <DropdownMenuItem key={option.value} lang={option.htmlLang} onSelect={() => choose(option.value)}>
            {option.label}
            {option.value === locale && <Check aria-hidden className="ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
