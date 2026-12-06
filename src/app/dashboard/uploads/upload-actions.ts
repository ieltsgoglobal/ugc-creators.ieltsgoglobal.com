"use server";

import { randomUUID } from "node:crypto";
import { HeadObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { database } from "@/lib/database";
import { getCreatorAccount } from "../_lib/creator-data";
import { getUploadStorage, signUploadDownload } from "./upload-storage";

export async function startUpload(filename: string) {
  const user = await getCreatorAccount();
  if (typeof filename !== "string") throw new Error("Choose a file.");
  const safeFilename = Array.from(filename.replace(/[/\\\u0000-\u001f\u007f]/g, "_").trim())
    .slice(0, 150).join("") || "file";
  const objectKey = `uploads/${user.id}/${randomUUID()}/${safeFilename === "." || safeFilename === ".." ? "file" : safeFilename}`;
  const { bucket, client } = getUploadStorage();
  const url = await getSignedUrl(client, new PutObjectCommand({ Bucket: bucket, Key: objectKey }),
    { expiresIn: 3600 });
  return { objectKey, url };
}

export async function completeUpload(objectKey: string) {
  const user = await getCreatorAccount();
  if (typeof objectKey !== "string" || !objectKey.startsWith(`uploads/${user.id}/`)) {
    throw new Error("Invalid upload.");
  }

  const { bucket, client } = getUploadStorage();
  await client.send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey }));
  await database.creatorVideo.upsert({
    where: { objectKey },
    create: { userId: user.id, objectKey },
    update: {},
  });
  revalidatePath("/dashboard/uploads");
}

export async function downloadUpload(id: string) {
  const user = await getCreatorAccount();
  const upload = await database.creatorVideo.findUnique({
    where: { id, userId: user.id },
    select: { objectKey: true },
  });
  if (!upload) redirect("/dashboard/uploads");

  redirect(await signUploadDownload(upload.objectKey));
}
