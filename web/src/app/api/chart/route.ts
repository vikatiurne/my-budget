import { NextResponse } from "next/server";
import { getStore } from "../_store";

export async function GET() {
  const store = getStore();
  return NextResponse.json(store.chartData);
}
