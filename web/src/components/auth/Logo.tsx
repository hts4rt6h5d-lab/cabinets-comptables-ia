import { ScanIcon } from "@phosphor-icons/react/dist/ssr";

export function Logo({
  subtitle,
  className,
}: {
  subtitle?: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-2.5 ${className ?? ""}`}>
      <div className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-[10px] border border-accent bg-[linear-gradient(150deg,var(--color-accent-900),var(--color-surface))]">
        <ScanIcon size={20} weight="fill" className="text-accent" />
      </div>
      <div>
        <div className="text-[19px] leading-none font-semibold tracking-[-0.02em]">
          Assistant Comptable IA
        </div>
        {subtitle ? (
          <div className="mt-[-2px] text-xs text-neutral-500">{subtitle}</div>
        ) : null}
      </div>
    </div>
  );
}
