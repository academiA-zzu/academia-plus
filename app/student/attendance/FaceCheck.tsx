"use client";

import { useEffect, useRef, useState } from "react";

export type FaceResult = {
  state: "matched" | "mismatch" | "no_reference" | "unavailable";
  distance: number | null;
};

/**
 * Optional face-similarity check, performed entirely on the device.
 *
 * This compares a live capture with the student's profile photo using
 * face-api.js. It is NOT liveness detection and must never be described as
 * proof of identity: a photograph can be held up to a camera. Only the match
 * distance is sent to the server; the photo and face descriptor never leave
 * the browser. A mismatch is flagged for teacher review, not rejected.
 */
export function FaceCheck({
  avatarUrl,
  disabled,
  onComplete,
}: {
  avatarUrl: string | null;
  disabled: boolean;
  onComplete: (result: FaceResult) => void;
}) {
  const [open, setOpen] = useState(false);
  const [consent, setConsent] = useState(false);
  // Consent alone must not swap the panel: the camera has to be requested by
  // an explicit press, otherwise the dialog jumps to a dead preview.
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState(
    "Models load only when you open this check.",
  );
  const [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const reference = useRef<Float32Array | null>(null);

  function stopCamera() {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  }
  useEffect(() => stopCamera, []);

  async function prepare() {
    if (!avatarUrl) {
      setBusy(true);
      setStatus("There is no profile photo to compare with. Teacher review.");
      setOpen(false);
      setStarted(false);
      onComplete({ state: "no_reference", distance: null });
      setBusy(false);
      return;
    }
    setBusy(true);
    setStatus("Loading the on-device face models…");
    try {
      const faceapi = await import("face-api.js");
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
        faceapi.nets.faceLandmark68Net.loadFromUri("/models"),
        faceapi.nets.faceRecognitionNet.loadFromUri("/models"),
      ]);

      setStatus("Reading the profile photo…");
      const image = document.createElement("img");
      image.crossOrigin = "anonymous";
      image.src = avatarUrl;
      await image.decode();
      const detected = await faceapi
        .detectSingleFace(image, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detected) {
        setStatus(
          "No face is visible in the profile photo. Teacher review is required.",
        );
        setBusy(false);
        return;
      }
      reference.current = detected.descriptor;

      setStatus("Starting the camera…");
      // If the permission prompt is ignored the promise never settles, so the
      // dialog would sit on this line for ever. Give it 20 seconds.
      stream.current = await Promise.race([
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 640, height: 480 },
          audio: false,
        }),
        new Promise<never>((_, reject) =>
          window.setTimeout(
            () =>
              reject(
                new Error(
                  "The camera did not answer. Allow camera access for this site and try again.",
                ),
              ),
            20000,
          ),
        ),
      ]);
      if (video.current) {
        video.current.srcObject = stream.current;
        await video.current.play();
      }
      setStatus("Centre your face, then take the photo.");
    } catch (error) {
      setStatus(
        error instanceof Error
          ? `Face check is unavailable: ${error.message}`
          : "Face check is unavailable on this device.",
      );
    }
    setBusy(false);
  }

  async function capture() {
    if (!video.current || !reference.current) return;
    setBusy(true);
    setStatus("Comparing the live photo with the profile photo…");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.current.videoWidth || 640;
      canvas.height = video.current.videoHeight || 480;
      canvas.getContext("2d")?.drawImage(video.current, 0, 0);
      const faceapi = await import("face-api.js");
      const detected = await faceapi
        .detectSingleFace(canvas, new faceapi.TinyFaceDetectorOptions())
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detected) {
        setStatus(
          "No face detected. Try brighter light and look straight at the camera.",
        );
        setBusy(false);
        return;
      }

      const distance = faceapi.euclideanDistance(
        reference.current,
        detected.descriptor,
      );
      const matched = distance < 0.5;
      stopCamera();
      setOpen(false);
      setStarted(false);
      onComplete({
        state: matched ? "matched" : "mismatch",
        distance: Math.round(distance * 1000) / 1000,
      });
    } catch {
      setStatus(
        "The photo could not be checked. You can continue with teacher review.",
      );
    }
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setStatus("Models load only when you open this check.");
          setStarted(false);
          setConsent(false);
          setOpen(true);
        }}
        className="mt-2 w-full rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-2.5 text-[11.5px] font-medium text-[#1d4ed8] transition hover:bg-[#dbeafe] disabled:opacity-45"
      >
        Submit with face check + location
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Face similarity check"
          className="fixed inset-0 z-[1600] flex items-center justify-center bg-[#0f172a]/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-semibold text-[#0f172a]">
                  Face similarity check
                </h2>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#64748b]">
                  Compares one photo with your profile photo. This is not
                  liveness detection and a mismatch still goes to your teacher.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close face check"
                onClick={() => {
                  stopCamera();
                  setOpen(false);
                  setStarted(false);
                  setStatus("Models load only when you open this check.");
                }}
                className="rounded-md px-2 py-1 text-[#64748b] hover:bg-[#f1f5f9]"
              >
                ×
              </button>
            </div>

            {!started ? (
              <div className="mt-4 rounded-xl border border-[#e5e7eb] bg-[#f8fafc] p-3.5">
                <label className="flex items-start gap-2.5 text-[12px] leading-relaxed text-[#475569]">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I allow one camera photo to be compared on this device. No
                    photo or face descriptor leaves this browser; only the match
                    distance is sent with attendance.
                  </span>
                </label>
                <button
                  type="button"
                  disabled={!consent || busy}
                  onClick={() => {
                    setStarted(true);
                    void prepare();
                  }}
                  className="mt-3 w-full rounded-lg bg-[#1d4ed8] px-3 py-2 text-[12px] font-medium text-white disabled:opacity-45"
                >
                  {busy ? "Preparing…" : "Start face check"}
                </button>
                {!avatarUrl ? (
                  <p className="mt-2 text-[11px] text-[#92400e]">
                    There is no profile photo to compare with. Continuing will
                    mark the attendance for teacher review.
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="mt-4">
                <video
                  ref={video}
                  muted
                  playsInline
                  className="aspect-video w-full rounded-xl bg-[#0f172a] object-cover"
                />
                <button
                  type="button"
                  disabled={busy || !stream.current}
                  onClick={() => void capture()}
                  className="mt-3 w-full rounded-lg bg-[#1d4ed8] px-3 py-2 text-[12px] font-medium text-white disabled:opacity-45"
                >
                  {busy ? "Checking…" : "Take photo and compare"}
                </button>
              </div>
            )}

            <p
              role="status"
              className="mt-3 text-[11px] leading-relaxed text-[#64748b]"
            >
              {status}
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
