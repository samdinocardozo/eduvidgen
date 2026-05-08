from __future__ import annotations

from html import escape
from pathlib import Path
from typing import Any, Dict, List


def paragraphize(text: str) -> List[str]:
    text = str(text).strip()
    if not text:
        return []
    parts = [p.strip() for p in text.split("\n") if p.strip()]
    return parts if parts else [text]


def generate_html_from_script(script: Dict[str, Any], output_path: str):
    topic = str(script.get("topic", "Educational Content")).strip()
    subtopic = str(script.get("subtopic", "Subtopic")).strip()
    objectives = script.get("learning_objectives", [])
    scenes = script.get("scenes", [])

    topic_html = escape(topic)
    subtopic_html = escape(subtopic)

    objectives_html = ""
    if objectives:
        items = "\n".join(
            f"""
            <li class="obj-item">
                <span class="obj-bullet">◆</span>
                <span>{escape(str(obj))}</span>
            </li>"""
            for obj in objectives
            if str(obj).strip()
        )
        objectives_html = f"""
        <section class="card objectives-card">
            <div class="card-label">LEARNING OBJECTIVES</div>
            <ul class="objectives">
                {items}
            </ul>
        </section>
        """

    scenes_html = ""
    for i, scene in enumerate(scenes, start=1):
        slide_title = escape(str(scene.get("slide_title", f"Part {i}")).strip())
        narration = str(scene.get("narration", "")).strip()

        paragraphs = paragraphize(narration)
        if not paragraphs:
            paragraphs = ["No content found."]

        narration_html = "\n".join(
            f"<p>{escape(p)}</p>" for p in paragraphs
        )

        scenes_html += f"""
        <section class="scene-card" style="animation-delay: {0.1 * i:.1f}s">
            <div class="scene-index">{i:02d}</div>
            <div class="scene-content">
                <h3 class="scene-title">{slide_title}</h3>
                <div class="scene-body">
                    {narration_html}
                </div>
            </div>
            <div class="scene-accent"></div>
        </section>
        """

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{topic_html} — {subtopic_html}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
    <style>
        :root {{
            --bg:          #0d1117;
            --surface:     #161b22;
            --surface-2:   #1c2330;
            --border:      rgba(255,255,255,0.07);
            --gold:        #d4a853;
            --gold-dim:    rgba(212,168,83,0.15);
            --gold-glow:   rgba(212,168,83,0.08);
            --text:        #e6edf3;
            --text-muted:  #8b949e;
            --text-faint:  #484f58;
            --accent:      #3b82f6;
            --accent-dim:  rgba(59,130,246,0.12);
            --radius-sm:   10px;
            --radius-md:   18px;
            --radius-lg:   24px;
        }}

        *, *::before, *::after {{
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }}

        html {{
            scroll-behavior: smooth;
        }}

        body {{
            background-color: var(--bg);
            color: var(--text);
            font-family: 'DM Sans', sans-serif;
            font-size: 16px;
            line-height: 1.7;
            min-height: 100vh;
            overflow-x: hidden;
        }}

        /* ── Ambient background ── */
        body::before {{
            content: '';
            position: fixed;
            inset: 0;
            background:
                radial-gradient(ellipse 80% 50% at 20% -10%, rgba(212,168,83,0.07) 0%, transparent 60%),
                radial-gradient(ellipse 60% 40% at 85% 110%, rgba(59,130,246,0.06) 0%, transparent 60%);
            pointer-events: none;
            z-index: 0;
        }}

        /* ── Noise texture overlay ── */
        body::after {{
            content: '';
            position: fixed;
            inset: 0;
            background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E");
            opacity: 0.4;
            pointer-events: none;
            z-index: 0;
        }}

        .container {{
            position: relative;
            z-index: 1;
            width: min(1080px, 94%);
            margin: 0 auto;
            padding: 48px 0 80px;
        }}

        /* ── Hero ── */
        .hero {{
            position: relative;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--radius-lg);
            padding: 52px 56px;
            margin-bottom: 32px;
            overflow: hidden;
            animation: fadeUp 0.6s ease both;
        }}

        .hero::before {{
            content: '';
            position: absolute;
            top: -1px; left: -1px; right: -1px;
            height: 3px;
            background: linear-gradient(90deg, var(--gold), #f0c060, var(--gold));
            border-radius: var(--radius-lg) var(--radius-lg) 0 0;
        }}

        .hero::after {{
            content: '';
            position: absolute;
            inset: 0;
            background: radial-gradient(ellipse 70% 80% at 0% 50%, var(--gold-glow), transparent 60%);
            pointer-events: none;
        }}

        .hero-eyebrow {{
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.7rem;
            font-weight: 500;
            letter-spacing: 0.16em;
            text-transform: uppercase;
            color: var(--gold);
            background: var(--gold-dim);
            border: 1px solid rgba(212,168,83,0.25);
            border-radius: 100px;
            padding: 5px 14px;
            margin-bottom: 24px;
        }}

        .hero-eyebrow::before {{
            content: '';
            width: 6px; height: 6px;
            border-radius: 50%;
            background: var(--gold);
            box-shadow: 0 0 6px var(--gold);
            animation: pulse 2s ease-in-out infinite;
        }}

        .hero h1 {{
            font-family: 'Cormorant Garamond', serif;
            font-size: clamp(2.2rem, 5vw, 3.4rem);
            font-weight: 700;
            letter-spacing: -0.01em;
            line-height: 1.15;
            color: var(--text);
            margin-bottom: 14px;
        }}

        .hero-sub {{
            font-family: 'DM Sans', sans-serif;
            font-size: 1rem;
            font-weight: 300;
            color: var(--text-muted);
            display: flex;
            align-items: center;
            gap: 10px;
        }}

        .hero-sub::before {{
            content: '';
            display: inline-block;
            width: 28px; height: 1px;
            background: var(--gold);
            opacity: 0.6;
        }}

        .hero-decoration {{
            position: absolute;
            right: 52px;
            top: 50%;
            transform: translateY(-50%);
            font-family: 'Cormorant Garamond', serif;
            font-size: 9rem;
            font-weight: 700;
            color: rgba(255,255,255,0.022);
            user-select: none;
            pointer-events: none;
            line-height: 1;
            letter-spacing: -0.05em;
        }}

        /* ── Cards ── */
        .card {{
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--radius-md);
            padding: 28px 32px;
            margin-bottom: 20px;
            animation: fadeUp 0.6s ease both;
            animation-delay: 0.05s;
        }}

        .card-label {{
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.65rem;
            letter-spacing: 0.18em;
            text-transform: uppercase;
            color: var(--gold);
            margin-bottom: 18px;
            opacity: 0.9;
        }}

        /* ── Objectives ── */
        .objectives-card {{
            background: linear-gradient(135deg, var(--surface), var(--surface-2));
        }}

        .objectives {{
            list-style: none;
            display: flex;
            flex-direction: column;
            gap: 12px;
        }}

        .obj-item {{
            display: flex;
            align-items: baseline;
            gap: 12px;
            font-size: 0.95rem;
            color: var(--text);
            line-height: 1.6;
        }}

        .obj-bullet {{
            color: var(--gold);
            font-size: 0.5rem;
            flex-shrink: 0;
            margin-top: 2px;
        }}

        /* ── Scene Cards ── */
        .scene-card {{
            position: relative;
            display: flex;
            gap: 0;
            background: var(--surface);
            border: 1px solid var(--border);
            border-radius: var(--radius-md);
            margin-bottom: 16px;
            overflow: hidden;
            opacity: 0;
            animation: fadeUp 0.55s ease forwards;
            transition: border-color 0.25s, box-shadow 0.25s;
        }}

        .scene-card:hover {{
            border-color: rgba(212,168,83,0.22);
            box-shadow: 0 0 0 1px rgba(212,168,83,0.08), 0 8px 40px rgba(0,0,0,0.35);
        }}

        .scene-card:hover .scene-accent {{
            opacity: 1;
        }}

        .scene-index {{
            flex-shrink: 0;
            width: 68px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.78rem;
            font-weight: 500;
            color: var(--text-faint);
            background: var(--surface-2);
            border-right: 1px solid var(--border);
            letter-spacing: 0.05em;
            transition: color 0.25s;
        }}

        .scene-card:hover .scene-index {{
            color: var(--gold);
        }}

        .scene-content {{
            flex: 1;
            padding: 26px 30px;
        }}

        .scene-title {{
            font-family: 'Cormorant Garamond', serif;
            font-size: 1.3rem;
            font-weight: 600;
            color: var(--text);
            margin-bottom: 14px;
            letter-spacing: 0.01em;
            line-height: 1.3;
        }}

        .scene-body p {{
            font-size: 0.95rem;
            font-weight: 300;
            color: var(--text-muted);
            line-height: 1.85;
            margin-bottom: 10px;
        }}

        .scene-body p:last-child {{
            margin-bottom: 0;
        }}

        /* Right glow on hover */
        .scene-accent {{
            position: absolute;
            top: 0; right: 0;
            width: 3px;
            height: 100%;
            background: linear-gradient(180deg, var(--gold), transparent);
            opacity: 0;
            transition: opacity 0.3s;
            border-radius: 0 var(--radius-md) var(--radius-md) 0;
        }}

        /* ── Divider ── */
        .section-divider {{
            display: flex;
            align-items: center;
            gap: 16px;
            margin: 36px 0 24px;
            opacity: 0;
            animation: fadeUp 0.5s ease 0.3s forwards;
        }}

        .section-divider-line {{
            flex: 1;
            height: 1px;
            background: var(--border);
        }}

        .section-divider-label {{
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.65rem;
            letter-spacing: 0.2em;
            text-transform: uppercase;
            color: var(--text-faint);
        }}

        /* ── Footer ── */
        .footer {{
            margin-top: 60px;
            padding-top: 28px;
            border-top: 1px solid var(--border);
            display: flex;
            align-items: center;
            justify-content: space-between;
            opacity: 0;
            animation: fadeUp 0.5s ease 0.8s forwards;
        }}

        .footer-brand {{
            font-family: 'Cormorant Garamond', serif;
            font-size: 1.05rem;
            font-weight: 600;
            color: var(--text-faint);
            letter-spacing: 0.05em;
        }}

        .footer-brand span {{
            color: var(--gold);
        }}

        .footer-meta {{
            font-family: 'JetBrains Mono', monospace;
            font-size: 0.65rem;
            letter-spacing: 0.12em;
            color: var(--text-faint);
        }}

        /* ── Animations ── */
        @keyframes fadeUp {{
            from {{ opacity: 0; transform: translateY(20px); }}
            to   {{ opacity: 1; transform: translateY(0); }}
        }}

        @keyframes pulse {{
            0%, 100% {{ opacity: 1; }}
            50%       {{ opacity: 0.4; }}
        }}

        /* ── Responsive ── */
        @media (max-width: 680px) {{
            .hero {{ padding: 32px 28px; }}
            .hero h1 {{ font-size: 1.9rem; }}
            .hero-decoration {{ display: none; }}
            .scene-index {{ width: 44px; font-size: 0.7rem; }}
            .scene-content {{ padding: 20px 20px; }}
            .container {{ padding: 28px 0 60px; }}
        }}
    </style>
</head>
<body>
    <div class="container">

        <header class="hero">
            <div class="hero-eyebrow">EduVidGen · AI Lecture Series</div>
            <h1>{topic_html}</h1>
            <p class="hero-sub">{subtopic_html}</p>
            <div class="hero-decoration">{topic_html[0] if topic_html else "E"}</div>
        </header>

        {objectives_html}

        <div class="section-divider">
            <div class="section-divider-line"></div>
            <span class="section-divider-label">Lecture Scenes</span>
            <div class="section-divider-line"></div>
        </div>

        {scenes_html}

        <footer class="footer">
            <div class="footer-brand">Edu<span>Vid</span>Gen</div>
            <div class="footer-meta">DBCE · Linear Data Structures</div>
        </footer>

    </div>
</body>
</html>
"""

    Path(output_path).write_text(html, encoding="utf-8")
