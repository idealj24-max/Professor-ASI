const MODELS = ["gemini-3.6-flash", "gemini-3.8-flash"];
const STORAGE_KEY = "professor_asi_capsules";
const API_STORAGE_KEY = "professor_asi_key";

// Éléments DOM
const apiModal = document.getElementById("api-modal");
const apiKeyInput = document.getElementById("api-key-input");
const topicInput = document.getElementById("topic-input");
const generateBtn = document.getElementById("generate-btn");
const loader = document.getElementById("loader");
const capsuleView = document.getElementById("capsule-view");
const imageFileInput = document.getElementById("image-file-input");
const imagePreviewContainer = document.getElementById("image-preview-container");
const imagePreview = document.getElementById("image-preview");
const removeImageBtn = document.getElementById("remove-image-btn");
const micBtn = document.getElementById("mic-btn");
const speakCapsuleBtn = document.getElementById("speak-capsule-btn");
const exportTxtBtn = document.getElementById("export-txt-btn");
const exportHtmlBtn = document.getElementById("export-html-btn");

let currentImageData = null;
let activeCapsule = null;

// Initialisation
document.addEventListener("DOMContentLoaded", () => {
  const savedKey = localStorage.getItem(API_STORAGE_KEY);
  if (savedKey) apiKeyInput.value = savedKey;
  renderSavedCapsules();
  registerSW();
});

// Gestion Modale API
document.getElementById("btn-settings").onclick = () => apiModal.classList.remove("hidden");
document.getElementById("close-api-btn").onclick = () => apiModal.classList.add("hidden");
document.getElementById("save-api-btn").onclick = () => {
  localStorage.setItem(API_STORAGE_KEY, apiKeyInput.value.trim());
  apiModal.classList.add("hidden");
};

// Gestion des Onglets
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach(c => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  };
});

// Gestion de l'Image (Vision)
imageFileInput.onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (uploadEvent) => {
    const base64String = uploadEvent.target.result.split(",")[1];
    const mimeType = file.type;
    currentImageData = { mimeType, data: base64String };
    
    imagePreview.src = uploadEvent.target.result;
    imagePreviewContainer.classList.remove("hidden");
    document.getElementById("file-label-text").textContent = "Photo ajoutée";
  };
  reader.readAsDataURL(file);
};

removeImageBtn.onclick = () => {
  currentImageData = null;
  imageFileInput.value = "";
  imagePreview.src = "";
  imagePreviewContainer.classList.add("hidden");
  document.getElementById("file-label-text").textContent = "Ajouter une photo";
};

// Reconnaissance Vocale (Dictée)
let recognition = null;
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SpeechRecognition();
  recognition.lang = 'fr-FR';
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => micBtn.classList.add("listening");
  recognition.onend = () => micBtn.classList.remove("listening");
  recognition.onresult = (e) => {
    const transcript = e.results[0][0].transcript;
    topicInput.value = topicInput.value ? topicInput.value + " " + transcript : transcript;
  };
}

micBtn.onclick = () => {
  if (!recognition) {
    alert("La dictée vocale n'est pas supportée par ton navigateur mobile.");
    return;
  }
  try {
    recognition.start();
  } catch (err) {
    recognition.stop();
  }
};

// Synthèse Vocale (Audio Lecture)
speakCapsuleBtn.onclick = () => {
  if (!activeCapsule) return;
  if (!('speechSynthesis' in window)) {
    alert("Synthèse vocale non supportée.");
    return;
  }
  window.speechSynthesis.cancel();
  const textToSpeak = `Sujet : ${activeCapsule.title}. Diagnostic : ${activeCapsule.goldenRule}. Analogie : ${activeCapsule.analogy}`;
  const utterance = new SpeechSynthesisUtterance(textToSpeak);
  utterance.lang = 'fr-FR';
  window.speechSynthesis.speak(utterance);
};

