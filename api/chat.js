<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Mi App Voz</title>
  <style>
    :root {
      --bg: #0f1115;
      --panel: #171a21;
      --user: #2563eb;
      --bot: #222631;
      --text: #f3f4f6;
      --muted: #9ca3af;
      --border: #2d3342;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      display: flex;
      flex-direction: column;
      height: 100dvh;
    }
    header {
      padding: 12px 16px;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
    }
    header h1 { font-size: 1rem; margin: 0; }
    .controls { display: flex; gap: 8px; }
    button {
      background: var(--bot);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 8px 12px;
      font-size: 0.9rem;
      cursor: pointer;
    }
    button.primary { background: var(--user); border-color: var(--user); }
    button.active { outline: 2px solid #60a5fa; }
    #personaBox {
      display: none;
      padding: 10px 16px;
      background: var(--panel);
      border-bottom: 1px solid var(--border);
    }
    #personaBox.open { display: block; }
    #personaInput {
      width: 100%;
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px;
      font-family: inherit;
    }
    #chat {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .msg {
      max-width: 85%;
      padding: 10px 14px;
      border-radius: 14px;
      line-height: 1.4;
      white-space: pre-wrap;
    }
    .user { align-self: flex-end; background: var(--user); }
    .bot { align-self: flex-start; background: var(--bot); border: 1px solid var(--border); }
    .status { font-size: 0.85rem; color: var(--muted); padding: 0 16px 6px; min-height: 20px; }
    footer {
      padding: 10px 12px;
      background: var(--panel);
      border-top: 1px solid var(--border);
      display: flex;
      gap: 8px;
      align-items: flex-end;
    }
    textarea {
      flex: 1;
      resize: none;
      background: var(--bg);
      color: var(--text);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px;
      font-family: inherit;
      font-size: 1rem;
      max-height: 120px;
    }
  </style>
</head>
<body>
  <header>
    <h1>Mi App Voz</h1>
    <div class="controls">
      <button id="voiceOutBtn" class="active" title="Leer respuestas">🔊 Voz</button>
      <button id="personaBtn">🎭 Rol</button>
      <button id="clearBtn">🧹</button>
    </div>
  </header>

  <div id="personaBox">
    <textarea id="personaInput" rows="2" placeholder="Define la personalidad de la IA..."></textarea>
  </div>

  <main id="chat"></main>
  <div id="status" class="status"></div>

  <footer>
    <button id="micBtn" title="Hablar">🎙️</button>
    <textarea id="msg" rows="1" placeholder="Escribe o habla..."></textarea>
    <button id="send" class="primary">Enviar</button>
  </footer>

  <script>
    const API_URL = "https://mi-app-voz.vercel.app/api/chat";
    const DEFAULT_PERSONA = "Eres un asistente conversacional cercano, directo, con chispa y respuestas breves pensadas para escucharse en voz alta.";

    const chatEl = document.getElementById("chat");
    const statusEl = document.getElementById("status");
    const msgEl = document.getElementById("msg");
    const personaBox = document.getElementById("personaBox");
    const personaInput = document.getElementById("personaInput");
    const voiceOutBtn = document.getElementById("voiceOutBtn");
    const micBtn = document.getElementById("micBtn");

    let voiceOut = true;
    let history = [];

    personaInput.value = localStorage.getItem("persona") || DEFAULT_PERSONA;
    personaInput.addEventListener("input", () => {
      localStorage.setItem("persona", personaInput.value);
    });

    document.getElementById("personaBtn").onclick = () => {
      personaBox.classList.toggle("open");
    };

    voiceOutBtn.onclick = () => {
      voiceOut = !voiceOut;
      voiceOutBtn.classList.toggle("active", voiceOut);
      if (!voiceOut && "speechSynthesis" in window) speechSynthesis.cancel();
    };

    document.getElementById("clearBtn").onclick = () => {
      history = [];
      chatEl.innerHTML = "";
      statusEl.textContent = "Conversación limpiada.";
    };

    function addBubble(text, who) {
      const div = document.createElement("div");
      div.className = `msg ${who}`;
      div.textContent = text;
      chatEl.appendChild(div);
      chatEl.scrollTop = chatEl.scrollHeight;
      return div;
    }

    function speak(text) {
      if (!voiceOut || !("speechSynthesis" in window) || !text) return;
      speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "es-ES";
      speechSynthesis.speak(utter);
    }

    async function sendMessage() {
      const message = msgEl.value.trim();
      if (!message) return;

      msgEl.value = "";
      addBubble(message, "user");
      const botBubble = addBubble("Pensando...", "bot");
      statusEl.textContent = "Consultando a Gemini...";

      try {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message,
            history,
            systemPrompt: personaInput.value.trim() || DEFAULT_PERSONA
          })
        });
        const data = await res.json();
        const reply = data.reply || data.error || "Sin respuesta";
        botBubble.textContent = reply;
        statusEl.textContent = "";

        if (data.reply) {
          history.push({ role: "user", content: message }, { role: "assistant", content: reply });
          speak(reply);
        }
      } catch (e) {
        botBubble.textContent = "Error de conexión.";
        statusEl.textContent = e.message;
      }
    }

    document.getElementById("send").onclick = sendMessage;
    msgEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.lang = "es-ES";
      rec.interimResults = false;

      micBtn.onclick = () => {
        statusEl.textContent = "Escuchando...";
        micBtn.classList.add("active");
        rec.start();
      };
      rec.onresult = (event) => {
        msgEl.value = event.results[0][0].transcript;
        sendMessage();
      };
      rec.onerror = () => {
        statusEl.textContent = "No pude escuchar bien (revisa permisos del micrófono).";
      };
      rec.onend = () => {
        micBtn.classList.remove("active");
      };
    } else {
      micBtn.style.display = "none";
    }
  </script>
</body>
</html>
