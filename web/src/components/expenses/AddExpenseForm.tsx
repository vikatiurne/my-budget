import { IExpense, Income } from "@/types/types";
import React from "react";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";
import FormContent from "../UI/FormContent";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createExpense } from "@/utils/api";
import { useAppTranslation } from "@/hooks/useAppTranslation";

interface AddExpenseFormProps {
  budgetId: string;
  includeField: boolean;
  category: string;
}

const AddExpenseForm: React.FC<AddExpenseFormProps> = ({
  budgetId,
  includeField,
  category,
}) => {
  const { register, handleSubmit, reset } = useForm<IExpense | Income>();

  const queryClient = useQueryClient();

  const addExpenseMutation = useMutation({
    mutationFn: (expensedata: IExpense) => createExpense(expensedata),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expense", budgetId] });
      queryClient.invalidateQueries({ queryKey: ["budget"] });
    },
  });

  const onSubmit: SubmitHandler<FieldValues> = (data) => {
    const title = data.title?`${category} (${data.title})`:category
    addExpenseMutation.mutate({
      title: title,
      price: data.price,
      budget_id: budgetId,
      _id: data._id,
    });
    reset();
  };

  const { ti } = useAppTranslation();

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mb-8 flex flex-col gap-4  items-center"
    >
      <FormContent
        typeForm={ti("expenseSourse")}
        register={register}
        includeField={includeField}
      />
    </form>
  );
};

export default AddExpenseForm;
