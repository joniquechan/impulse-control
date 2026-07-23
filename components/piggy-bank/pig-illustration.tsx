import { cn } from "@/lib/utils";

export function PigIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("drop-shadow-md", className)}
      aria-hidden="true"
    >
      <ellipse cx="100" cy="168" rx="48" ry="8" fill="currentColor" className="text-foreground/10" />
      <path
        d="M148 78c10-2 22 8 20 20-1 8-8 14-16 15"
        stroke="currentColor"
        className="text-primary/70"
        strokeWidth="10"
        strokeLinecap="round"
      />
      <ellipse
        cx="100"
        cy="110"
        rx="62"
        ry="48"
        className="fill-primary/25 stroke-primary"
        strokeWidth="3"
      />
      <circle cx="68" cy="72" r="14" className="fill-primary/30 stroke-primary" strokeWidth="2.5" />
      <circle cx="132" cy="72" r="14" className="fill-primary/30 stroke-primary" strokeWidth="2.5" />
      <ellipse cx="100" cy="118" rx="22" ry="16" className="fill-primary/40 stroke-primary" strokeWidth="2" />
      <circle cx="92" cy="116" r="3.5" className="fill-foreground/50" />
      <circle cx="108" cy="116" r="3.5" className="fill-foreground/50" />
      <circle cx="82" cy="98" r="5" className="fill-foreground/70" />
      <circle cx="118" cy="98" r="5" className="fill-foreground/70" />
      <circle cx="83.5" cy="96.5" r="1.6" className="fill-background" />
      <circle cx="119.5" cy="96.5" r="1.6" className="fill-background" />
      <path
        d="M78 140c8 10 36 10 44 0"
        stroke="currentColor"
        className="text-primary"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect
        x="88"
        y="86"
        width="24"
        height="10"
        rx="5"
        className="fill-accent stroke-accent-foreground/20"
        strokeWidth="1"
      />
      <circle cx="58" cy="130" r="8" className="fill-primary/35 stroke-primary" strokeWidth="2" />
      <circle cx="142" cy="130" r="8" className="fill-primary/35 stroke-primary" strokeWidth="2" />
    </svg>
  );
}
