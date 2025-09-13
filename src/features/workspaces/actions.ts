"use server";

import { cookies } from "next/headers";
import { Account, Client, Query, TablesDB } from "node-appwrite";
import { AUTH_COOKIE } from "../auth/constants";
import { DATABASES_ID, MEMBERS_ID, WORKSPACES_ID } from "@/config";
import { getMemeber } from "@/features/members/utils";
import { Workspace } from "@/features/workspaces/types";

export const getWorkspaces = async () => {
  try {
    const client = new Client()
      .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
      .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT!);

    const session = (await cookies()).get(AUTH_COOKIE);

    if (!session) return { rows: [], total: 0 };

    client.setSession(session.value);

    const databases = new TablesDB(client);
    const account = new Account(client);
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
    const client = new Client()
      .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT!)
      .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT!);

    const session = (await cookies()).get(AUTH_COOKIE);

    if (!session) return null;

    client.setSession(session.value);

    const databases = new TablesDB(client);
    const account = new Account(client);
    const user = await account.get();

    const member = await getMemeber({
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
