import { getCurrent } from "@/features/auth/queries";
import { getWorkspace } from "@/features/workspaces/queries";
import { EditWorkspaceForm } from "@/features/workspaces/components/Edit-workspace-form";
import { redirect } from "next/navigation";

interface WorkspaceIdSettingsPageProps {
  params: Promise<{
    workspaceId: string;
  }>;
}

const WorkspaceIdSettingsPage = async (props: WorkspaceIdSettingsPageProps) => {
  const params = await props.params;
  const user = await getCurrent();
  if (!user) redirect("/sign-in");
  const { workspaceId } = params;

  const initalValue = await getWorkspace({ workspaceId: workspaceId });

  return (
    <div className="w-full lg:max-w-2xl">
      <EditWorkspaceForm initialValues={initalValue} />
    </div>
  );
};
export default WorkspaceIdSettingsPage;
