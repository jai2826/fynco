"use client";
import { ResponsiveModal } from "@/components/responsive-modal";
import { CreateTaskModalWrapper } from "@/features/tasks/components/create-task-form-wrapper";
import { useCreateTasksModal } from "@/features/tasks/hooks/use-create-task-modal";
export const CreateTaskModal = () => {
  const { isOpen, setIsOpen, close } = useCreateTasksModal();
  return (
    <ResponsiveModal open={isOpen} onOpenChange={setIsOpen}>
      <CreateTaskModalWrapper onCancel={close} />
    </ResponsiveModal>
  );
};
