import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export function getUploadStorage() {
  const { NEON_STORAGE_ENDPOINT, NEON_STORAGE_REGION, NEON_STORAGE_BUCKET,
    NEON_STORAGE_ACCESS_KEY_ID, NEON_STORAGE_SECRET_ACCESS_KEY } = process.env;
  if (!NEON_STORAGE_ENDPOINT || !NEON_STORAGE_REGION || !NEON_STORAGE_BUCKET
    || !NEON_STORAGE_ACCESS_KEY_ID || !NEON_STORAGE_SECRET_ACCESS_KEY) {
    throw new Error("Upload storage is not configured.");
  }

  return {
    bucket: NEON_STORAGE_BUCKET,
    client: new S3Client({
      endpoint: NEON_STORAGE_ENDPOINT,
      region: NEON_STORAGE_REGION,
      forcePathStyle: true,
      requestChecksumCalculation: "WHEN_REQUIRED",
      credentials: {
        accessKeyId: NEON_STORAGE_ACCESS_KEY_ID,
        secretAccessKey: NEON_STORAGE_SECRET_ACCESS_KEY,
      },
    }),
  };
}

export function uploadFilename(objectKey: string) {
  return objectKey.split("/").at(-1) ?? "file";
}

export async function signUploadDownload(objectKey: string) {
  const { bucket, client } = getUploadStorage();
  return getSignedUrl(client, new GetObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ResponseContentDisposition: "attachment",
  }), { expiresIn: 300 });
}
