import { List } from "lucide-react";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { CreatorPanel } from "@/components/watermelon/creator-panels";
import { getAuthenticatedUser } from "@/lib/auth";
import { database } from "@/lib/database";
import { formatSubmissionDate } from "../../_lib/creator-data";
import { signUploadDownload, uploadFilename } from "../../uploads/upload-storage";
import { InstagramUploadCheckbox } from "./instagram-upload-checkbox";

async function updateInstagramUploadStatus(profileId: string, uploadId: string, isUploadedToInstagram: boolean) {
  "use server";

  if (!(await getAuthenticatedUser()) || typeof isUploadedToInstagram !== "boolean") return false;

  const updated = await database.creatorVideo.updateMany({
    where: {
      id: uploadId,
      user: { creatorProfile: { is: { id: profileId, approvedAt: { not: null } } } },
    },
    data: { isUploadedToInstagram },
  });
  if (updated.count === 0) return false;

  revalidatePath("/dashboard/admin/profile");
  return true;
}

async function downloadProfileUpload(profileId: string, uploadId: string) {
  "use server";

  if (!(await getAuthenticatedUser())) notFound();

  const upload = await database.creatorVideo.findUnique({
    where: {
      id: uploadId,
      user: { creatorProfile: { is: { id: profileId, approvedAt: { not: null } } } },
    },
    select: { objectKey: true },
  });
  if (!upload) notFound();

  redirect(await signUploadDownload(upload.objectKey));
}

export async function ProfileUploads({ profileId, userId }: { profileId: string; userId: string }) {
  if (!(await getAuthenticatedUser())) return null;

  const uploads = await database.creatorVideo.findMany({
    where: { userId },
    orderBy: [{ uploadedAt: "desc" }, { id: "desc" }],
    select: { id: true, objectKey: true, uploadedAt: true, isUploadedToInstagram: true },
  });

  return (
    <CreatorPanel title="Uploaded files" icon={<List />}>
      {uploads.length === 0 ? (
        <p className="text-sm text-muted-foreground">No files uploaded yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {uploads.map((upload) => (
            <li key={upload.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="wrap-break-word font-medium">{uploadFilename(upload.objectKey)}</p>
                <time dateTime={upload.uploadedAt.toISOString()} className="text-sm text-muted-foreground">
                  {formatSubmissionDate(upload.uploadedAt)}
                </time>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <InstagramUploadCheckbox
                  checked={upload.isUploadedToInstagram}
                  saveAction={updateInstagramUploadStatus.bind(null, profileId, upload.id)}
                />
                <form action={downloadProfileUpload.bind(null, profileId, upload.id)}>
                  <button type="submit" className="text-sm font-semibold underline underline-offset-4">Download</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </CreatorPanel>
  );
}
