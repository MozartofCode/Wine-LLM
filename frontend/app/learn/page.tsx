import { redirect } from "next/navigation"

/** The lessons now live on the journey page, as one road. */
export default function LearnPage() {
  redirect("/journey")
}
