import { useQuery } from "@tanstack/react-query";

import { client } from "@/lib/rpc";
import { PopulatedAssignee } from "@/features/tasks/types";

interface userGetMemberProps {
  assigneeId: string;
  workspaceId: string;
}

export type useGetAssigneeType = {
  data:PopulatedAssignee;
}

export const useGetAssignee = ({
  assigneeId,
  workspaceId,
}: userGetMemberProps) => {
  const query = useQuery({
    queryKey: ["members", assigneeId],
    queryFn: async () => {
      const response = await client.api.members[":assigneeId"].$get({
        query: { workspaceId: workspaceId },
        param: { assigneeId: assigneeId },
      });
      if (!response.ok) {
        throw new Error("Failed to fetch member");
      }

      const { data } = await response.json();
      return data as PopulatedAssignee;
    },
  });
  return query;
};
