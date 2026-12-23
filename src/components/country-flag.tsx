import { Globe2 } from "lucide-react";
import { GLOBAL_COUNTRY_CODE, isValidIsoCountryCode } from "@/lib/countries";
import { cn } from "@/lib/utils";

export function CountryFlag({
  code,
  className,
}: {
  code?: string | null;
  className?: string;
}) {
  if (!code || code.toUpperCase() === GLOBAL_COUNTRY_CODE || !isValidIsoCountryCode(code)) {
    return (
      <span
        className={cn(
          "inline-flex h-4 w-5 items-center justify-center rounded-[3px] bg-blue-50 text-blue-600 shrink-0",
          className
        )}
        aria-hidden="true"
      >
        <Globe2 className="h-3.5 w-3.5" />
      </span>
    );
  }

  return (
    <span
      className={cn(
        `fi fi-${code.toLowerCase()} inline-block h-4 w-5 rounded-[3px] border border-neutral-200/80 bg-cover shrink-0`,
        className
      )}
      aria-hidden="true"
    />
  );
}
