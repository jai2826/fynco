import { Member } from "@/features/members/types";
import { Project } from "@/features/projects/types";
import { Models } from "node-appwrite";

export enum TaskStatus {
  BACKLOG = "BACKLOG",
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  IN_REVIEW = "IN_REVIEW",
  DONE = "DONE",
}

export type Assignee = Member & {
  name: string;
  email: string;
};

export type PopulatedAssignee = Models.Row &
  Member & {
    name: string;
    email: string;
  };
export type Task = Models.Row & {
  workspaceId: string;
  name: string;
  status: TaskStatus;
  assigneeId: string;
  projectId: string;
  position: number;
  dueDate: string;
  description?:string;
};
export type PopulatedTask = Task & {
  assignee: PopulatedAssignee;
  project: Project;
};
