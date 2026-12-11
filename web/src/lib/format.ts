export function formatCurrency(value: number): string {
  return `${new Intl.NumberFormat("uk-UA").format(value)} ₴`;
}

interface FormatDateLabels {
  today?: string;
  yesterday?: string;
}

export function formatDate(
  iso: string,
  locale = "uk",
  labels: FormatDateLabels = {}
): string {
  const date = new Date(iso);
  const dateLocale = locale === "uk" ? "uk-UA" : "en-US";
  const todayLabel = labels.today ?? (locale === "uk" ? "Сьогодні" : "Today");
  const yesterdayLabel =
    labels.yesterday ?? (locale === "uk" ? "Вчора" : "Yesterday");
  const now = new Date("2026-12-07T12:00:00");
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  const time = date.toLocaleTimeString(dateLocale, {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (sameDay) return `${todayLabel}, ${time}`;
  if (isYesterday) return `${yesterdayLabel}, ${time}`;

  const dayMonth = date.toLocaleDateString(dateLocale, {
    day: "numeric",
    month: "short",
  });
  return `${dayMonth}, ${time}`;
}
