import { Plus } from "lucide-react";
import { Card, CardContent } from "@/components/UI/card";

const scenarios = [
  {
    badge: "КЛАСИКА",
    title: "Правило 50/30/20",
    description: "50% обов'язкові витрати, 30% повсякденне, 20% накопичення.",
  },
  {
    badge: "ШВИДКИЙ СТАРТ",
    title: "Скопіювати минулий місяць",
    description: "Перенести структуру доходів, резервів та лімітів з листопада.",
  },
  {
    badge: "ІНДИВІДУАЛЬНО",
    title: "З нуля",
    description: "Створити чистий план і задати власні категорії та цілі.",
  },
];

export function EmptyState() {
  return (
    <Card className="border-dashed border-[#DDD6CA] bg-white/60">
      <CardContent className="px-6 py-14 sm:px-10">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F0EBE2] text-primary">
            <Plus className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-3xl font-bold tracking-tight text-foreground">
            Бюджет ще не налаштовано
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            Оберіть готовий сценарій старту, щоб ми розрахували ваш безпечний денний
            ліміт та відкрили дашборд витрат.
          </p>

          <div className="mt-10 grid gap-5 text-left md:grid-cols-3">
            {scenarios.map((s) => (
              <button
                key={s.title}
                type="button"
                className="group rounded-2xl border border-border bg-white p-6 text-left shadow-[0_2px_10px_rgba(31,77,63,0.03)] transition hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_8px_24px_rgba(31,77,63,0.08)]"
              >
                <span className="inline-flex rounded-md bg-muted px-2 py-1 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground">
                  {s.badge}
                </span>
                <h3 className="mt-4 text-xl font-semibold text-foreground">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {s.description}
                </p>
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
