import { TaskStatus } from "@/features/tasks/types";
import { z } from "zod";
export const createTaskSchema = z.object({
  name: z.string().min(1, "Required"),
  status: z.enum(TaskStatus),
  workspaceId: z.string().trim().min(1, "Required"),
  projectId: z.string().trim().min(1, "Required"),
  dueDate: z.coerce.date(),
  assigneeId: z.string().trim().min(1, "Required"),
  description: z.string().optional(),
});
export const createTaskSchema2 = z.object({
  name: z.string().min(1, "Required"),
  status: z.enum(TaskStatus),
  workspaceId: z.string().trim().min(1, "Required"),
  projectId: z.string().trim().min(1, "Required"),
  dueDate: z.date(),
  assigneeId: z.string().trim().min(1, "Required"),
  description: z.string().optional(),
});
