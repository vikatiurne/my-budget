export function formatCurrency(value: number): string {
  return `${new Intl.NumberFormat("uk-UA").format(value)} ₴`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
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

  const time = date.toLocaleTimeString("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (sameDay) return `Сьогодні, ${time}`;
  if (isYesterday) return `Вчора, ${time}`;

  const dayMonth = date.toLocaleDateString("uk-UA", {
    day: "numeric",
    month: "short",
  });
  return `${dayMonth}, ${time}`;
}
