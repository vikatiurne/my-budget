"use client";
import { ErrorResponse, IBudgetUpdate } from "@/types/types";
import { AxiosError } from "axios";
import React, { useState } from "react";

import IncomesList from "../incomes/IncomesList";
import AddBudgetForm from "./AddBudgetForm";
import AddIncome from "../incomes/AddIncome";
import CategoryExpenses from "../expenses/CategoryExpenses";
import ExpensesList from "../expenses/ExpensesList";
import { useAppTranslation } from "@/hooks/useAppTranslation";

interface BudgetInfoProps {
  data: IBudgetUpdate | null;
  error: AxiosError<ErrorResponse> | null;
}

const BudgetInfo: React.FC<BudgetInfoProps> = ({ data, error }) => {
  const [showExpenses, setShowExpenses] = useState<boolean>(true);
  const { tbg, tm, tb } = useAppTranslation();
  const budgetName = data?.name.includes("monthly")
    ? tbg("monthlyBudget")
    : data?.name;

  if (error) {
    return (
      <p className="mb-8 text-center">{tm("budgetLoadError")}</p>
    );
  }
  if (!data) {
    return (
      <>
        <p className="mb-8 text-center">{tm("noBudget")}</p>
        <AddBudgetForm />
      </>
    );
  }

  return (
    <>
      <div>
        <h4 className="mb-4 text-2xl text-center">
          {budgetName} : {data.budget} ₴
        </h4>
        <div className="mb-6 grid grid-cols-2 gap-3 sm:flex sm:items-center sm:justify-around sm:gap-4">
          <button
            onClick={() => setShowExpenses(false)}
            className={`w-full rounded-b-md px-6 py-1 uppercase bg-[#856a25] text-amber-50 hover:bg-[#88784f] cursor-pointer sm:w-auto ${
              !showExpenses && "underline"
            }`}
          >
            {tb("incomes")}
          </button>
          <button
            onClick={() => setShowExpenses(true)}
            className={`w-full rounded-b-md px-4 py-1 uppercase bg-[#d1ab4b] text-amber-50 hover:bg-[#88784f] cursor-pointer sm:w-auto ${
              showExpenses && "underline"
            }`}
          >
            {tb("expenses")}
          </button>
        </div>
      </div>
      {!showExpenses ? (
        <>
          <AddIncome sum={data.budget} budgetData={data} />
          <IncomesList budgetData={data} />
        </>
      ) : (
        <>
          <CategoryExpenses budget={data} />
          <ExpensesList budget={data} />
        </>
      )}
    </>
  );
};

export default BudgetInfo;
