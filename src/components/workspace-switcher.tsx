"use client";
import { useGetWorkspaces } from "@/features/workspaces/api/use-get-workspaces";
import React, { useRef } from "react";

import { RiAddCircleFill } from "react-icons/ri";
import {
  Select,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectContent,
} from "./ui/select";
import { WorkspacesAvatar } from "@/features/workspaces/components/workspace-avatar";
import { useRouter } from "next/navigation";
import { useWorkSpaceId } from "@/features/workspaces/hooks/use-workspace-id";
import { useHotkeys } from "react-hotkeys-hook";
import { useCreateWorkspaceModal } from "@/features/workspaces/hooks/use-create-workspace-modal";

export const WorkspaceSwitcher = () => {
  const router = useRouter();
  const { data: workspaces } = useGetWorkspaces();
  const workspaceId = useWorkSpaceId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { open } = useCreateWorkspaceModal();

  useHotkeys("shift+w", () => {
    triggerRef.current?.click();
  });

  const onSelect = (id: string) => {
    router.push(`/workspaces/${id}`);
  };

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase text-neutral-500">Workspaces</p>
        <RiAddCircleFill
          onClick={open}
          className="size-5 text-neutral-500 cursor-pointer hover:opacity-75 transistion"
        />
      </div>
      <Select onValueChange={onSelect} value={workspaceId}>
        <SelectTrigger
          ref={triggerRef}
          className="w-full bg-neutral-200 font-medium p-1"
        >
          <SelectValue placeholder="No workspace selected" />
        </SelectTrigger>
        <SelectContent>
          {workspaces?.rows.map((workspace) => (
            <SelectItem key={workspace.$id} value={workspace.$id}>
              <div className="flex justify-start items-center gap-3 font-medium">
                <WorkspacesAvatar
                  name={workspace.name}
                  image={workspace.imageUrl}
                />
                <span className="truncate">{workspace.name}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
