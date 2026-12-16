const UK_MONTHS_NOMINATIVE = [
  "Січень",
  "Лютий",
  "Березень",
  "Квітень",
  "Травень",
  "Червень",
  "Липень",
  "Серпень",
  "Вересень",
  "Жовтень",
  "Листопад",
  "Грудень",
] as const;

const UK_MONTHS_GENITIVE = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
] as const;

export type MonthForm = "nominative" | "genitive";

export function getMonthName(
  monthIndex: number,
  locale: string,
  form: MonthForm = "nominative"
): string {
  const safeIndex = Math.min(11, Math.max(0, Math.round(monthIndex)));

  if (locale === "uk") {
    return form === "genitive"
      ? UK_MONTHS_GENITIVE[safeIndex]
      : UK_MONTHS_NOMINATIVE[safeIndex];
  }

  return new Intl.DateTimeFormat("en", { month: "long" }).format(
    new Date(2020, safeIndex, 1)
  );
}

export function getDaysLeftInMonth(date = new Date()): number {
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return Math.max(1, end.getDate() - date.getDate() + 1);
}

export function getPreviousMonthYear(date = new Date()): {
  mounth: string;
  year: string;
} {
  const previous = new Date(date.getFullYear(), date.getMonth() - 1, 1);
  return {
    mounth: String(previous.getMonth() + 1),
    year: String(previous.getFullYear()),
  };
}
