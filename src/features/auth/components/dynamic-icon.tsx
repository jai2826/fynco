import dynamic from "next/dynamic";
import * as LucideIcons from "lucide-react";
import { ComponentType } from "react";

type Source = "lucide" | "react-icons";

type IconProps = {
  name: string;
  source?: Source;
  pack?: string; // for react-icons
  size?: number;
};

export function DynamicIcon({
  name,
  source = "lucide",
  pack = "fa",
  size = 24,
}: IconProps) {
  if (source === "lucide") {
    const LucideIcon = LucideIcons[
      name as keyof typeof LucideIcons
    ] as ComponentType<{
      size?: number;
      className?: string;
    }>;

    if (!LucideIcon) return null;
    return <LucideIcon size={size} />;
  }

  const ReactIcon = dynamic(
    async () => {
      const icons = await import(`react-icons/${pack}`);
      return icons[name as keyof typeof icons] as ComponentType<{
        size?: number;
        className?: string;
      }>;
    },
    { ssr: false }
  );

  return <ReactIcon size={size} />;
}
