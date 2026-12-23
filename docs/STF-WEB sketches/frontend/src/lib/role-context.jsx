import { createContext, useContext, useState, type ReactNode } from "react";
import type { Role } from "./portal-data";

interface RoleCtx {
  role: Role;
  setRole: (r: Role) => void;
}
const Ctx = createContext<RoleCtx | null>(null);
export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("guest");
  return <Ctx.Provider value={{ role, setRole }}>{children}</Ctx.Provider>;
}
export function useRole() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useRole must be inside RoleProvider");
  return v;
}