import { DATABASES_ID, MEMBERS_ID, PROJECTS_ID, TASKS_ID } from "@/config";
import { getMember } from "@/features/members/utils";
import { Project } from "@/features/projects/types";
import { createTaskSchema } from "@/features/tasks/schema";
import { Task, TaskStatus } from "@/features/tasks/types";
import { createAdminClient } from "@/lib/appwrite";
import { sessionMiddleware } from "@/lib/session-middleware";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { ID, Query } from "node-appwrite";
import { z } from "zod";

const app = new Hono()
  // Get Populated Tasks
  .get(
    "/",
    sessionMiddleware,
    zValidator(
      "query",
      z.object({
        workspaceId: z.string(),
        projectId: z.string().nullish(),
        assigneeId: z.string().nullish(),
        status: z.enum(TaskStatus).nullish(),
        search: z.string().nullish(),
        dueDate: z.string().nullish(),
      })
    ),
    async (c) => {
      const { users } = await createAdminClient();
      const databases = c.get("databases");
      const user = c.get("user");
      const { workspaceId, projectId, status, search, assigneeId, dueDate } =
        c.req.valid("query");

      const member = await getMember({
        databases,
        workspaceId,
        userId: user.$id,
      });
      if (!member) {
        return c.json({ error: "Unauthorised" }, 401);
      }

      const query = [
        Query.equal("workspaceId", workspaceId),
        Query.orderDesc("$createdAt"),
      ];
      if (projectId) {
        console.log("ProjectId:", projectId);
        query.push(Query.equal("projectId", projectId));
      }

      if (status) {
        console.log("status:", status);
        query.push(Query.equal("status", status));
      }
      if (assigneeId) {
        console.log("assigneeId:", assigneeId);
        query.push(Query.equal("assigneeId", assigneeId));
      }
      if (dueDate) {
        console.log("dueDate:", dueDate);
        query.push(Query.equal("dueDate", dueDate));
      }
      if (search) {
        console.log("search:", search);
        query.push(Query.equal("search", search));
      }
      const tasks = await databases.listRows<Task>({
        databaseId: DATABASES_ID,
        tableId: TASKS_ID,
        queries: query,
      });

      const projectIds = tasks.rows.map((task) => {
        return task.projectId;
      });
      // console.log(tasks);
      const assigneeIds = tasks.rows.map((task) => {
        return task.assigneeId;
      });

      const projects = await databases.listRows<Project>({
        databaseId: DATABASES_ID,
        tableId: PROJECTS_ID,
        queries:
          projectIds.length > 0 ? [Query.contains("$id", projectIds)] : [],
      });
      const members = await databases.listRows({
        databaseId: DATABASES_ID,
        tableId: MEMBERS_ID,
        queries:
          assigneeIds.length > 0 ? [Query.contains("$id", assigneeIds)] : [],
      });
      const assignees = await Promise.all(
        members.rows.map(async (member) => {
          const user = await users.get(member.userId);
          return {
            ...member,
            name: user.name,
            email: user.email,
          };
        })
      );

      const populatedTasks = tasks.rows.map((task) => {
        const project = projects.rows.find(
          (project) => project.$id === task.projectId
        );
        const assignee = assignees.find(
          (assignee) => assignee.$id === task.assigneeId
        );

        return {
          ...task,
          project,
          assignee,
        };
      });

      return c.json({
        data: {
          ...tasks,
          rows: populatedTasks,
        },
      });
    }
  )
  // Create Task
  .post(
    "/",
    sessionMiddleware,
    zValidator("json", createTaskSchema),
    async (c) => {
      const user = c.get("user");
      const databases = c.get("databases");
      const { name, status, workspaceId, projectId, dueDate, assigneeId } =
        c.req.valid("json");
      const member = await getMember({
        databases,
        workspaceId,
        userId: user.$id,
      });
      if (!member) {
        return c.json({ error: "Unauthorised" }, 401);
      }
      const highestPositionTask = await databases.listRows({
        databaseId: DATABASES_ID,
        tableId: TASKS_ID,
        queries: [
          Query.equal("status", status),
          Query.equal("workspaceId", workspaceId),
          Query.orderAsc("position"),
          Query.limit(1),
        ],
      });
      const newPosition =
        highestPositionTask.rows.length > 0
          ? highestPositionTask.rows[0].position + 1000
          : 1000;

      const task = await databases.createRow({
        databaseId: DATABASES_ID,
        tableId: TASKS_ID,
        rowId: ID.unique(),
        data: {
          name,
          status,
          workspaceId,
          projectId,
          dueDate,
          assigneeId,
          position: newPosition,
        },
      });

      return c.json({ data: task });
    }
  )
  // Update Task
  .patch(
    "/:taskId",
    sessionMiddleware,
    zValidator("json", createTaskSchema.partial()),
    async (c) => {
      const user = c.get("user");
      const databases = c.get("databases");
      const { name, status, projectId, description, dueDate, assigneeId } =
        c.req.valid("json");
      const { taskId } = c.req.param();
      const existingTask = await databases.getRow({
        databaseId: DATABASES_ID,
        tableId: TASKS_ID,
        rowId: taskId,
      });
      const member = await getMember({
        databases,
        workspaceId: existingTask.workspaceId,
        userId: user.$id,
      });
      if (!member) {
        return c.json({ error: "Unauthorised" }, 401);
      }

      const task = await databases.updateRow<Task>({
        databaseId: DATABASES_ID,
        tableId: TASKS_ID,
        rowId: taskId,
        data: {
          name,
          status,
          projectId,
          dueDate: dueDate instanceof Date ? dueDate.toISOString() : dueDate,
          assigneeId,
          description,
        },
      });

      return c.json({ data: task });
    }
  )
  // Delete Task
  .delete("/:taskId", sessionMiddleware, async (c) => {
    const user = c.get("user");
    const databases = c.get("databases");
    const { taskId } = c.req.param();
    const task = await databases.getRow<Task>({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      rowId: taskId,
    });

    const member = await getMember({
      databases,
      workspaceId: task.workspaceId,
      userId: user.$id,
    });

    if (!member) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    await databases.deleteRow({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      rowId: taskId,
    });

    return c.json({ data: { $id: task.$id } });
  })
  // Get Populated Task from task id
  .get("/:taskId", sessionMiddleware, async (c) => {
    const { taskId } = c.req.param();
    const currentUser = c.get("user");
    const databases = c.get("databases");
    const { users } = await createAdminClient();

    const task = await databases.getRow<Task>({
      databaseId: DATABASES_ID,
      tableId: TASKS_ID,
      rowId: taskId,
    });
    const currentMember = await getMember({
      databases,
      workspaceId: task.workspaceId,
      userId: currentUser.$id,
    });

    if (!currentMember) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const project = await databases.getRow<Project>({
      databaseId: DATABASES_ID,
      tableId: PROJECTS_ID,
      rowId: task.projectId,
    });
    const member = await databases.getRow({
      databaseId: DATABASES_ID,
      tableId: MEMBERS_ID,
      rowId: task.assigneeId,
    });

    const user = await users.get(member.userId);

    const assignee = {
      ...member,
      name: user.name,
      email: user.email,
    };

    return c.json({
      data: {
        ...task,
        project,
        assignee,
      },
    });
  })
  // 
  .post(
    "/bulk-update",
    sessionMiddleware,
    zValidator(
      "json",
      z.object({
        tasks: z.array(
          z.object({
            $id: z.string(),
            status: z.enum(TaskStatus),
            position: z.number().int().positive().min(1000).max(1_000_000),
          })
        ),
      })
    ),
    async (c) => {
      const user = c.get("user");
      const databases = c.get("databases");
      const { tasks } = c.req.valid("json");
      const taskToUpdate = await databases.listRows<Task>({
        databaseId: DATABASES_ID,
        tableId: TASKS_ID,
        queries: [
          Query.contains(
            "$id",
            tasks.map((task) => task.$id)
          ),
        ],
      });
      const workspaceIds = new Set(
        taskToUpdate.rows.map((task) => task.workspaceId)
      );
      if (workspaceIds.size !== 1) {
        return c.json({
          error: "All tasks must belong to same workspace",
        });
      }
      const workspaceId = workspaceIds.values().next().value;
      if (typeof workspaceId !== "string") {
        return c.json({
          error: "Workspace ID is missing or invalid.",
        });
      }

      const member = await getMember({
        databases,
        workspaceId,
        userId: user.$id,
      });

      if (!member) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      const updatedTasks = await Promise.all(
        tasks.map(async (task) => {
          const { $id, status, position } = task;
          return databases.updateRow<Task>({
            databaseId: DATABASES_ID,
            tableId: TASKS_ID,
            rowId: $id,
            data: {
              status,
              position,
            },
          });
        })
      );
      return c.json({ data: updatedTasks });
    }
  );
export default app;
