export type Role = "Admin" | "Collections" | "Recovery";
export type User = {
  name: string; title: string; email: string; role: Role;
  active: boolean; lastAccess: string;
};

export const INITIAL_USERS: User[] = [
  { name: "Dinesh Perera", title: "Owner · Current account", email: "dinesh@highwayspeed.lk", role: "Admin", active: true, lastAccess: "21 Oct · 17:30" },
  { name: "Ayesha de Silva", title: "Collections officer", email: "ayesha@highwayspeed.lk", role: "Collections", active: true, lastAccess: "21 Oct · 16:12" },
  { name: "Kasun Wijesinghe", title: "Recovery officer", email: "kasun@highwayspeed.lk", role: "Recovery", active: true, lastAccess: "21 Oct · 17:00" },
  { name: "Malithi Ranasinghe", title: "Collections officer", email: "malithi@highwayspeed.lk", role: "Collections", active: false, lastAccess: "12 Oct · 16:45" },
];
