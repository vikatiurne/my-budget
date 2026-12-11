"use client";

const LanguageSwitcher = ({
  onchange,
  locale,
}: {
  onchange: (newLanguage: "en" | "uk") => void;
  locale: string;
}) => {
  const toggleLanguage = () => {
    onchange(locale === "en" ? "uk" : "en");
  };

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label="Switch language"
      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-muted text-xs font-semibold uppercase text-foreground transition hover:bg-[#DDD6CA]"
    >
      {locale}
    </button>
  );
};

export default LanguageSwitcher;
