import { List, Upload } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CreatorPageHero, CreatorPanel } from "@/components/watermelon/creator-panels";
import { database } from "@/lib/database";
import { getCreatorAccount } from "../_lib/creator-data";
import { downloadUpload } from "./upload-actions";
import { ReelHookExamples } from "./reel-hook-examples";
import { UploadForm } from "./upload-form";
import { uploadFilename } from "./upload-storage";

export const metadata: Metadata = { title: "Uploads | IELTS GoGlobal" };

const uploadDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

async function UploadsContent() {
  const user = await getCreatorAccount();
  const uploads = await database.creatorVideo.findMany({
    where: { userId: user.id },
    orderBy: [{ uploadedAt: "desc" }, { id: "desc" }],
    select: { id: true, objectKey: true, uploadedAt: true },
  });

  return (
    <>
      <CreatorPanel title="Upload a file" icon={<Upload />}>
        <UploadForm />
      </CreatorPanel>
      <ReelHookExamples />
      <CreatorPanel title="Uploaded" icon={<List />}>
        {uploads.length ? (
          <ul className="divide-y divide-border">
            {uploads.map((upload) => (
              <li key={upload.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="wrap-break-word font-medium">{uploadFilename(upload.objectKey)}</p>
                  <time dateTime={upload.uploadedAt.toISOString()} className="text-sm text-muted-foreground">
                    {uploadDate.format(upload.uploadedAt)}
                  </time>
                </div>
                <form action={downloadUpload.bind(null, upload.id)}>
                  <button type="submit" className="text-sm font-semibold underline underline-offset-4">Download</button>
                </form>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">No files uploaded yet.</p>}
      </CreatorPanel>
    </>
  );
}

export default function UploadsPage() {
  return (
    <div className="space-y-5">
      <CreatorPageHero title="Uploads" />
      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading uploads…</p>}>
        <UploadsContent />
      </Suspense>
    </div>
  );
}
