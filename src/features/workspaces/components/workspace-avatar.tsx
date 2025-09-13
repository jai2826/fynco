import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import Image from "next/image";
interface WorkspacesAvatarProps {
  image?: string;
  name: string;
  className?: string;
}

export const WorkspacesAvatar = ({
  image,
  name,
  className,
}: WorkspacesAvatarProps) => {
  if (image) {
    return (
      <div
        className={cn("size-10 relative rounded-md overflow-hidden", className)}
      >
        <Image src={image} alt={name} fill className="object-cover" />
      </div>
    );
  }

  return (
    <Avatar className={cn("size-10 rounded-md", className)}>
      <AvatarFallback className="text-white bg-blue-600 font-semibold  uppercase rounded-md">
        {name[0] + (name.split(" ")[1] ? name.split(" ")[1][0] : "")}
      </AvatarFallback>
    </Avatar>
  );
};
