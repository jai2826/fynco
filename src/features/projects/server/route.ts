import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
// import { createWorkspaceSchema, updateWorkspaceSchema } from "../schema";
import { sessionMiddleware } from "@/lib/session-middleware";
import {
  DATABASES_ID,
  IMAGES_BUCKET_ID,
  MEMBERS_ID,
  PROJECTS_ID,
  WORKSPACES_ID,
} from "@/config";
import { ID, Query } from "node-appwrite";
import { getMember } from "@/features/members/utils";
import { z } from "zod";
import {
  createProjectSchema,
  updateProjectSchema,
} from "@/features/projects/schema";
import { Project } from "@/features/projects/types";
import { MemberRole } from "@/features/members/types";
import { ca } from "date-fns/locale";

const app = new Hono()
  // Get Projects
  .get(
    "/",
    sessionMiddleware,
    zValidator("query", z.object({ workspaceId: z.string() })),
    async (c) => {
      const user = c.get("user");
      const databases = c.get("databases");
      const { workspaceId } = c.req.valid("query");

      if (!workspaceId) {
        return c.json({ error: "Missing workspaceId" }, 400);
      }
      const member = await getMember({
        databases,
        workspaceId,
        userId: user.$id,
      });

      if (!member) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const projects = await databases.listRows({
        databaseId: DATABASES_ID,
        tableId: PROJECTS_ID,
        queries: [
          Query.equal("workspaceId", workspaceId),
          Query.orderDesc("$createdAt"),
        ],
      });

      return c.json({ data: projects });
    }
  )
  // Get Single project using id
  .get("/:projectId", sessionMiddleware, async (c) => {
    const user = c.get("user");
    const databases = c.get("databases");
    const { projectId } = c.req.param();
    

    const project = await databases.getRow({
      databaseId: DATABASES_ID,
      tableId: PROJECTS_ID,
      rowId: projectId,
    });

    const member = await getMember({
      databases,
      workspaceId: project.workspaceId,
      userId: user.$id,
    });

    if (!member) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    return c.json({ data: project });
  })
  // Create Project
  .post(
    "/",
    sessionMiddleware,
    zValidator("form", createProjectSchema),
    async (c) => {
      const databases = c.get("databases");
      const user = c.get("user");
      const storage = c.get("storage");

      const { name, image, workspaceId } = c.req.valid("form");

      // Check if i a member or admin
      const member = await getMember({
        databases,
        workspaceId,
        userId: user.$id,
      });

      if (!member) return c.json({ error: "Unauthorized" });

      let uploadedImageURl: string | undefined;
      // console.log({ ...image });
      if (image instanceof File) {
        const file = await storage.createFile({
          bucketId: IMAGES_BUCKET_ID,
          file: image,
          fileId: ID.unique(),
        });

        const arrayBuffer = await storage.getFileView({
          bucketId: IMAGES_BUCKET_ID,
          fileId: file.$id,
        });

        uploadedImageURl = `data:image/png;base64,${Buffer.from(
          arrayBuffer
        ).toString("base64")}`;
      }

      const project = await databases.createRow({
        databaseId: DATABASES_ID,
        tableId: PROJECTS_ID,
        rowId: ID.unique(),
        data: {
          name: name,
          imageUrl: uploadedImageURl,
          workspaceId: workspaceId,
        },
      });

      return c.json({ data: project });
    }
  )
  // Update Project
  .patch(
    "/:projectId",
    sessionMiddleware,
    zValidator("form", updateProjectSchema),
    async (c) => {
      const databases = c.get("databases");
      const user = c.get("user");
      const storage = c.get("storage");

      const { projectId } = c.req.param();
      const { name, image } = c.req.valid("form");

      const existingProject = await databases.getRow<Project>({
        databaseId: DATABASES_ID,
        tableId: PROJECTS_ID,
        rowId: projectId,
      });

      const member = await getMember({
        databases,
        workspaceId: existingProject.workspaceId,
        userId: user.$id,
      });

      if (!member) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      let uploadedImageUrl: string | undefined;
      // console.log({ ...image });
      if (image instanceof File) {
        const file = await storage.createFile({
          bucketId: IMAGES_BUCKET_ID,
          file: image,
          fileId: ID.unique(),
        });

        const arrayBuffer = await storage.getFileView({
          bucketId: IMAGES_BUCKET_ID,
          fileId: file.$id,
        });

        uploadedImageUrl = `data:image/png;base64,${Buffer.from(
          arrayBuffer
        ).toString("base64")}`;
      } else {
        uploadedImageUrl = image;
      }
      const project = await databases.updateRow({
        databaseId: DATABASES_ID,
        tableId: PROJECTS_ID,
        rowId: projectId,
        data: {
          name: name,
          imageUrl: uploadedImageUrl,
        },
      });
      return c.json({ data: project });
    }
  )
  // Delete Project
  .delete("/:projectId", sessionMiddleware, async (c) => {
    const databases = c.get("databases");
    const user = c.get("user");
    const { projectId } = c.req.param();

    const existingProject = await databases.getRow<Project>({
      databaseId: DATABASES_ID,
      tableId: PROJECTS_ID,
      rowId: projectId,
    });

    const member = await getMember({
      databases,
      workspaceId: existingProject.workspaceId,
      userId: user.$id,
    });

    if (!member) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    // TODO: Delete tasks
    await databases.deleteRow({
      databaseId: DATABASES_ID,
      tableId: PROJECTS_ID,
      rowId: projectId,
    });

    return c.json({ data: { $id: existingProject.$id } });
  });
//   // Reset Invite Code
//   .post("/:workspaceId/reset-invite-code", sessionMiddleware, async (c) => {
//     const databases = c.get("databases");
//     const user = c.get("user");
//     const { workspaceId } = c.req.param();

//     const member = await getMember({
//       databases: databases,
//       workspaceId: workspaceId,
//       userId: user.$id,
//     });

//     if (!member || member.role !== MemberRole.ADMIN) {
//       return c.json({ error: "Unauthorized" }, 401);
//     }

//     const workspace = await databases.updateRow({
//       databaseId: DATABASES_ID,
//       tableId: WORKSPACES_ID,
//       rowId: workspaceId,
//       data: {
//         inviteCode: generateInviteCode(10),
//       },
//     });

//     return c.json({ data: workspace });
//   })
//   // Join the invite link
//   .post(
//     "/:workspaceId/join",
//     sessionMiddleware,
//     zValidator("json", z.object({ code: z.string() })),
//     async (c) => {
//       const { workspaceId } = c.req.param();
//       const { code } = c.req.valid("json");

//       const databases = c.get("databases");
//       const user = c.get("user");

//       const member = await getMember({
//         databases: databases,
//         workspaceId: workspaceId,
//         userId: user.$id,
//       });

//       if (member) {
//         return c.json({ error: "Already a member" }, 400);
//       }
//       const workspace = await databases.getRow<Workspace>({
//         databaseId: DATABASES_ID,
//         tableId: WORKSPACES_ID,
//         rowId: workspaceId,
//       });

//       if (workspace.inviteCode !== code) {
//         return c.json({ error: "Invalid invite code" }, 400);
//       }

//       const newWorkspace = await databases.createRow({
//         databaseId: DATABASES_ID,
//         tableId: MEMBERS_ID,
//         rowId: ID.unique(),
//         data: {
//           workspaceId: workspaceId,
//           userId: user.$id,
//           role: MemberRole.MEMBER,
//         },
//       });
//       return c.json({ data: workspace });
//     }
//   );

export default app;