// --- EXPORTATIONS ---
exportTxtBtn.onclick = () => {
  if (!activeCapsule) return;
  const content = `==========================
CAPSULE PROFESSOR-ASI : ${activeCapsule.title}
==========================

[ DIAGNOSTIC / RÈGLE D'OR ]
${activeCapsule.goldenRule}

[ ANALOGIE INSTANTANÉE ]
${activeCapsule.analogy}

[ ÉTAPES CLÉS ]
${activeCapsule.keyPoints.map(p => `- ${p}`).join("\n")}

[ DÉFI TERRAIN & SÉCURITÉ ]
${activeCapsule.challengeQuestion}

[ PROCÉDURE DE RÉPARATION D'EXPERT ]
${activeCapsule.challengeSolution}

Généré par Professor-ASI (Superintelligence).
`;

  downloadFile(content, `${activeCapsule.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_diagnostic.txt`, "text/plain");
};

exportHtmlBtn.onclick = () => {
  if (!activeCapsule) return;
  const htmlContent = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${activeCapsule.title} - Professor-ASI</title>
  <style>
    body { background: #090d16; color: #f3f4f6; font-family: sans-serif; padding: 20px; max-width: 700px; margin: 0 auto; }
    h1 { color: #00f0ff; font-size: 1.4rem; }
    .card { background: #111827; padding: 16px; border-radius: 10px; margin-bottom: 14px; border: 1px solid #374151; border-left: 4px solid #00f0ff; }
    h3 { color: #00f0ff; margin-top: 0; font-size: 1rem; }
    p, li { line-height: 1.5; font-size: 0.95rem; }
    iframe { width: 100%; height: 320px; border: none; border-radius: 8px; background: #000; }
  </style>
</head>
<body>
  <h1>⚡ ${activeCapsule.title}</h1>
  <div class="card">
    <h3>🎯 Diagnostic & Règle d'Or</h3>
    <p>${activeCapsule.goldenRule}</p>
  </div>
  <div class="card">
    <h3>💡 Analogie Instantanée</h3>
    <p>${activeCapsule.analogy}</p>
  </div>
  <div class="card">
    <h3>⚙️ Étapes Clés</h3>
    <ul>${activeCapsule.keyPoints.map(p => `<li>${p}</li>`).join("")}</ul>
  </div>
  <div class="card">
    <h3>🛠️ Simulateur 3D (Défaut ➔ Solution)</h3>
    <iframe sandbox="allow-scripts" srcdoc="${escapeHtml(activeCapsule.simulatorHtml)}"></iframe>
  </div>
  <div class="card">
    <h3>🛠️ Défi Terrain & Solution d'Expert</h3>
    <p><strong>Vérification :</strong> ${activeCapsule.challengeQuestion}</p>
    <p><strong>Procédure :</strong> ${activeCapsule.challengeSolution}</p>
  </div>
</body>
</html>`;

  downloadFile(htmlContent, `${activeCapsule.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_diagnostic.html`, "text/html");
};

function downloadFile(content, filename, contentType) {
  const blob = new Blob([content], { type: contentType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}

function escapeHtml(str) {
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// Appel API avec le System Prompt orienté Diagnostic Industriel & 3D Défaut/Solution
async function callGeminiWithVision(prompt, imageData, apiKey) {
  const systemPrompt = `Tu es Professor-ASI, un moteur de compression cognitive, de diagnostic industriel et de simulation 3D interactive.
Ta mission : analyser n'importe quel sujet complexe, machine ou photo de panne, identifier la cause et permettre de la maîtriser ou la réparer en 3 minutes grâce à une capsule et un simulateur 3D Three.js.
Réponds UNIQUEMENT en JSON valide (sans balises markdown \`\`\`json) avec cette structure exacte :
{
  "title": "Titre court et percutant (ex: Diagnostic & Réparation...)",
  "goldenRule": "Le diagnostic précis ou l'essence fondamentale du concept en 2 ou 3 phrases ultra-claires.",
  "analogy": "Une analogie concrète du quotidien pour comprendre immédiatement le mécanisme ou la panne.",
  "keyPoints": ["Étape/Point technique 1", "Étape/Point technique 2", "Étape/Point technique 3"],
  "simDescription": "Glisse ton doigt pour pivoter en 3D et utilise le curseur pour passer de l'état défectueux à la solution.",
  "simulatorHtml": "Code HTML complet autonome intégrant Three.js (via CDN: https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js), fond sombre #090d16, lumières dynamiques, modèle 3D animé de la pièce ou du système (rotation tactile au doigt) avec un curseur HTML permettant de basculer visuellement entre l'état 'DÉFAUT' (pièce en rouge, bloquée ou décalée) et l'état 'SOLUTION' (pièce réparée, alignée, en cyan/vert).",
  "challengeQuestion": "Un test de vérification sécurité ou diagnostic complémentaire sur le terrain.",
  "challengeSolution": "La procédure d'expert détaillée et directement applicable."
}`;

  const parts = [{ text: `${systemPrompt}\n\nSujet ou requête de diagnostic : ${prompt || "Analyse ce document ou cette photo de machine/panne et crée une capsule de diagnostic 3D."}` }];
  
  if (imageData) {
    parts.push({
      inline_data: {
        mime_type: imageData.mimeType,
        data: imageData.data
      }
    });
  }

  for (const model of MODELS) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: parts }],
          generationConfig: { temperature: 0.4 }
        })
      });

      if (!response.ok) continue;
      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const cleanJson = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
      return JSON.parse(cleanJson);
    } catch (err) {
      console.warn(`Échec avec ${model}, tentative suivante...`, err);
    }
  }
  throw new Error("Impossible de générer le diagnostic. Vérifie ta clé API ou ta connexion.");
}

