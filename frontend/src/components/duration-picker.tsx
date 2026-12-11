import { cn } from "@/lib/utils";
import { AUTOMATION_DAYS, FORMATION_DAYS } from "@/lib/habit-progress";

export type DurationChoice = "formation" | "automation" | "custom";

export const MIN_TARGET_DAYS = FORMATION_DAYS;
export const MAX_TARGET_DAYS = 365;

const OPTIONS: { value: DurationChoice; title: string; hint: string }[] = [
  { value: "formation", title: `${FORMATION_DAYS} days`, hint: "Build the habit" },
  { value: "automation", title: `${AUTOMATION_DAYS} days`, hint: "Make it automatic" },
  { value: "custom", title: "Custom", hint: "Your own deadline" },
];

export function resolveTargetDays(choice: DurationChoice, custom: string): number {
  if (choice === "formation") return FORMATION_DAYS;
  if (choice === "automation") return AUTOMATION_DAYS;
  return Number(custom);
}

export function isValidTargetDays(days: number): boolean {
  return Number.isInteger(days) && days >= MIN_TARGET_DAYS && days <= MAX_TARGET_DAYS;
}

interface DurationPickerProps {
  choice: DurationChoice;
  customDays: string;
  onChoiceChange: (choice: DurationChoice) => void;
  onCustomDaysChange: (days: string) => void;
}

export default function DurationPicker({
  choice,
  customDays,
  onChoiceChange,
  onCustomDaysChange,
}: DurationPickerProps) {
  const customInvalid =
    choice === "custom" && !isValidTargetDays(Number(customDays));

  return (
    <fieldset>
      <legend className="mb-1.5 block text-sm font-medium text-foreground">
        Challenge length
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className={cn(
              "cursor-pointer rounded-2xl border px-3 py-2.5 text-center transition-colors",
              "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/30",
              choice === option.value
                ? "border-primary bg-accent"
                : "border-input bg-background hover:bg-accent/50",
            )}
          >
            <input
              type="radio"
              name="duration"
              value={option.value}
              checked={choice === option.value}
              onChange={() => onChoiceChange(option.value)}
              className="sr-only"
            />
            <span className="block text-sm font-semibold text-foreground">
              {option.title}
            </span>
            <span className="block text-[11px] text-text-muted">
              {option.hint}
            </span>
          </label>
        ))}
      </div>

      {choice === "custom" && (
        <div className="mt-2.5">
          <label htmlFor="custom-days" className="sr-only">
            Number of days
          </label>
          <input
            id="custom-days"
            type="number"
            inputMode="numeric"
            min={MIN_TARGET_DAYS}
            max={MAX_TARGET_DAYS}
            value={customDays}
            onChange={(e) => onCustomDaysChange(e.target.value)}
            placeholder={`${MIN_TARGET_DAYS} to ${MAX_TARGET_DAYS} days`}
            aria-invalid={customInvalid}
            aria-describedby="custom-days-hint"
            className="block w-full rounded-2xl border border-input bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <p
            id="custom-days-hint"
            className={cn(
              "mt-1 text-xs",
              customInvalid ? "text-destructive" : "text-text-muted",
            )}
          >
            Choose between {MIN_TARGET_DAYS} and {MAX_TARGET_DAYS} days.
          </p>
        </div>
      )}

      <p className="mt-2 text-xs text-text-muted">
        On average a habit takes about {AUTOMATION_DAYS} days to feel
        automatic. Start with {FORMATION_DAYS} and extend later, or go straight
        for {AUTOMATION_DAYS}.
      </p>
    </fieldset>
  );
}
