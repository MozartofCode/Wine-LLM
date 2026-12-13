import { redirect } from "next/navigation"

/** The games now live on the Practice page; old links still work. */
export default function PlayPage() {
  redirect("/practice")
}
