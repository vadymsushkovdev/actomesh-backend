#!/usr/bin/env python3
"""Modal submission sidecar for the Actomesh backend.

The NestJS backend has no Modal SDK, and the engine exposes no HTTP route
(see actomesh-engine/docs/modal_dev_backend_integration.md). This script is the
"small Python worker that owns Modal submission" that the doc recommends.

It reads one request as JSON on stdin. The `action` field picks the branch
(defaults to "process_video_batch" for backward compatibility):

    {
      "action": "process_video_batch",
      "app_name": "actomesh-engine",
      "environment": "dev",
      "bucket": "actomarrow-jobs",
      "region": "eu-central-1",
      "batch_id": "<uuid>",
      "jobs": [
        {
          "job_id": "<id>",
          "input_url": "https://.../video.mp4",   # presigned GET
          "filename": "video.mp4",
          "fps": 24,
          "max_people": 3,
          "max_frames": 0,
          "device": "cuda",
          "inference_type": "body",
          "start_time": 0
        }
      ]
    }

For each job it downloads the presigned input, uploads it to
`jobs/<job_id>/input/<filename>` in the jobs bucket, then calls the deployed
`process_video_batch_job` and prints the batch result JSON on stdout.

    {
      "action": "render_uploaded_model",
      "app_name": "actomesh-engine",
      "environment": "dev",
      "bucket": "actomarrow-jobs",
      "region": "eu-central-1",
      "job_id": "<id>",
      "model_url": "https://.../model.glb",   # presigned GET
      "model_filename": "model.glb",
      "tracks_key": "jobs/<id>/results/tracks/sam3d_body_tracks.pkl",
      "animation_fps": 24,
      "frame_step": 2,
      "animation_preview_mode": false
    }

Downloads the presigned rigged glb, uploads it to
`jobs/<job_id>/input/<model_filename>`, then calls the deployed
`render_uploaded_model_job` with `render_animation=True`; full textured/lit MP4
rendering is used by default unless `animation_preview_mode` is true.

Modal auth comes from MODAL_TOKEN_ID / MODAL_TOKEN_SECRET in the environment.
boto3 uses the standard AWS credential chain.
"""

from __future__ import annotations

import json
import mimetypes
import sys
import tempfile
import urllib.request
from pathlib import Path


def _fail(message: str) -> None:
    json.dump({"error": message}, sys.stdout)
    sys.stdout.flush()
    sys.exit(1)


def _download(url: str, destination: Path) -> None:
    with urllib.request.urlopen(url) as response:  # noqa: S310 - presigned URL
        destination.write_bytes(response.read())


def _run_process_video_batch(request: dict, boto3_module, modal_module) -> None:
    app_name = request["app_name"]
    environment = request["environment"]
    bucket = request["bucket"]
    region = request["region"]
    batch_id = request["batch_id"]
    jobs = request.get("jobs", [])

    if not jobs:
        _fail("no jobs in batch request")

    s3 = boto3_module.client("s3", region_name=region)

    items: list[dict] = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for job in jobs:
            job_id = job["job_id"]
            filename = job["filename"]
            local_path = tmp_dir / filename
            try:
                _download(job["input_url"], local_path)
            except Exception as exc:  # noqa: BLE001 - report and abort
                _fail(f"failed to download input for {job_id}: {exc}")

            input_key = f"jobs/{job_id}/input/{filename}"
            content_type = (
                mimetypes.guess_type(filename)[0]
                or "application/octet-stream"
            )
            try:
                s3.upload_file(
                    str(local_path),
                    bucket,
                    input_key,
                    ExtraArgs={"ContentType": content_type},
                )
            except Exception as exc:  # noqa: BLE001 - report and abort
                _fail(f"failed to upload input for {job_id}: {exc}")

            items.append(
                {
                    "job_id": job_id,
                    "input_key": input_key,
                    "fps": job["fps"],
                    "max_people": job["max_people"],
                    "max_frames": job["max_frames"],
                    "device": job["device"],
                    "inference_type": job["inference_type"],
                    "start_time": job.get("start_time", 0),
                }
            )

        try:
            fn = modal_module.Function.from_name(
                app_name,
                "process_video_batch_job",
                environment_name=environment,
            )
            result = fn.remote(batch_id, items, bucket=bucket, region=region)
        except Exception as exc:  # noqa: BLE001 - report and abort
            _fail(f"modal process_video_batch_job failed: {exc}")

    json.dump(result, sys.stdout)
    sys.stdout.flush()


def _run_render_uploaded_model(request: dict, boto3_module, modal_module) -> None:
    app_name = request["app_name"]
    environment = request["environment"]
    bucket = request["bucket"]
    region = request["region"]
    job_id = request["job_id"]
    model_url = request["model_url"]
    model_filename = request["model_filename"]
    tracks_key = request["tracks_key"]
    animation_fps = int(request.get("animation_fps", 12))
    frame_step = int(request.get("frame_step", 4))
    animation_preview_mode = bool(
        request.get("animation_preview_mode", False)
    )

    s3 = boto3_module.client("s3", region_name=region)
    rigged_glb_key = f"jobs/{job_id}/input/{model_filename}"

    with tempfile.TemporaryDirectory() as tmp:
        local_path = Path(tmp) / model_filename
        try:
            _download(model_url, local_path)
        except Exception as exc:  # noqa: BLE001 - report and abort
            _fail(f"failed to download model for {job_id}: {exc}")

        content_type = (
            mimetypes.guess_type(model_filename)[0]
            or "application/octet-stream"
        )
        try:
            s3.upload_file(
                str(local_path),
                bucket,
                rigged_glb_key,
                ExtraArgs={"ContentType": content_type},
            )
        except Exception as exc:  # noqa: BLE001 - report and abort
            _fail(f"failed to upload model for {job_id}: {exc}")

    try:
        fn = modal_module.Function.from_name(
            app_name,
            "render_uploaded_model_job",
            environment_name=environment,
        )
        result = fn.remote(
            job_id,
            rigged_glb_key=rigged_glb_key,
            tracks_key=tracks_key,
            render_animation=True,
            animation_preview_mode=animation_preview_mode,
            animation_fps=animation_fps,
            frame_step=frame_step,
            bucket=bucket,
            region=region,
        )
    except Exception as exc:  # noqa: BLE001 - report and abort
        _fail(f"render_uploaded_model_job failed: {exc}")

    json.dump(result, sys.stdout)
    sys.stdout.flush()


def main() -> None:
    try:
        request = json.load(sys.stdin)
    except json.JSONDecodeError as exc:
        _fail(f"invalid request json: {exc}")

    action = request.get("action", "process_video_batch")

    try:
        import boto3
        import modal
    except ImportError as exc:
        _fail(f"missing python dependency: {exc} (pip install modal boto3)")

    if action == "render_uploaded_model":
        _run_render_uploaded_model(request, boto3, modal)
    else:
        _run_process_video_batch(request, boto3, modal)


if __name__ == "__main__":
    main()
