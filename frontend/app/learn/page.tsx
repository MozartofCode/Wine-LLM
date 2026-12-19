import { redirect } from "next/navigation"

/** The lessons now live on the home page, as one road. */
export default function LearnPage() {
  redirect("/")
}
