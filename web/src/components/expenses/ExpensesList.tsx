import { useExpenseQuery } from "@/hooks/useExpenseQuery";
import arrow from "../../../public/images/arrow.svg";
import Image from "next/image";
import React, { useState } from "react";
import ExpenseItem from "./ExpenseItem";
import DateRangePicker from "../UI/DateRangePicker";
import { defaultDatePeriod } from "@/utils/defaultDatePeriod";
import { IBudgetUpdate } from "@/types/types";
import { useAppTranslation } from "@/hooks/useAppTranslation";

interface ExpensesListProps {
  budget: IBudgetUpdate;
}

const ExpensesList: React.FC<ExpensesListProps> = ({ budget }) => {
  const [showList, setShowList] = useState<boolean>(true);
  const [page, setPage] = useState(1);

  const period = defaultDatePeriod();

  const [startDate, setStartDate] = useState<Date>(new Date(period.start));
  const [endDate, setEndDate] = useState<Date>(period.end);

  const handleDateStart = (date: Date) => {
    setStartDate(date);
    setPage(1);
  };
  const handleDateEnd = (date: Date) => {
    setEndDate(date);
    setPage(1);
  };

  const handleResetDate = () => {
    setStartDate(new Date(period.start));
    setEndDate(period.end);
    setPage(1);
  };

  const { data, isPending, isFetching } = useExpenseQuery(
    budget._id,
    startDate,
    endDate,
    page
  );
  const expenses = data?.items ?? [];

  const showExpensesListHandler = () => setShowList((prev) => !prev);

  const { tm, tb } = useAppTranslation();

  if (isPending)
    return <p className="pt-8 text-center text-xl">{tm("loading")}</p>;

  return (
    <div>
      <div className="flex items-center gap-4 flex-wrap-reverse mb-6">
        <button
          className="flex gap-2 mb-2 cursor-pointer"
          onClick={showExpensesListHandler}
        >
          <p className="underline">{tb("yuorExpensesForPeriod")}</p>
          <Image
            src={arrow}
            alt="arrow"
            className={`transition-rotate duration-300 ease-in-out ${
              showList ? "transform rotate-180 " : ""
            }`}
          />
        </button>

        <div className="flex flex-wrap justify-center items-center gap-4">
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            handleDateStart={handleDateStart}
            handleDateEnd={handleDateEnd}
          />
          {(startDate?.getTime() !== new Date(period.start).getTime() ||
            endDate?.getTime() !== new Date(period.end).getTime()) && (
            <button
              onClick={handleResetDate}
              className="w-full rounded bg-[#daa520] px-4 py-2 text-sm uppercase text-white shadow-md cursor-pointer sm:w-auto"
            >
              {tb("resetPeriod")}
            </button>
          )}
        </div>
      </div>

      {expenses.length > 0 ? (
        <ul>
          {expenses.map((exp) => (
            <li
              key={exp._id}
              className={`mb-2 p-2 flex items-center justify-between shadow  ${
                showList ? "block" : "hidden"
              }`}
            >
              <ExpenseItem exp={exp} />
            </li>
          ))}
        </ul>
      ) : null}
      {(page > 1 || data?.hasMore) && (
        <div className="mb-6 flex flex-col items-stretch gap-2 sm:flex-row sm:justify-center sm:gap-4">
          <button
            type="button"
            disabled={page === 1 || isFetching}
            onClick={() => setPage((currentPage) => currentPage - 1)}
            className="w-full rounded bg-[#daa520] px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {tb("previousPage")}
          </button>
          <span className="self-center text-center">{page}</span>
          <button
            type="button"
            disabled={!data?.hasMore || isFetching}
            onClick={() => setPage((currentPage) => currentPage + 1)}
            className="w-full rounded bg-[#daa520] px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {tb("nextPage")}
          </button>
        </div>
      )}
    </div>
  );
};

export default ExpensesList;
