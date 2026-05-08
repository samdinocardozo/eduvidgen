from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from typing import Any, Dict, Generator, Optional

from dotenv import load_dotenv
from generate_audio import generate_full_audio, generate_scene_audios, load_tts
from generate_html import generate_html_from_script
from generate_snapshots import capture_snapshots_from_html
from generate_script import TOPIC, generate_raw_script
from repair_raw_output import repair_raw_text_to_script
from compile_video import compile_video_for_subtopic

load_dotenv()

OUTPUT_DIR = Path("outputs")
RAW_DIR = OUTPUT_DIR / "raw"
JSON_DIR = OUTPUT_DIR / "json"
HTML_DIR = OUTPUT_DIR / "html"


def safe_filename(name: str) -> str:
    return name.strip().lower().replace(" ", "_")


def ensure_output_dirs():
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    JSON_DIR.mkdir(parents=True, exist_ok=True)
    HTML_DIR.mkdir(parents=True, exist_ok=True)


def upload_to_supabase(file_path: Path, bucket: str, folder: str) -> Optional[str]:
    try:
        from supabase import create_client, Client
        supabase_url = os.getenv("SUPABASE_URL")
        supabase_key = os.getenv("SUPABASE_SERVICE_KEY")
        
        print(f"DEBUG: SUPABASE_URL = {supabase_url}")
        print(f"DEBUG: SUPABASE_KEY exists = {bool(supabase_key)}")
        
        if not supabase_url or not supabase_key:
            print(f"Supabase credentials not found, skipping upload: {file_path}")
            return None
        
        supabase: Client = create_client(supabase_url, supabase_key)
        
        file_name = f"{folder}/{file_path.name}"
        print(f"DEBUG: Uploading {file_path} to bucket {bucket}/{file_name}")
        
        with open(file_path, "rb") as f:
            response = supabase.storage.from_(bucket).upload(
                path=file_name,
                file=f
            )
        
        print(f"DEBUG: Upload response = {response}")
        
        public_url = supabase.storage.from_(bucket).get_public_url(file_name)
        print(f"DEBUG: Public URL = {public_url}")
        print("UPLOAD RESULT:", public_url)

        return public_url
    except Exception as e:
        import traceback
        print(f"DEBUG: Full error traceback:")
        print(traceback.format_exc())
        print("UPLOAD ERROR:", str(e))
        print(f"Failed to upload {file_path}: {e}")
        return None


