"use client";
import { Task } from "@/features/tasks/types";
import { ColumnDef } from "@tanstack/react-table";

export const columns: ColumnDef<Task>[] = [
  {
    accessorKey: "name",
    header: "Task name",
  },
];
