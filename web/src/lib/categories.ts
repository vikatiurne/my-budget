import {
  Activity,
  Armchair,
  Briefcase,
  Bus,
  Car,
  Cigarette,
  CreditCard,
  Gift,
  GraduationCap,
  Hammer,
  HandHeart,
  HeartPulse,
  Home,
  Laptop,
  Monitor,
  MoreHorizontal,
  PartyPopper,
  PawPrint,
  PieChart,
  PiggyBank,
  Pill,
  Plane,
  RotateCcw,
  Shirt,
  ShoppingCart,
  Smartphone,
  Smile,
  Sparkles,
  Store,
  TrendingUp,
  Utensils,
  Wine,
  type LucideIcon,
} from "lucide-react";

export interface Category {
  id: string;
  label: string;
  icon: string;
}

export const EXPENSE_CATEGORIES: Category[] = [
  { id: "groceries", label: "Продукти", icon: "ShoppingCart" },
  { id: "restaurants", label: "Заклади", icon: "Utensils" },
  { id: "communication", label: "Зв'язок", icon: "Smartphone" },
  { id: "education", label: "Освіта", icon: "GraduationCap" },
  { id: "housing", label: "Житло", icon: "Home" },
  { id: "kids", label: "Діти", icon: "Smile" },
  { id: "clothing", label: "Одяг", icon: "Shirt" },
  { id: "car", label: "Авто", icon: "Car" },
  { id: "transport", label: "Транспорт", icon: "Bus" },
  { id: "beauty", label: "Краса", icon: "Sparkles" },
  { id: "sport", label: "Спорт", icon: "Activity" },
  { id: "alcohol", label: "Алкоголь", icon: "Wine" },
  { id: "tobacco", label: "Тютюн", icon: "Cigarette" },
  { id: "health", label: "Здоров'я", icon: "HeartPulse" },
  { id: "medicine", label: "Медикаменти", icon: "Pill" },
  { id: "pets", label: "Тварини", icon: "PawPrint" },
  { id: "repair", label: "Ремонт", icon: "Hammer" },
  { id: "goods", label: "Товари", icon: "Monitor" },
  { id: "entertainment", label: "Розваги", icon: "PartyPopper" },
  { id: "gifts", label: "Подарунки", icon: "Gift" },
  { id: "travel", label: "Подорожі", icon: "Plane" },
  { id: "furniture", label: "Меблі", icon: "Armchair" },
  { id: "charity", label: "Благодійність", icon: "HandHeart" },
  { id: "savings", label: "Заощадження", icon: "PiggyBank" },
  { id: "other", label: "Інше", icon: "MoreHorizontal" },
];

export const INCOME_CATEGORIES: Category[] = [
  { id: "salary", label: "Зарплата", icon: "Briefcase" },
  { id: "freelance", label: "Фриланс", icon: "Laptop" },
  { id: "bonus", label: "Бонус / Премія", icon: "Gift" },
  { id: "gift", label: "Подарунок", icon: "Gift" },
  { id: "investments", label: "Інвестиції", icon: "TrendingUp" },
  { id: "dividends", label: "Дивіденди", icon: "PieChart" },
  { id: "rental", label: "Оренда", icon: "Home" },
  { id: "business", label: "Бізнес", icon: "Store" },
  { id: "cashback", label: "Кешбек", icon: "CreditCard" },
  { id: "refund", label: "Повернення", icon: "RotateCcw" },
  { id: "other_income", label: "Інше", icon: "MoreHorizontal" },
];

export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  ShoppingCart,
  Utensils,
  Smartphone,
  GraduationCap,
  Home,
  Smile,
  Shirt,
  Car,
  Bus,
  Sparkles,
  Activity,
  Wine,
  Cigarette,
  HeartPulse,
  Pill,
  PawPrint,
  Hammer,
  Monitor,
  PartyPopper,
  Gift,
  Plane,
  Armchair,
  HandHeart,
  PiggyBank,
  MoreHorizontal,
  Briefcase,
  Laptop,
  TrendingUp,
  PieChart,
  Store,
  CreditCard,
  RotateCcw,
};

export function getCategoryById(id: string | undefined): Category | undefined {
  return EXPENSE_CATEGORIES.find((category) => category.id === id);
}

export function getCategoryByLabel(
  label: string | undefined
): Category | undefined {
  return EXPENSE_CATEGORIES.find((category) => category.label === label);
}

export function getIncomeCategoryById(
  id: string | undefined
): Category | undefined {
  return INCOME_CATEGORIES.find((category) => category.id === id);
}

export function getIncomeCategoryByLabel(
  label: string | undefined
): Category | undefined {
  return INCOME_CATEGORIES.find((category) => category.label === label);
}

export function getCategoryIcon(iconName: string | undefined): LucideIcon {
  return (iconName && CATEGORY_ICON_MAP[iconName]) || MoreHorizontal;
}
