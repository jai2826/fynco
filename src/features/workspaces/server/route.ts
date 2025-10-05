import {
  DATABASES_ID,
  IMAGES_BUCKET_ID,
  MEMBERS_ID,
  PROJECTS_ID,
  TASKS_ID,
  WORKSPACES_ID,
} from "@/config";
import { MemberRole } from "@/features/members/types";
import { getMember } from "@/features/members/utils";
import { Task, TaskStatus } from "@/features/tasks/types";
import { Workspace } from "@/features/workspaces/types";
import { sessionMiddleware } from "@/lib/session-middleware";
import { generateInviteCode } from "@/lib/utils";
import { zValidator } from "@hono/zod-validator";
import { endOfMonth, startOfMonth, subMonths } from "date-fns";
import { Hono } from "hono";
import { ID, Query } from "node-appwrite";
import { z } from "zod";
import { createWorkspaceSchema, updateWorkspaceSchema } from "../schema";
import { Project } from "@/features/projects/types";

const app = new Hono()
  // Get all Workspaces
  .get("/", sessionMiddleware, async (c) => {
    const databases = c.get("databases");
    const user = c.get("user");

    const members = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: MEMBERS_ID,
      queries: [Query.equal("userId", user.$id)],
    });

    if (members.total === 0) {
      return c.json({ data: { rows: [], total: 0 } });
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

    return c.json({ data: workspaces });
  })
  // Get a workspace from workspaceId
  .get("/:workspaceId", sessionMiddleware, async (c) => {
    const databases = c.get("databases");
    const user = c.get("user");
    const { workspaceId } = c.req.param();

    const member = await getMember({
      databases: databases,
      workspaceId: workspaceId,
      userId: user.$id,
    });

    if (!member) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const workspace = await databases.getRow<Workspace>({
      databaseId: DATABASES_ID,
      tableId: WORKSPACES_ID,
      rowId: workspaceId,
    });

    return c.json({ data: workspace });
  })
  // API used to join the workspace
  .get("/:workspaceId/info", sessionMiddleware, async (c) => {
    const databases = c.get("databases");
    const { workspaceId } = c.req.param();

    const workspace = await databases.getRow<Workspace>({
      databaseId: DATABASES_ID,
      tableId: WORKSPACES_ID,
      rowId: workspaceId,
    });

    return c.json({
      data: {
        $id: workspace.$id,
        name: workspace.name,
        imageUrl: workspace.imageUrl,
      },
    });
  })
  // Create Workspace
  .post(
    "/",
    zValidator("form", createWorkspaceSchema),
    sessionMiddleware,
    async (c) => {
      const databases = c.get("databases");
      const user = c.get("user");
      const storage = c.get("storage");

      const { name, image } = c.req.valid("form");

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
      const workspace = await databases.createRow({
        databaseId: DATABASES_ID,
        tableId: WORKSPACES_ID,
        rowId: ID.unique(),
        data: {
          name: name,
          userId: user.$id,
          imageUrl: uploadedImageURl,
          inviteCode: generateInviteCode(10),
        },
      });

      await databases.createRow({
        databaseId: DATABASES_ID,
        tableId: MEMBERS_ID,
        rowId: ID.unique(),
        data: {
          userId: user.$id,
          workspaceId: workspace.$id,
          role: MemberRole.ADMIN,
        },
      });
      return c.json({ data: workspace });
    }
  )
  // Update Workspace
  .patch(
    "/:workspaceId",
    sessionMiddleware,
    zValidator("form", updateWorkspaceSchema),
    async (c) => {
      const databases = c.get("databases");
      const user = c.get("user");
      const storage = c.get("storage");

      const { workspaceId } = c.req.param();
      const { name, image } = c.req.valid("form");

      const member = await getMember({
        databases,
        workspaceId,
        userId: user.$id,
      });

      if (!member || member.role !== MemberRole.ADMIN) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      let uploadedImageUrl: string | undefined | null;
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
      } else if (image === null || image === undefined) {
        uploadedImageUrl = null;
      } else {
        uploadedImageUrl = image;
      }
      const workspace = await databases.updateRow({
        databaseId: DATABASES_ID,
        tableId: WORKSPACES_ID,
        rowId: workspaceId,
        data: {
          name: name,
          userId: user.$id,
          imageUrl: uploadedImageUrl,
        },
      });
      return c.json({ data: workspace });
    }
  )
  // Delete Workspace
  .delete("/:workspaceId", sessionMiddleware, async (c) => {
    const databases = c.get("databases");
    const user = c.get("user");
    const { workspaceId } = c.req.param();

    const member = await getMember({
      databases: databases,
      workspaceId: workspaceId,
      userId: user.$id,
    });

    if (!member || member.role !== MemberRole.ADMIN) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    await databases.deleteRow({
      databaseId: DATABASES_ID,
      tableId: WORKSPACES_ID,
      rowId: workspaceId,
    });

    const AllWorkspaceProjects = await databases.listRows<Project>({
      databaseId: DATABASES_ID,
      tableId: PROJECTS_ID,
      queries: [Query.equal("workspaceId", workspaceId)],
    });

    AllWorkspaceProjects.rows.map(async (project) => {
      await databases.deleteRow({
        databaseId: DATABASES_ID,
        tableId: PROJECTS_ID,
        rowId: project.$id,
      });

      const AllProjectsTasks = await databases.listRows<Task>({
        databaseId: DATABASES_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("projectId", project.$id),
          Query.equal("workspaceId", workspaceId),
        ],
      });

      AllProjectsTasks.rows.map(async (task) => {
        await databases.deleteRow({
          databaseId: DATABASES_ID,
          tableId: TASKS_ID,
          rowId: task.$id,
        });
      });
    });


    return c.json({ data: { $id: workspaceId } });
  })
  // Reset Invite Code
  .post("/:workspaceId/reset-invite-code", sessionMiddleware, async (c) => {
    const databases = c.get("databases");
    const user = c.get("user");
    const { workspaceId } = c.req.param();

    const member = await getMember({
      databases: databases,
      workspaceId: workspaceId,
      userId: user.$id,
    });

    if (!member || member.role !== MemberRole.ADMIN) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const workspace = await databases.updateRow({
      databaseId: DATABASES_ID,
      tableId: WORKSPACES_ID,
      rowId: workspaceId,
      data: {
        inviteCode: generateInviteCode(10),
      },
    });

    return c.json({ data: workspace });
  })
  // Join the invite link
  .post(
    "/:workspaceId/join",
    sessionMiddleware,
    zValidator("json", z.object({ code: z.string() })),
    async (c) => {
      const { workspaceId } = c.req.param();
      const { code } = c.req.valid("json");

      const databases = c.get("databases");
      const user = c.get("user");

      const member = await getMember({
        databases: databases,
        workspaceId: workspaceId,
        userId: user.$id,
      });

      if (member) {
        return c.json({ error: "Already a member" }, 400);
      }
      const workspace = await databases.getRow<Workspace>({
        databaseId: DATABASES_ID,
        tableId: WORKSPACES_ID,
        rowId: workspaceId,
      });

      if (workspace.inviteCode !== code) {
        return c.json({ error: "Invalid invite code" }, 400);
      }

      // const newWorkspace = await databases.createRow({
      //   databaseId: DATABASES_ID,
      //   tableId: MEMBERS_ID,
      //   rowId: ID.unique(),
      //   data: {
      //     workspaceId: workspaceId,
      //     userId: user.$id,
      //     role: MemberRole.MEMBER,
      //   },
      // });
      return c.json({ data: workspace });
    }
  )
  .get(":workspaceId/analytics", sessionMiddleware, async (c) => {
    const databases = c.get("databases");
    const user = c.get("user");
    const { workspaceId } = c.req.param();

    const member = await getMember({
      databases,
      workspaceId: workspaceId,
      userId: user.$id,
    });

    if (!member) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const now = new Date();
    const thisMonthStart = startOfMonth(now);
    const thisMonthEnd = endOfMonth(now);
    const lastMonthStart = startOfMonth(subMonths(now, 1));
    const lastMonthEnd = endOfMonth(subMonths(now, 1));

    const thisMonthTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.greaterThan("$createdAt", thisMonthStart.toISOString()),
        Query.lessThan("$createdAt", thisMonthEnd.toISOString()),
      ],
    });

    const lastMonthTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.greaterThan("$createdAt", lastMonthStart.toISOString()),
        Query.lessThan("$createdAt", lastMonthEnd.toISOString()),
      ],
    });

    const taskCount = thisMonthTasks.total;
    const taskDifference = taskCount - lastMonthTasks.total;

    const thisMonthAssignedTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.equal("assigneeId", member.$id),
        Query.greaterThan("$createdAt", thisMonthStart.toISOString()),
        Query.lessThan("$createdAt", thisMonthEnd.toISOString()),
      ],
    });
    const lastMonthAssignedTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.equal("assigneeId", member.$id),
        Query.greaterThan("$createdAt", lastMonthStart.toISOString()),
        Query.lessThan("$createdAt", lastMonthEnd.toISOString()),
      ],
    });

    const assignedTaskCount = thisMonthAssignedTasks.total;
    const assignedTaskDifference =
      assignedTaskCount - lastMonthAssignedTasks.total;

    const thisMonthIncompleteTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.notEqual("status", TaskStatus.DONE),
        Query.greaterThan("$createdAt", thisMonthStart.toISOString()),
        Query.lessThan("$createdAt", thisMonthEnd.toISOString()),
      ],
    });
    const lastMonthIncompleteTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.notEqual("status", TaskStatus.DONE),
        Query.greaterThan("$createdAt", lastMonthStart.toISOString()),
        Query.lessThan("$createdAt", lastMonthEnd.toISOString()),
      ],
    });

    const incompleteTaskCount = thisMonthIncompleteTasks.total;
    const incompleteTaskDifference =
      incompleteTaskCount - lastMonthIncompleteTasks.total;

    const thisMonthCompletedTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.equal("status", TaskStatus.DONE),
        Query.greaterThan("$createdAt", thisMonthStart.toISOString()),
        Query.lessThan("$createdAt", thisMonthEnd.toISOString()),
      ],
    });
    const lastMonthCompletedTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.equal("status", TaskStatus.DONE),
        Query.greaterThan("$createdAt", lastMonthStart.toISOString()),
        Query.lessThan("$createdAt", lastMonthEnd.toISOString()),
      ],
    });

    const completedTaskCount = thisMonthCompletedTasks.total;
    const completedTaskDifference =
      completedTaskCount - lastMonthCompletedTasks.total;

    const thisMonthOverdueTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.notEqual("status", TaskStatus.DONE),
        Query.lessThan("dueDate", now.toISOString()),
        Query.greaterThan("$createdAt", thisMonthStart.toISOString()),
        Query.lessThan("$createdAt", thisMonthEnd.toISOString()),
      ],
    });
    const lastMonthOverdueTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("workspaceId", workspaceId),
        Query.notEqual("status", TaskStatus.DONE),
        Query.lessThan("dueDate", now.toISOString()),
        Query.greaterThan("$createdAt", lastMonthStart.toISOString()),
        Query.lessThan("$createdAt", lastMonthEnd.toISOString()),
      ],
    });

    const overdueTaskCount = thisMonthOverdueTasks.total;
    const overdueTaskDifference =
      overdueTaskCount - lastMonthOverdueTasks.total;

    return c.json({
      data: {
        taskCount,
        taskDifference,
        assignedTaskCount,
        assignedTaskDifference,
        completedTaskCount,
        completedTaskDifference,
        incompleteTaskCount,
        incompleteTaskDifference,
        overdueTaskCount,
        overdueTaskDifference,
      },
    });
  });

export default app;
