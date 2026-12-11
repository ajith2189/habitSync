import { cn } from "@/lib/utils";

const COLORS = [
  "bg-primary",
  "bg-purple-secondary",
  "bg-success",
  "bg-[#F59E0B]",
  "bg-[#EC4899]",
  "bg-[#06B6D4]",
  "bg-[#8B5CF6]",
  "bg-[#F97316]",
];

function hashName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

interface AvatarProps {
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
};

export default function Avatar({ name, size = "sm", className }: AvatarProps) {
  const colorClass = COLORS[hashName(name) % COLORS.length];
  const initials = getInitials(name);

  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0",
        SIZE_MAP[size],
        colorClass,
        className,
      )}
      title={name}
    >
      {initials}
    </div>
  );
}
