"use client";

import { useState, type FormEvent } from "react";
import { completeUpload, startUpload } from "./upload-actions";

function sendFile(url: string, file: File, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100));
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new Error("Storage rejected the upload."));
    };
    request.onerror = () => reject(new Error("Upload connection failed."));
    request.open("PUT", url);
    request.send(file);
  });
}

export function UploadForm() {
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [pendingObjectKey, setPendingObjectKey] = useState<string | null>(null);

  async function submitUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || !file.name || progress !== null) return;

    setMessage("");
    setProgress(0);
    let objectKey = pendingObjectKey;
    try {
      if (!objectKey) {
        const upload = await startUpload(file.name);
        await sendFile(upload.url, file, setProgress);
        objectKey = upload.objectKey;
        setPendingObjectKey(objectKey);
      }
      setProgress(100);
      await completeUpload(objectKey);
      setPendingObjectKey(null);
      form.reset();
      setMessage("Upload added to the log.");
    } catch {
      setMessage(objectKey ? "Could not save the log entry. Try saving again." : "Upload failed. Try again.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <form onSubmit={submitUpload} className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 gap-2 text-sm font-medium">
          Choose a file
          <input name="file" type="file" required disabled={progress !== null}
            onChange={() => { setPendingObjectKey(null); setMessage(""); }}
            className="max-w-full file:mr-2 file:border file:border-border file:px-3 file:py-2" />
        </label>
        <button type="submit" disabled={progress !== null}
          className="bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
          {pendingObjectKey ? "Save upload" : "Upload"}
        </button>
      </div>
      {progress !== null && <progress aria-label="Upload progress" value={progress} max={100} className="w-full" />}
      <p role="status" className="text-sm text-muted-foreground">
        {progress === null ? message : progress === 100 ? "Saving upload…" : `Uploading… ${progress}%`}
      </p>
    </form>
  );
}
