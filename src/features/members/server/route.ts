import { DATABASES_ID, MEMBERS_ID } from "@/config";
import { Member, MemberRole } from "@/features/members/types";
import { getMember } from "@/features/members/utils";
import { createAdminClient } from "@/lib/appwrite";
import { sessionMiddleware } from "@/lib/session-middleware";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { Query } from "node-appwrite";
import { z } from "zod";

const app = new Hono()
  .get(
    "/",
    sessionMiddleware,
    zValidator("query", z.object({ workspaceId: z.string() })),
    async (c) => {
      const { users } = await createAdminClient();
      const databases = c.get("databases");
      const user = c.get("user");
      const { workspaceId } = c.req.valid("query");

      const member = await getMember({
        databases,
        workspaceId,
        userId: user.$id,
      });
      if (!member) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const members = await databases.listRows<Member>({
        databaseId: DATABASES_ID,
        tableId: MEMBERS_ID,
        queries: [Query.equal("workspaceId", workspaceId)],
      });

      const populatedMembers = await Promise.all(
        members.rows.map(async (member) => {
          const user = await users.get({ userId: member.userId });
          return {
            ...member,
            name: user.name,
            email: user.email,
          };
        })
      );
      return c.json({
        data: {
          ...members,
          rows: populatedMembers,
        },
      });
    }
  )
  // Get assignee by assigneeId
  .get(
    "/:assigneeId",
    zValidator("query", z.object({ workspaceId: z.string() })),
    sessionMiddleware,
    async (c) => {
      const databases = c.get("databases");
      const { assigneeId } = c.req.param();
      const user = c.get("user");
      const { workspaceId } = c.req.query();
      const member = await getMember({
        databases,
        workspaceId,
        userId: user.$id,
      });
      if (!member) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      const assignee = await databases.getRow<Member>({
        databaseId: DATABASES_ID,
        tableId: MEMBERS_ID,
        rowId: assigneeId,
      });

      return c.json({
        data: assignee,
      });
    }
  )
  .delete("/:memberId", sessionMiddleware, async (c) => {
    const { memberId } = c.req.param();
    const user = c.get("user");
    const databases = c.get("databases");

    const memberToUpdate = await databases.getRow({
      databaseId: DATABASES_ID,
      tableId: MEMBERS_ID,
      rowId: memberId,
    });

    // Validating the admin member who is trying to delete other member
    const adminMember = await getMember({
      databases: databases,
      workspaceId: memberToUpdate.workspaceId,
      userId: user.$id,
    });
    if (!adminMember || adminMember.role !== MemberRole.ADMIN) {
      return c.json(
        {
          error: "Unauthorized",
          message: "You cannot do this",
        },
        401
      );
    }
    if (adminMember.$id !== memberToUpdate.$id) {
      return c.json(
        {
          error: "Unauthorized",
          message: "You cannot change your role",
        },
        401
      );
    }

    // Validating Total Members in workspace
    const allMembersInWorkspace = await databases.listRows({
      databaseId: DATABASES_ID,
      tableId: MEMBERS_ID,
      queries: [Query.equal("workspaceId", memberToUpdate.workspaceId)],
    });
    if (allMembersInWorkspace.total === 1) {
      return c.json(
        {
          error: "Cannot delete the only member",
          message: "Atleast 1 member required",
        },
        400
      );
    }

    await databases.deleteRow({
      databaseId: DATABASES_ID,
      tableId: MEMBERS_ID,
      rowId: memberId,
    });
    return c.json({ data: { $id: memberId } });
  })
  .patch(
    "/:memberId",
    sessionMiddleware,
    zValidator("json", z.object({ role: z.enum(MemberRole) })),
    async (c) => {
      const { memberId } = c.req.param();
      const user = c.get("user");
      const databases = c.get("databases");
      const { role } = c.req.valid("json");

      const memberToUpdate = await databases.getRow({
        databaseId: DATABASES_ID,
        tableId: MEMBERS_ID,
        rowId: memberId,
      });

      // Validating the admin member who is trying to delete other member
      const adminMember = await getMember({
        databases: databases,
        workspaceId: memberToUpdate.workspaceId,
        userId: user.$id,
      });
      if (!adminMember) {
        return c.json({ error: "Unauthorized" }, 401);
      }
      if (adminMember.role !== MemberRole.ADMIN) {
        return c.json({ error: "Unauthorized" }, 401);
      }

      // Validating Total Members in workspace
      const allMembersInWorkspace = await databases.listRows({
        databaseId: DATABASES_ID,
        tableId: MEMBERS_ID,
        queries: [Query.equal("workspaceId", memberToUpdate.workspaceId)],
      });
      if (allMembersInWorkspace.total === 1) {
        return c.json({ error: "Cannot downgrade the only member" }, 400);
      }

      await databases.updateRow({
        databaseId: DATABASES_ID,
        tableId: MEMBERS_ID,
        rowId: memberId,
        data: {
          role: role,
        },
      });
      return c.json({ data: { $id: memberId } });
    }
  );

export default app;
