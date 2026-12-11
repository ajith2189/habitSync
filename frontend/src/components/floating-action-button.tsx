import { Plus } from "lucide-react";

interface FABProps {
  onClick: () => void;
}

export default function FloatingActionButton({ onClick }: FABProps) {
  return (
    <button
      onClick={onClick}
      aria-label="Add new habit"
      className="fixed bottom-6 right-6 z-20 flex h-[64px] w-[64px] items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/30 transition-all hover:scale-105 hover:shadow-xl hover:shadow-primary/40 active:scale-95 lg:bottom-8 lg:right-8 lg:h-[68px] lg:w-[68px] max-lg:bottom-20"
    >
      <Plus className="h-7 w-7" strokeWidth={2.5} />
    </button>
  );
}
