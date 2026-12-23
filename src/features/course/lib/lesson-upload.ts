/** Browser side of a lesson's video: reading the file and sending it to the private bucket. */
import * as tus from "tus-js-client";
import { createClient } from "@/lib/supabase/client";
import { COURSE_VIDEO_BUCKET } from "./playback-config";
import { pickResumableUpload } from "./resume-upload";

const HTTP_PAYLOAD_TOO_LARGE = 413;

/** Read a video's duration from the file itself, without uploading it first. */
export function readDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const probe = document.createElement("video");
    probe.preload = "metadata";
    probe.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(probe.duration);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    probe.src = url;
  });
}

/**
 * TUS resumable upload into the private bucket as the signed-in admin. A Zoom
 * recording runs to hundreds of megabytes; a dropped connection resumes from
 * the last chunk instead of starting over.
 */
export function uploadResumable(
  file: File,
  path: string,
  onProgress: (percent: number) => void,
): Promise<void> {
  const supabase = createClient();
  return new Promise((resolve, reject) => {
    const upload = new tus.Upload(file, {
      endpoint: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: { "x-upsert": "true" },
      // A fresh token on every request: a long recording can outlive the one
      // that was current when the upload started (tokens last about an hour).
      onBeforeRequest: async (req) => {
        const { data } = await supabase.auth.getSession();
        req.setHeader("authorization", `Bearer ${data.session?.access_token ?? ""}`);
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      // Supabase's TUS endpoint requires 6 MB chunks.
      chunkSize: 6 * 1024 * 1024,
      metadata: {
        bucketName: COURSE_VIDEO_BUCKET,
        objectName: path,
        contentType: "video/mp4",
        cacheControl: "3600",
      },
      onError: reject,
      onProgress: (sent, total) => onProgress(Math.round((sent / total) * 100)),
      onSuccess: () => resolve(),
    });
    upload
      .findPreviousUploads()
      .then((previous) => {
        const resumable = pickResumableUpload(previous, path);
        if (resumable) upload.resumeFromPreviousUpload(resumable);
        upload.start();
      })
      .catch(reject);
  });
}

/** The storage size limit refused the file, so trying again will not help. */
export const isTooLargeError = (error: unknown): boolean =>
  error instanceof tus.DetailedError && error.originalResponse?.getStatus() === HTTP_PAYLOAD_TOO_LARGE;