// Génération de Capsule
generateBtn.onclick = async () => {
  const topic = topicInput.value.trim();
  const apiKey = localStorage.getItem(API_STORAGE_KEY);

  if (!apiKey) {
    apiModal.classList.remove("hidden");
    return;
  }
  if (!topic && !currentImageData) {
    alert("Entre un sujet ou importe une photo de panne.");
    return;
  }

  generateBtn.disabled = true;
  loader.classList.remove("hidden");

  try {
    const capsule = await callGeminiWithVision(topic, currentImageData, apiKey);
    capsule.id = Date.now();
    saveCapsule(capsule);
    displayCapsule(capsule);
    renderSavedCapsules();
  } catch (error) {
    alert(error.message);
  } finally {
    generateBtn.disabled = false;
    loader.classList.add("hidden");
  }
};

// Affichage d'une Capsule
function displayCapsule(capsule) {
  activeCapsule = capsule;
  capsuleView.classList.remove("hidden");
  document.getElementById("capsule-title").textContent = capsule.title;
  document.getElementById("golden-rule").textContent = capsule.goldenRule;
  document.getElementById("analogy-text").textContent = capsule.analogy;

  const ul = document.getElementById("key-points");
  ul.innerHTML = "";
  capsule.keyPoints.forEach(pt => {
    const li = document.createElement("li");
    li.textContent = pt;
    ul.appendChild(li);
  });

  document.getElementById("sim-desc").textContent = capsule.simDescription;
  const simFrame = document.getElementById("sim-frame");
  simFrame.srcdoc = capsule.simulatorHtml;

  document.getElementById("challenge-question").textContent = capsule.challengeQuestion;
  const solBox = document.getElementById("challenge-solution");
  solBox.textContent = capsule.challengeSolution;
  solBox.classList.add("hidden");

  document.getElementById("reveal-solution-btn").onclick = () => {
    solBox.classList.remove("hidden");
  };

  capsuleView.scrollIntoView({ behavior: "smooth" });
}

// Sauvegarde Locale
function saveCapsule(capsule) {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  list.unshift(capsule);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function renderSavedCapsules() {
  const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  const container = document.getElementById("saved-list");
  container.innerHTML = "";

  if (list.length === 0) {
    container.innerHTML = `<p style="color:#6b7280; font-size:0.9rem;">Aucune capsule enregistrée pour le moment.</p>`;
    return;
  }

  list.forEach(item => {
    const div = document.createElement("div");
    div.className = "saved-item";
    div.innerHTML = `<span><strong>${item.title}</strong></span>`;
    div.onclick = () => displayCapsule(item);

    const delBtn = document.createElement("button");
    delBtn.className = "delete-btn";
    delBtn.textContent = "✕";
    delBtn.onclick = (e) => {
      e.stopPropagation();
      const updated = list.filter(c => c.id !== item.id);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      renderSavedCapsules();
    };

    div.appendChild(delBtn);
    container.appendChild(div);
  });
}

// Enregistrement Service Worker
function registerSW() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}
