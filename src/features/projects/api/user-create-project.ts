import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType, InferResponseType } from "hono";

import { client } from "@/lib/rpc";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
type ResponseType = InferResponseType<
  (typeof client.api.projects)["$post"],
  201
>;
type RequestType = InferRequestType<(typeof client.api.projects)["$post"]>;
export const useCreateProject = () => {
  const queryClient = useQueryClient();
  const router = useRouter();

  const mutation = useMutation<ResponseType, Error, RequestType>({
    mutationFn: async ({ form }) => {
      const response = await client.api.projects["$post"]({ form });
      if (!response.ok) {
        throw new Error("Failed to create project");
      }

      return await response.json();
    },
    onSuccess: (data) => {
      toast.success("Project created");
      // if()
      //  router.push(`/workspaces/${data.workspaceId}/projects/${data.$id}`);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: () => {
      toast.error("Failed to create project");
    },
  });

  return mutation;
};
