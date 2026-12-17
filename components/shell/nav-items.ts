import { Settings, Users } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/drivers", label: "Drivers", icon: Users, match: "/drivers" },
  { href: "/settings/team", label: "Settings", icon: Settings, match: "/settings" },
] as const;
