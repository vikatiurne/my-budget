import { IExpense } from "@/types/types";
import { deleteExpense } from "@/utils/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import remove from "../../../public/images/remove.svg";
import Image from "next/image";
import React from "react";

interface DeleteExpenseProps {
  expense: IExpense;
}

const DeleteExpense: React.FC<DeleteExpenseProps> = ({ expense }) => {
  const queryClient = useQueryClient();

  const removeMutation = useMutation({
    mutationFn: (id: string) => deleteExpense(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["expense", expense.budget_id],
      });
      queryClient.invalidateQueries({ queryKey: ["budget"] });
    },
  });

  const handleRemove = () => {
    removeMutation.mutate(expense._id);
  };

  return (
    <Image
      src={remove}
      alt="remove"
      className="w-5 cursor-pointer"
      onClick={handleRemove}
    />
  );
};

export default DeleteExpense;
