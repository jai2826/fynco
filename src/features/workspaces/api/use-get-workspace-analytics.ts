import { client } from "@/lib/rpc";
import { useQuery } from "@tanstack/react-query";

interface useGetWorkspaceAnalyticsProps {
  workspaceId: string;
}

// If InferResponseType is a utility from your codebase or a library, import it here.
// Example import (adjust the path as needed):
import { InferResponseType } from "hono";

export type WorkapceAnalyticsResponseType = InferResponseType<
  (typeof client.api.workspaces)[":workspaceId"]["analytics"]["$get"],
  200
>;

export const useGetWorkspaceAnalytics = ({
  workspaceId,
}: useGetWorkspaceAnalyticsProps) => {
  const query = useQuery({
    queryKey: ["workspace-analytics", workspaceId],
    queryFn: async () => {
      const response = await client.api.workspaces[":workspaceId"][
        "analytics"
      ].$get({
        param: {
          workspaceId,
        },
      });
      if (!response.ok) {
        throw new Error("Failed to fetch workspace analytics");
      }
      const { data } = await response.json();
      return data;
    },
  });
  return query;
};
