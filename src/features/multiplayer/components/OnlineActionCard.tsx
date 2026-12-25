
import { ArrowRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface OnlineActionCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  variant: 'yellow' | 'pink';
  onClick?: () => void;
  disabled?: boolean;
}

const variantStyles = {
  yellow: 'bg-[#FFD166]',
  pink: 'bg-[#FF85A1]',
};

export default function OnlineActionCard({
  title,
  description,
  icon: Icon,
  variant,
  onClick,
  disabled = false,
}: OnlineActionCardProps) {
  const isDisabled = disabled || !onClick;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      className={`
        group relative flex h-full w-full flex-col
        items-start gap-4 rounded-2xl border-2
        border-[#20202A] p-5 text-left text-[#20202A]
        shadow-[4px_4px_0px_#20202A]
        transition-all duration-200
        sm:p-6
        focus-visible:outline-2
        focus-visible:outline-offset-4
        focus-visible:outline-[#7C3AED]
        enabled:hover:-translate-y-1
        enabled:hover:shadow-[6px_6px_0px_#20202A]
        enabled:active:translate-x-1
        enabled:active:translate-y-1
        enabled:active:shadow-none
        disabled:cursor-not-allowed
        motion-reduce:transform-none
        motion-reduce:transition-none
        ${variantStyles[variant]}
      `}
    >
      <span
        className="
          flex h-14 w-14 items-center justify-center
          rounded-xl border-2 border-[#20202A]
          bg-white shadow-[2px_2px_0px_#20202A]
        "
      >
        <Icon size={28} strokeWidth={2.5} aria-hidden="true" />
      </span>

      <span className="flex flex-1 flex-col gap-2">
        <span className="text-xl font-extrabold sm:text-2xl">
          {title}
        </span>

        <span className="text-sm leading-relaxed sm:text-base">
          {description}
        </span>
      </span>

      <span className="mt-2 flex w-full items-center justify-between gap-2">
        <span
          className="
            rounded-lg border border-[#20202A]
            bg-white/70 px-3 py-1.5
            text-xs font-bold sm:text-sm
          "
        >
          {isDisabled ? 'Çok Yakında' : 'Başla'}
        </span>

        <ArrowRight
          size={22}
          aria-hidden="true"
          className="
            transition-transform
            group-enabled:group-hover:translate-x-1
            motion-reduce:transform-none
          "
        />
      </span>
    </button>
  );
}
