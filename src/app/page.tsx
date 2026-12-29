import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";

export const instant = false;

export default async function HomePage() {
  const authed = await isAuthenticated();
  if (authed) {
    redirect("/cases");
  }
  redirect("/login");
}
