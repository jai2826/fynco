import { getCurrent } from "@/features/auth/queries";
import { JoinWorkspaceForm } from "@/features/workspaces/components/join-workspace-form";
import { getWorkspaceInfo } from "@/features/workspaces/queries";
import { redirect } from "next/navigation";

interface WorkspaceIdJoinPageProps {
  params: Promise<{
    workspaceId: string;
    inviteCode: string;
  }>;
}

const WorkspaceIdJoinPage = async ({ params }: WorkspaceIdJoinPageProps) => {
  const user = await getCurrent();
  if (!user) {
    redirect("/sign-in");
  }

  const initialValues = await getWorkspaceInfo({
    workspaceId: (await params).workspaceId,
  });

  if (!initialValues) {
    redirect("/");
  }

  return (
    <div className="w-full lg:max-w-2xl">
      <JoinWorkspaceForm
        initialValues={initialValues}
        code={(await params).inviteCode}
        workspaceId={(await params).workspaceId}
      />
    </div>
  );
};

export default WorkspaceIdJoinPage;
