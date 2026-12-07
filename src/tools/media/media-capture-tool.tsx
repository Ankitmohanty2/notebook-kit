"use client";

import { useEffect, useRef, useState } from "react";
import { downloadBlob } from "@/lib/download";
import { BarButton, Notice, PaneBar, ToolFrame } from "../shared/frame";
import type { ToolProps } from "../types";

type CaptureMode = "voice" | "webcam-photo" | "webcam-video" | "screen";

export function mediaCaptureTool(mode: CaptureMode) {
  return function CaptureTool({ slug }: ToolProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [recording, setRecording] = useState(false);
    const [chunks, setChunks] = useState<Blob[]>([]);
    const recorder = useRef<MediaRecorder | null>(null);
    const [photo, setPhoto] = useState<string | null>(null);

    useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream]);

    const start = async () => {
      const constraints: MediaStreamConstraints =
        mode === "screen"
          ? { video: true, audio: true }
          : mode === "voice"
            ? { audio: true }
            : { video: true, audio: mode === "webcam-video" };
      const media =
        mode === "screen" && navigator.mediaDevices.getDisplayMedia
          ? await navigator.mediaDevices.getDisplayMedia(constraints)
          : await navigator.mediaDevices.getUserMedia(constraints);
      setStream(media);
      if (videoRef.current && media.getVideoTracks().length) {
        videoRef.current.srcObject = media;
        void videoRef.current.play();
      }
    };

    const snap = () => {
      const v = videoRef.current;
      if (!v) return;
      const canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      canvas.getContext("2d")!.drawImage(v, 0, 0);
      setPhoto(canvas.toDataURL("image/png"));
    };

    const rec = () => {
      if (!stream) return;
      const mr = new MediaRecorder(stream);
      recorder.current = mr;
      const parts: Blob[] = [];
      mr.ondataavailable = (e) => e.data.size && parts.push(e.data);
      mr.onstop = () => {
        setChunks(parts);
        const blob = new Blob(parts, { type: parts[0]?.type || "video/webm" });
        downloadBlob(blob, `${slug}.webm`);
      };
      mr.start();
      setRecording(true);
    };

    const stop = () => {
      recorder.current?.stop();
      setRecording(false);
    };

    return (
      <ToolFrame status={stream ? "ok" : "idle"} rail={<Notice tone="info">Permissions stay in the browser; nothing uploads.</Notice>}>
        <PaneBar
          actions={
            <>
              <BarButton onClick={() => void start()}>Start</BarButton>
              {mode === "webcam-photo" ? <BarButton onClick={snap}>Capture</BarButton> : null}
              {mode !== "webcam-photo" ? <BarButton onClick={recording ? stop : rec}>{recording ? "Stop" : "Record"}</BarButton> : null}
            </>
          }
        >
          <span className="label text-[10px]">{slug}</span>
        </PaneBar>
        {mode !== "voice" ? <video ref={videoRef} className="mx-auto max-h-80 p-4" muted playsInline /> : null}
        {photo ? <img src={photo} alt="Capture" className="mx-auto max-h-80 p-4" /> : null}
        {chunks.length ? <p className="p-4 text-sm text-ink-2">Recording saved.</p> : null}
      </ToolFrame>
    );
  };
}