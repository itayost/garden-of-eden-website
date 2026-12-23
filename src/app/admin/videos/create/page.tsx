import { redirect } from "next/navigation";

/** A new video is added beside the list; this address keeps older links working. */
export default function AdminCreateVideoPage() {
  redirect("/admin/videos?new=1");
}
