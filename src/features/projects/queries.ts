import { DATABASES_ID, PROJECTS_ID } from "@/config";
import { getMember } from "@/features/members/utils";
import { Project } from "@/features/projects/types";
import { createSessionClient } from "@/lib/appwrite";

interface getProjectProps {
  projectId: string;
}

export const getProject = async ({ projectId }: getProjectProps) => {
  try {
    const { databases, account } = await createSessionClient();
    const user = await account.get();

    const project = await databases.getRow<Project>({
      databaseId: DATABASES_ID,
      tableId: PROJECTS_ID,
      rowId: projectId,
    });
    const member = await getMember({
      databases,
      userId: user.$id,
      workspaceId: project.workspaceId,
    });

    if (!member) return null;

    return project;
  } catch {
    return null;
  }
};
