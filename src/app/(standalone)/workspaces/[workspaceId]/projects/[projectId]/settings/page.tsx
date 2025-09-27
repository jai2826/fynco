import { getCurrent } from "@/features/auth/queries";
import { EditProjectForm } from "@/features/projects/components/Edit-project_form";
import { getProject } from "@/features/projects/queries";
import { EditWorkspaceForm } from "@/features/workspaces/components/Edit-workspace-form";
import { redirect } from "next/navigation";
import React from "react";

interface ProjectIdSettingsPageProps {
  params: Promise<{
    projectId: string;
  }>;
}

const ProjectIdSettingsPage = async ({
  params,
}: ProjectIdSettingsPageProps) => {
  const user = await getCurrent();
  const { projectId } = await params;
  if (!user) {
    redirect("/sign-in");
  }
  const initialValues = await getProject({
    projectId: projectId,
  });
  return (
    <div className="w-full lg:max-w-xl">
      <EditProjectForm initialValues={initialValues!} />
    </div>
  );
};

export default ProjectIdSettingsPage;
