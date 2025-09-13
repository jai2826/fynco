import { DATABASES_ID, MEMBERS_ID } from "@/config";
import { Query, type TablesDB } from "node-appwrite";

interface GetMemberProps {
  databases: TablesDB;
  workspaceId: string;
  userId: string;
}
export const getMemeber = async ({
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

  return members.rows[0]
};
