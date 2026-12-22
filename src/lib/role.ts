export function roleHome(role: string) {
  if (role === "ADMIN") return "/dashboard/admin";
  if (role === "TEACHER") return "/dashboard/teacher";
  return "/dashboard/student";
}
