import React from "react";

interface BrandLogoProps {
  variant?: "light" | "dark" | "compact";
  subtitle?: string;
}

export function BrandLogo({ variant = "light", subtitle }: BrandLogoProps) {
  const isDark = variant === "dark";
  const imgSize = variant === "compact" ? "h-9 w-9" : "h-10 w-10";

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${imgSize} ul-logo-frame shrink-0 overflow-hidden rounded-xl border ${
          isDark ? "border-white/20 bg-white shadow-sm" : "border-orange-200/80 bg-white shadow-sm"
        } flex items-center justify-center p-0.5`}
      >
        <img
          src="/images/upright-link-logo.jpg"
          alt="Upright Link logo"
          className="h-full w-full object-contain"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`text-base font-extrabold tracking-tight ${
            isDark ? "text-white" : "text-[#1e242b]"
          }`}
        >
          UPRIGHT <span className="text-[#f5820d]">LINK</span>
        </span>
        {subtitle ? (
          <span
            className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.14em] ${
              isDark ? "text-slate-300" : "text-slate-500"
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
