import {
  Dumbbell,
  BookOpen,
  Droplets,
  Flower2,
  GraduationCap,
  Target,
  Moon,
  Coffee,
  Heart,
  Music,
  Utensils,
  Code,
  Bike,
  Footprints,
  Pencil,
  Brain,
  Sunrise,
  type LucideIcon,
} from "lucide-react";

const ICON_KEYWORDS: [string[], LucideIcon][] = [
  [["gym", "workout", "exercise", "lift", "weight", "strength"], Dumbbell],
  [["read", "book"], BookOpen],
  [["water", "drink", "hydrat"], Droplets],
  [["meditat", "mindful", "yoga", "breath"], Flower2],
  [["run", "jog", "walk", "step"], Footprints],
  [["learn", "study", "language", "german", "french", "spanish", "course"], GraduationCap],
  [["code", "program", "develop", "hack"], Code],
  [["sleep", "bed", "rest", "night"], Moon],
  [["coffee", "tea", "morning routine"], Coffee],
  [["health", "vitamin", "medicine", "pill"], Heart],
  [["music", "piano", "guitar", "instrument", "practice"], Music],
  [["cook", "meal", "eat", "diet", "food", "nutrition"], Utensils],
  [["bike", "cycle", "cycling"], Bike],
  [["write", "journal", "diary", "blog"], Pencil],
  [["think", "puzzle", "brain", "focus"], Brain],
  [["morning", "wake", "early"], Sunrise],
];

export function getHabitIcon(habitName: string): LucideIcon {
  const lower = habitName.toLowerCase();
  for (const [keywords, icon] of ICON_KEYWORDS) {
    if (keywords.some((kw) => lower.includes(kw))) return icon;
  }
  return Target;
}
