import { useState } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCreateHabit, useCurrentUser, useAddMember } from "@/hooks/use-habits";
import { getHabitIcon } from "@/lib/icons";
import {
  isValidTargetDays,
  resolveTargetDays,
  type DurationChoice,
} from "@/lib/habit-progress";
import DurationPicker from "./duration-picker";
import {
  Dumbbell,
  BookOpen,
  Droplets,
  Flower2,
  Footprints,
  GraduationCap,
  Code,
  Target,
  type LucideIcon,
} from "lucide-react";

const ICON_OPTIONS: { icon: LucideIcon; label: string }[] = [
  { icon: Target, label: "General" },
  { icon: Dumbbell, label: "Fitness" },
  { icon: BookOpen, label: "Reading" },
  { icon: Droplets, label: "Hydration" },
  { icon: Flower2, label: "Wellness" },
  { icon: Footprints, label: "Activity" },
  { icon: GraduationCap, label: "Learning" },
  { icon: Code, label: "Coding" },
];

export default function CreateHabitDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState<DurationChoice>("formation");
  const [customDays, setCustomDays] = useState("");
  const createHabit = useCreateHabit();
  const addMember = useAddMember();
  const { data: user } = useCurrentUser();

  const PreviewIcon = name.trim() ? getHabitIcon(name) : Target;

  const targetDays = resolveTargetDays(duration, customDays);
  const durationValid = isValidTargetDays(targetDays);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !user || !durationValid) return;

    const habit = await createHabit.mutateAsync({
      name: name.trim(),
      description: description.trim() || undefined,
      targetDays,
    });

    await addMember.mutateAsync({
      habit_ID: habit.ID,
      user_ID: user.ID,
    });

    setName("");
    setDescription("");
    setDuration("formation");
    setCustomDays("");
    onClose();
  };

  if (!open) return null;

  const isPending = createHabit.isPending || addMember.isPending;
  const error = createHabit.error || addMember.error;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/15 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="mx-4 w-full max-w-md rounded-3xl bg-card p-6 shadow-xl"
        style={{ animation: "scale-in 0.2s ease-out" }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-foreground">
            Create New Habit
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted hover:bg-accent hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Icon Preview */}
          <div className="flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-primary">
              <PreviewIcon className="h-8 w-8" />
            </div>
          </div>

          {/* Icon Suggestions */}
          <div className="flex justify-center gap-2 flex-wrap">
            {ICON_OPTIONS.map(({ icon: Ic, label }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (!name.trim()) {
                    setName(label === "General" ? "" : label);
                  }
                }}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-xl transition-all",
                  "text-muted-foreground hover:bg-accent hover:text-primary",
                )}
                title={label}
              >
                <Ic className="h-4 w-4" />
              </button>
            ))}
          </div>

          <div>
            <label
              htmlFor="habit-name"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Habit Name
            </label>
            <input
              maxLength={200}
              id="habit-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Morning Run, Read, Drink Water"
              autoFocus
              required
              className="block w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="habit-desc"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Description
              <span className="ml-1.5 font-normal text-text-muted">
                (optional)
              </span>
            </label>
            <textarea
              maxLength={1000}
              id="habit-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this habit involve?"
              rows={2}
              className="block w-full resize-none rounded-2xl border border-input bg-background px-4 py-3 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors"
            />
          </div>

          <DurationPicker
            choice={duration}
            customDays={customDays}
            onChoiceChange={setDuration}
            onCustomDaysChange={setCustomDays}
          />

          {error && (
            <p className="text-sm text-destructive">{error.message}</p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-2xl px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-accent transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending || !name.trim() || !durationValid}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-primary/90 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {isPending ? "Creating..." : "Create Habit"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
