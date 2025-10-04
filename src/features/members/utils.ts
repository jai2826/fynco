import { DATABASES_ID, MEMBERS_ID } from "@/config";
import { databasesDB } from "@/lib/session-middleware";
import { Query, type TablesDB } from "node-appwrite";

interface GetMemberProps {
  databases: TablesDB;
  workspaceId: string;
  userId: string;
}
export const getMember = async ({
  databases,
  workspaceId,
  userId,
}: GetMemberProps) => {
  const members = await databases.listRows({
    databaseId: DATABASES_ID,
    tableId: MEMBERS_ID,
    queries: [
      Query.equal("workspaceId", workspaceId),
      Query.equal("userId", userId),
    ],
  });

  return members.rows[0];
};

interface getAssigneeProps {
  assigneeId: string;
}
export const getAssignee = async ({ assigneeId }: getAssigneeProps) => {
  const databases = databasesDB();
  const assignee = await databases.getRow({
    databaseId: DATABASES_ID,
    tableId: MEMBERS_ID,
    rowId: assigneeId,
  });

  return  assignee;
};
