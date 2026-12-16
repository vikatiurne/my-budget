import type { IconType } from "react-icons";
import { AiOutlineInsurance } from "react-icons/ai";
import { FaRoad } from "react-icons/fa";
import { FaHotel, FaLandmarkDome } from "react-icons/fa6";
import { IoFastFoodOutline } from "react-icons/io5";
import { LuListPlus } from "react-icons/lu";
import { MdDirectionsTransit, MdOutlineSportsHandball } from "react-icons/md";

export type CategoryKey =
  | "hotels"
  | "transport"
  | "insurance"
  | "roadTax"
  | "landmarks"
  | "food"
  | "activities"
  | "other";

export interface CategoryDef {
  key: CategoryKey;
  icon: IconType;
  color: string;
}

export const CATEGORIES: CategoryDef[] = [
  { key: "hotels", icon: FaHotel, color: "#1f4d3f" },
  { key: "transport", icon: MdDirectionsTransit, color: "#d97a4a" },
  { key: "insurance", icon: AiOutlineInsurance, color: "#3b82f6" },
  { key: "roadTax", icon: FaRoad, color: "#a855f7" },
  { key: "landmarks", icon: FaLandmarkDome, color: "#14b8a6" },
  { key: "food", icon: IoFastFoodOutline, color: "#f5c542" },
  { key: "activities", icon: MdOutlineSportsHandball, color: "#ec4899" },
  { key: "other", icon: LuListPlus, color: "#64748b" },
];

export const CATEGORY_MAP = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<CategoryKey, CategoryDef>
);