def run_pipeline(
    subtopic: str,
    user_id: str,
    supabase_bucket: str = "projects",
    base_folder: str = "outputs"
) -> Generator[tuple[str, Optional[dict]], None, None]:
    """
    Run the full pipeline with progress updates.
    Yields (status_message, output_urls_dict) tuples.
    """
    subtopic_clean = subtopic.title().strip()
    subtopic_tag = safe_filename(subtopic_clean)
    
    ensure_output_dirs()
    
    raw_file = RAW_DIR / f"raw_output_{subtopic_tag}.txt"
    json_file = JSON_DIR / f"script_{subtopic_tag}.json"
    html_file = HTML_DIR / f"{subtopic_tag}.html"
    frame_dir = Path(base_folder) / "frames" / subtopic_tag
    audio_dir = Path(base_folder) / "audio" / subtopic_tag
    full_audio_file = Path(base_folder) / "audio" / f"{subtopic_tag}_full.wav"
    video_file = Path(base_folder) / "video" / f"{subtopic_tag}.mp4"
    
    output_urls = {
        "html_url": None,
        "frame_urls": [],
        "audio_urls": [],
        "full_audio_url": None,
        "video_url": None
    }
    
    yield ("initializing", output_urls)
    
    try:
        yield ("loading_llm", output_urls)
        raw_output = generate_raw_script(subtopic_clean)
        raw_file.write_text(raw_output, encoding="utf-8")
        
        yield ("generating_script", output_urls)
        script_data = repair_raw_text_to_script(
            raw_text=raw_output,
            fallback_topic=TOPIC,
            fallback_subtopic=subtopic_clean
        )
        json_file.write_text(
            json.dumps(script_data, indent=2, ensure_ascii=False),
            encoding="utf-8"
        )

        script_content = json.dumps(script_data, ensure_ascii=False)
        output_urls["script_content"] = script_content
        output_urls["scenes"] = script_data.get("scenes", [])
        
        yield ("generating_html", output_urls)
        generate_html_from_script(script_data, str(html_file))
        
        if html_file.exists():
            url = upload_to_supabase(html_file, supabase_bucket, f"{user_id}/{subtopic_tag}")
            output_urls["html_url"] = url
        yield ("html_generated", output_urls)
        
        yield ("capturing_snapshots", output_urls)
        capture_snapshots_from_html(
            html_file=str(html_file),
            output_dir=str(frame_dir)
        )
        
        if frame_dir.exists():
            frame_urls = []
            for frame in sorted(frame_dir.glob("frame_*.png")):
                url = upload_to_supabase(frame, supabase_bucket, f"{user_id}/{subtopic_tag}/frames")
                if url:
                    frame_urls.append(url)
            output_urls["frame_urls"] = frame_urls
        yield ("snapshots_captured", output_urls)
        
        yield ("generating_audio", output_urls)
        scene_audio_files = generate_scene_audios(script_data, str(audio_dir))
        
        if audio_dir.exists():
            audio_urls = []
            for audio in sorted(audio_dir.glob("scene_*.wav")):
                url = upload_to_supabase(audio, supabase_bucket, f"{user_id}/{subtopic_tag}/audio")
                if url:
                    audio_urls.append(url)
            output_urls["audio_urls"] = audio_urls
        
        generate_full_audio(script_data, str(full_audio_file))
        
        if full_audio_file.exists():
            url = upload_to_supabase(full_audio_file, supabase_bucket, f"{user_id}/{subtopic_tag}/audio")
            output_urls["full_audio_url"] = url
        yield ("audio_generated", output_urls)
        
        yield ("compiling_video", output_urls)
        compile_video_for_subtopic(subtopic_tag)
        
        if video_file.exists():
            url = upload_to_supabase(video_file, supabase_bucket, f"{user_id}/{subtopic_tag}")
            output_urls["video_url"] = url
        yield ("video_compiled", output_urls)
        
        yield ("completed", output_urls)
        
    except Exception as e:
        yield (f"error: {str(e)}", output_urls)
        raise


def run_pipeline_simple(subtopic: str, user_id: str) -> dict:
    """
    Simplified run that returns final result.
    """
    result = {"status": "pending", "output_urls": {}, "error": None}
    
    for status, output_urls in run_pipeline(subtopic, user_id):
        result["status"] = status
        result["output_urls"] = output_urls
        
        if status.startswith("error"):
            result["error"] = status
            break
        if status == "completed":
            break
    
    return result


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='Run EduVidGen pipeline')
    parser.add_argument('subtopic', nargs='?', help='Subtopic for the video')
    parser.add_argument('user_id', nargs='?', default='anonymous', help='User ID')
    args = parser.parse_args()
    
    subtopic = (args.subtopic or '').strip()
    if not subtopic:
        print("No subtopic entered. Exiting.")
        sys.exit(1)
    
    user_id = (args.user_id or '').strip() or 'anonymous'
    
    final_video_url = None
    for status, urls in run_pipeline(subtopic, user_id):
        print(f"Status: {status}")
        sys.stdout.flush()
        if urls.get("video_url"):
            final_video_url = urls["video_url"]
            print(f"Video URL: {urls['video_url']}")
            sys.stdout.flush()

    json_file = JSON_DIR / f"script_{safe_filename(subtopic.title())}.json"
    if json_file.exists():
        script_content = json_file.read_text(encoding="utf-8")
        script_no_newlines = script_content.replace('\n', ' ').replace('\r', '').strip()
        print(f"Script: {script_no_newlines}")
        sys.stdout.flush()
        script_data = json.loads(script_content)
        if "scenes" in script_data:
            scenes_json = json.dumps(script_data["scenes"], ensure_ascii=False)
            print(f"Scenes: {scenes_json}")
            sys.stdout.flush()

if final_video_url:
    print(final_video_url)
