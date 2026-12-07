import { NextResponse } from "next/server";
import { getStore } from "../../_store";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const store = getStore();
  const index = store.transactions.findIndex((t) => t.id === id);

  if (index === -1) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const [removed] = store.transactions.splice(index, 1);
  store.budget.currentExpenses = Math.max(0, store.budget.currentExpenses - removed.amount);
  store.budget.freePool += removed.amount;

  return new NextResponse(null, { status: 204 });
}
