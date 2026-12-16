import dotenv from "dotenv";
import mongoose from "mongoose";
import Budget from "../models/Budget";
import { connectDB } from "../db";

dotenv.config();

const LEGACY_UNIQUE_INDEX = "name_1";

async function migrateBudgetIndexes(): Promise<void> {
  await connectDB();

  try {
    const collection = Budget.collection;
    const before = await collection.indexes();
    console.log("Поточні індекси budgets:", before);

    const missingUser = await collection.countDocuments({
      user_id: { $exists: false },
    });
    if (missingUser > 0) {
      throw new Error(
        `Знайдено ${missingUser} бюджетів без user_id. Міграцію зупинено.`
      );
    }

    const duplicates = await collection
      .aggregate<{
        _id: { user_id: mongoose.Types.ObjectId; name: string };
        count: number;
      }>([
        {
          $group: {
            _id: { user_id: "$user_id", name: "$name" },
            count: { $sum: 1 },
          },
        },
        { $match: { count: { $gt: 1 } } },
      ])
      .toArray();

    if (duplicates.length > 0) {
      console.error("Дублікати user_id + name:", duplicates);
      throw new Error(
        "Знайдено дублікати бюджетів у межах одного користувача. Міграцію зупинено."
      );
    }

    const unsafeUniqueIndexes = before.filter(
      (index) =>
        index.unique &&
        !Object.keys(index.key).includes("user_id") &&
        index.name !== LEGACY_UNIQUE_INDEX
    );
    if (unsafeUniqueIndexes.length > 0) {
      console.error("Небезпечні уникальні індекси:", unsafeUniqueIndexes);
      throw new Error(
        "Знайдено інші уникальні індекси без user_id. Міграцію зупинено."
      );
    }

    const legacyIndex = before.find(
      (index) => index.name === LEGACY_UNIQUE_INDEX
    );
    if (legacyIndex) {
      await collection.dropIndex(LEGACY_UNIQUE_INDEX);
      console.log(`Видалено застарілий індекс ${LEGACY_UNIQUE_INDEX}.`);
    }

    await Budget.syncIndexes();

    const after = await collection.indexes();
    console.log("Оновлені індекси budgets:", after);

    const hasUserScopedUniqueIndex = after.some(
      (index) =>
        index.unique &&
        Object.keys(index.key).includes("user_id") &&
        Object.keys(index.key).includes("name")
    );
    if (!hasUserScopedUniqueIndex) {
      throw new Error("Не знайдено складений уникальний індекс user_id + name.");
    }

    console.log("Міграцію індексів бюджетів успішно завершено.");
  } finally {
    await mongoose.disconnect();
  }
}

migrateBudgetIndexes().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
