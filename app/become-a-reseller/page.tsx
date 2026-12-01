import { redirect } from "next/navigation";

/** Legacy seller-application URL. The public site is a first-party catalogue only. */
export default function BecomeResellerPage() {
  redirect("/register");
}
