import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
// import { createWorkspaceSchema, updateWorkspaceSchema } from "../schema";
import {
  DATABASES_ID,
  IMAGES_BUCKET_ID,
  PROJECTS_ID,
  TASKS_ID,
} from "@/config";
import { getMember } from "@/features/members/utils";
import {
  createProjectSchema,
  updateProjectSchema,
} from "@/features/projects/schema";
import { Project } from "@/features/projects/types";
import { sessionMiddleware } from "@/lib/session-middleware";
import { startOfMonth, endOfMonth, subMonths } from "date-fns";
import { ID, Query } from "node-appwrite";
import { z } from "zod";
import { TaskStatus } from "@/features/tasks/types";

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

      const projects = await databases.listRows<Project>({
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

      return c.json({ data: project }, { status: 201 });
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

      let uploadedImageUrl: string | undefined | null;
      console.log(image);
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
      console.log(uploadedImageUrl);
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

    const AllProjectsTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [Query.equal("projectId", projectId)],
    });

    await databases.deleteRow({
      databaseId: DATABASES_ID,
      tableId: PROJECTS_ID,
      rowId: projectId,
    });

    AllProjectsTasks.rows.map(async (task) => {
      await databases.deleteRow({
        databaseId: DATABASES_ID,
        tableId: TASKS_ID,
        rowId: task.$id,
      });
    });

    return c.json({ data: { $id: existingProject.$id } });
  })
  // Get Project analytics
  .get(":projectId/analytics", sessionMiddleware, async (c) => {
    const databases = c.get("databases");
    const user = c.get("user");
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

    const now = new Date();
    const thisMonthStart = startOfMonth(now);
    const thisMonthEnd = endOfMonth(now);
    const lastMonthStart = startOfMonth(subMonths(now, 1));
    const lastMonthEnd = endOfMonth(subMonths(now, 1));

    const thisMonthTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("projectId", projectId),
        Query.greaterThan("$createdAt", thisMonthStart.toISOString()),
        Query.lessThan("$createdAt", thisMonthEnd.toISOString()),
      ],
    });

    const lastMonthTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("projectId", projectId),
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
        Query.equal("projectId", projectId),
        Query.equal("assigneeId", member.$id),
        Query.greaterThan("$createdAt", thisMonthStart.toISOString()),
        Query.lessThan("$createdAt", thisMonthEnd.toISOString()),
      ],
    });
    const lastMonthAssignedTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("projectId", projectId),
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
        Query.equal("projectId", projectId),
        Query.notEqual("status", TaskStatus.DONE),
        Query.greaterThan("$createdAt", thisMonthStart.toISOString()),
        Query.lessThan("$createdAt", thisMonthEnd.toISOString()),
      ],
    });
    const lastMonthIncompleteTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("projectId", projectId),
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
        Query.equal("projectId", projectId),
        Query.equal("status", TaskStatus.DONE),
        Query.greaterThan("$createdAt", thisMonthStart.toISOString()),
        Query.lessThan("$createdAt", thisMonthEnd.toISOString()),
      ],
    });
    const lastMonthCompletedTasks = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      queries: [
        Query.equal("projectId", projectId),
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
        Query.equal("projectId", projectId),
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
        Query.equal("projectId", projectId),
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
