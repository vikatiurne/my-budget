import Image from "next/image";
import React, { useState } from "react";
import edit from "../../../public/images/edit.svg";
import { IExpense } from "@/types/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateExpense } from "@/utils/api";
import { useForm } from "react-hook-form";
import Popap from "../UI/Popap";
import { useAppTranslation } from "@/hooks/useAppTranslation";

interface EditExpenseProps {
  expense: IExpense;
}

const EditExpense: React.FC<EditExpenseProps> = ({ expense }) => {
  const [showPopap, setShowPopap] = useState(false);

  const { register, handleSubmit, reset } = useForm<IExpense>({
    defaultValues: {
      title: expense.title,
      price: expense.price,
    },
  });

  const queryClient = useQueryClient();

  const editExpenseMutation = useMutation({
    mutationFn: (data: IExpense) =>
      updateExpense(expense._id, expense.budget_id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expense"] });
      queryClient.invalidateQueries({ queryKey: ["budget"] });
    },
  });

  const handleEdit = () => setShowPopap(true);

  const onSubmit = (data: IExpense) => {
    editExpenseMutation.mutate(data);
    reset(data);
    setShowPopap(false);
  };

  const { te, tm, ti, tb } = useAppTranslation();

  return (
    <>
      <Image
        src={edit}
        alt="edit"
        className="w-5 cursor-pointer"
        onClick={handleEdit}
      />
      {showPopap && (
        <Popap active={showPopap} setActive={() => setShowPopap(false)}>
          <h6 className="text-white text-center mb-4 uppercase">
            {te("editExpense")}
          </h6>
          <form onSubmit={handleSubmit(onSubmit)} className="">
            <div className="flex gap-4 items-center mb-4">
              <input
                className=" p-2 block w-1/2  border-gray-300 outline-none rounded shadow-sm  bg-yellow-50 text-black"
                placeholder={ti("expenseSourse")}
                type="text"
                {...register("title", { required: tm("required") })}
              />
              <input
                className=" p-2 block w-1/2 border-gray-300 outline-none rounded shadow-sm bg-yellow-50 text-black"
                type="number"
                placeholder={ti("sum")}
                {...register("price", { required: tm("required") })}
              />
            </div>
            <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:items-center sm:justify-center">
              <button
                type="submit"
                className="w-full rounded bg-blue-200 px-4 py-2 text-[#6e5514] shadow cursor-pointer hover:bg-blue-300 hover:text-white sm:w-auto"
              >
                {tb("save")}
              </button>
              <button
                type="button"
                onClick={() => setShowPopap(false)}
                className="w-full rounded bg-yellow-200 px-2.5 py-2 text-[#6e5514] shadow cursor-pointer hover:bg-yellow-300 hover:text-white sm:w-auto"
              >
                {tb("cancel")}
              </button>
            </div>
          </form>
        </Popap>
      )}
    </>
  );
};

export default EditExpense;
