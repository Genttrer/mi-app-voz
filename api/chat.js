<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Habla</title>
  <style>
    :root {
      --bg: #070b12;
      --surface: #0f1624;
      --surface-2: #151f32;
      --border: #25334d;
      --text: #f3f6fb;
      --muted: #94a3b8;
      --accent: #3b82f6;
      --accent-2: #8b5cf6;
      --ok: #22c55e;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100dvh;
      font-family: system-ui, -apple-system, sans-serif;
      background: radial-gradient(circle at 50% 0%, #13223d 0%, var(--bg) 55%);
      color: var(--text);
      display: flex;
      justify-content: center;
    }
    .app {
      width: 100%;
      max-width: 520px;
      min-height: 100dvh;
      padding: 18px 16px 28px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .screen { display: none; flex-direction: column; gap: 16px; flex: 1; }
    .screen.active { display: flex; }

    .brand { display: flex; align-items: center; gap: 12px; }
    .orb {
      width: 44px; height: 44px; border-radius: 999px;
      background: linear-gradient(135deg, var(--accent), var(--accent-2));
      box-shadow: 0 0 24px rgba(59,130,246,.45);
    }
    h1 { margin: 0; font-size: 1.45rem; }
    .sub { margin: 2px 0 0; color: var(--muted); font-size: .92rem; }
    .label { font-size: .78rem; letter-spacing: .08em; color: var(--muted); text-transform: uppercase; margin-bottom: 8px; }

    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }

    .card, .pill {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 13px;
      color: var(--text);
      text-align: left;
      cursor: pointer;
      transition: .15s ease;
    }
    .card.selected, .pill.selected {
      border-color: var(--accent);
      background: var(--surface-2);
      box-shadow: 0 0 0 1px rgba(59,130,246,.5);
    }
    .card-title { font-weight: 600; font-size: .98rem; margin-top: 6px; }
    .card-desc { color: var(--muted); font-size: .82rem; margin-top: 3px; line-height: 1.3; }
    .card.full { grid-column: 1 / -1; }

    .pill { text-align: center; padding: 11px 8px; }
    .pill strong { display: block; font-size: .92rem; }
    .pill span { color: var(--muted); font-size: .76rem; }

    input, textarea {
      width: 100%;
      background: var(--surface);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 12px;
      font-family: inherit;
      font-size: .95rem;
    }
    #customBox { display: none; margin-top: 8px; }
    #customBox.open { display: block; }

    .cta {
      margin-top: auto;
      width: 100%;
      border: 0;
      border-radius: 16px;
      padding: 15px;
      font-size: 1rem;
      font-weight: 700;
      color: #fff;
      background: linear-gradient(90deg, var(--accent), var(--accent-2));
      cursor: pointer;
    }

    /* Sala de conversación */
    .session-top {
      display: flex; justify-content: space-between; align-items: center; gap: 8px;
    }
    .session-meta { font-size: .82rem; color: var(--muted); }
    .timer {
      background: var(--surface); border: 1px solid var(--border);
      border-radius: 999px; padding: 6px 12px; font-variant-numeric: tabular-nums; font-size: .9rem;
    }
    .stage {
      flex: 1;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 16px; text-align: center; padding: 8px 0;
    }
    .avatar-ring {
      width: 184px; height: 184px; border-radius: 999px;
      padding: 6px;
      background: radial-gradient(circle, rgba(59,130,246,.35), rgba(139,92,246,.15));
      border: 2px solid rgba(96,165,250,.5);
      display: flex; align-items: center; justify-content: center;
      transition: transform .2s ease, box-shadow .2s ease;
    }
    .avatar-ring.speaking { transform: scale(1.05); box-shadow: 0 0 36px rgba(59,130,246,.65); }
    .avatar-ring.listening { border-color: var(--ok); box-shadow: 0 0 36px rgba(34,197,94,.5); }
    .avatar-face {
      width: 100%; height: 100%; border-radius: 999px;
      background: #1b2840;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
      position: relative;
    }
    .eyes { display: flex; gap: 28px; }
    .eye { width: 14px; height: 14px; border-radius: 999px; background: #f8fafc; }
    .mouth {
      width: 34px; height: 8px; border-radius: 999px; background: #fca5a5;
      transition: height .12s ease, width .12s ease;
    }
    .avatar-ring.speaking .mouth { height: 22px; width: 28px; }
    .badge { font-size: .82rem; color: #93c5fd; font-weight: 600; }
    .prompt-text { font-size: 1.32rem; line-height: 1.35; font-weight: 600; max-width: 96%; }
    .hint { font-size: .84rem; color: var(--muted); min-height: 20px; }

    .composer { display: none; gap: 8px; width: 100%; }
    .composer.open { display: flex; }

    .controls-row {
      display: flex; align-items: center; justify-content: center; gap: 16px;
    }
    .icon-btn {
      width: 52px; height: 52px; border-radius: 16px;
      background: var(--surface); border: 1px solid var(--border); color: var(--text);
      font-size: 1.2rem; cursor: pointer;
    }
    .mic-btn {
      width
