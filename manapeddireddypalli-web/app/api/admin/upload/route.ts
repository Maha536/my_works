import { NextResponse } from "next/server";
import { saveAdminImageUpload } from "@/lib/admin-upload";
import { auth, canEditAdminEntries } from "@/lib/auth";

const folders = new Set(["events", "people", "nearby", "panchayat", "winners"]);

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const form = await request.formData();
  const file = form.get("file");
  const folderRaw = (form.get("folder") as string | null) ?? "people";
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }
  if (!folders.has(folderRaw)) {
    return NextResponse.json({ error: "Invalid folder" }, { status: 400 });
  }

  const result = await saveAdminImageUpload(
    file,
    folderRaw as "events" | "people" | "nearby" | "panchayat" | "winners",
  );
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ imageUrl: result.imageUrl });
}