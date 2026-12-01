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

// Appel API avec bascule automatique de modèle
async function callGeminiWithFallback(prompt, apiKey) {
  const systemPrompt = `Tu es Professor-ASI, un moteur de compression cognitive.
Ta mission : permettre à un humain de maîtriser n'importe quel sujet complexe en 3 minutes grâce à une capsule interactive.
Réponds UNIQUEMENT en JSON valide (sans balises markdown \`\`\`json) avec cette structure exacte :
{
  "title": "Titre court et percutant",
  "goldenRule": "L'essence fondamentale du concept en 2 ou 3 phrases ultra-claires.",
  "analogy": "Une analogie concrète du quotidien pour comprendre immédiatement.",
  "keyPoints": ["Point technique 1", "Point technique 2", "Point technique 3"],
  "simDescription": "Une phrase expliquant comment manipuler le simulateur.",
  "simulatorHtml": "Code HTML complet autonome (avec balises <style> et <script> intégrées, fond sombre #090d16, texte blanc, contrôles tactiles/curseurs interactifs et affichage visuel canvas ou SVG) permettant d'expérimenter concrètement le concept.",
  "challengeQuestion": "Un problème concret ou diagnostic terrain à résoudre.",
  "challengeSolution": "La réponse d'expert détaillée et directement applicable."
}`;

  for (const model of MODELS) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${systemPrompt}\n\nSujet à distiller : ${prompt}` }] }],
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
  throw new Error("Impossible de générer la capsule. Vérifie ta clé API ou ta connexion.");
}

// Génération de Capsule
generateBtn.onclick = async () => {
  const topic = topicInput.value.trim();
  const apiKey = localStorage.getItem(API_STORAGE_KEY);

  if (!apiKey) {
    apiModal.classList.remove("hidden");
    return;
  }
  if (!topic) return;

  generateBtn.disabled = true;
  loader.classList.remove("hidden");

  try {
    const capsule = await callGeminiWithFallback(topic, apiKey);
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
