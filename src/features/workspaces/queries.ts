"use server";

import { Query } from "node-appwrite";
import { DATABASES_ID, MEMBERS_ID, WORKSPACES_ID } from "@/config";
import { getMember } from "@/features/members/utils";
import { Workspace } from "@/features/workspaces/types";
import { createSessionClient } from "@/lib/appwrite";

export const getWorkspaces = async () => {
  try {
    const { databases, account } = await createSessionClient();
    const user = await account.get();

    const members = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: MEMBERS_ID,
      queries: [Query.equal("userId", user.$id)],
    });

    if (members.total === 0) {
      return { rows: [], total: 0 };
    }
    const workspaceIds = members.rows.map((item) => item.workspaceId);
    const workspaces = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: WORKSPACES_ID,
      queries: [
        Query.orderDesc("$createdAt"),
        Query.contains("$id", workspaceIds),
      ],
    });

    return workspaces;
  } catch {
    return { rows: [], total: 0 };
  }
};

interface getWorkspaceProps {
  workspaceId: string;
}

export const getWorkspace = async ({ workspaceId }: getWorkspaceProps) => {
  try {
    const { databases, account } = await createSessionClient();
    const user = await account.get();

    const member = await getMember({
      databases,
      userId: user.$id,
      workspaceId,
    });

    if (!member) return null;

    const workspace = await databases.getRow<Workspace>({
      databaseId: DATABASES_ID,
      tableId: WORKSPACES_ID,
      rowId: workspaceId,
    });

    return workspace;
  } catch {
    return null;
  }
};

interface getWorkspaceInfoProps {
  workspaceId: string;
}

export const getWorkspaceInfo = async ({
  workspaceId,
}: getWorkspaceInfoProps) => {
  try {
    const { databases } = await createSessionClient();

    const workspace = await databases.getRow<Workspace>({
      databaseId: DATABASES_ID,
      tableId: WORKSPACES_ID,
      rowId: workspaceId,
    });

    return {
      name: workspace.name,
    };
  } catch {
    return null;
  }
};
