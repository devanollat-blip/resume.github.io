const bindings = Array.from(document.querySelectorAll("[data-bind]"));
const fields = Array.from(document.querySelectorAll("[data-field]"));
const settingsPanel = document.getElementById("resumeSettings");
const settingsToggle = document.querySelector(".settings-toggle");
const closeButtons = Array.from(document.querySelectorAll("[data-close-settings]"));
const backdrop = document.querySelector(".settings-backdrop");
const saveButton = document.getElementById("saveDetails");
const resetButton = document.getElementById("resetDetails");
const saveStatus = document.getElementById("saveStatus");
const downloadPdfButton = document.getElementById("downloadPdfBtn");
const copyContactButton = document.getElementById("copyContactBtn");
const shareResumeButton = document.getElementById("shareResumeBtn");
const heroStatus = document.getElementById("heroStatus");
const profileImageFileInput = document.getElementById("profileImageFile");
const photoAddButton = document.getElementById("photoAddBtn");
const storageKey = "resume_details_v1";

const fieldMap = fields.reduce((acc, el) => {
  acc[el.dataset.field] = el;
  return acc;
}, {});
const bindKeys = Array.from(new Set(bindings.map((input) => input.dataset.bind).filter(Boolean)));
const defaultData = collectDataFromResume();

function normalizeLink(value) {
  if (!value) return "#";
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value}`;
}

function getInputElementsByKey(key) {
  return bindings.filter((input) => input.dataset.bind === key);
}

function getInputValue(key) {
  const input = getInputElementsByKey(key)[0];
  return input ? input.value.trim() : "";
}

function getResumeValue(key) {
  const target = fieldMap[key];
  if (!target) return "";
  if (target.tagName.toLowerCase() === "img") {
    return target.getAttribute("src") || "";
  }
  if (key === "skills") {
    return Array.from(target.querySelectorAll("li"))
      .map((item) => item.textContent.trim())
      .filter(Boolean)
      .join(", ");
  }
  return target.textContent.trim();
}

function collectDataFromResume() {
  return bindKeys.reduce((acc, key) => {
    acc[key] = getResumeValue(key);
    return acc;
  }, {});
}

function collectDataFromForm() {
  return bindKeys.reduce((acc, key) => {
    acc[key] = getInputValue(key);
    return acc;
  }, {});
}

function setInputValue(key, value) {
  getInputElementsByKey(key).forEach((input) => {
    input.value = value || "";
  });
}

function setStatus(message) {
  if (!saveStatus) return;
  saveStatus.textContent = message;
}

function setHeroStatus(message) {
  if (!heroStatus) return;
  heroStatus.textContent = message;
}

function syncField(key, value) {
  const target = fieldMap[key];
  if (!target) return;
  const nextValue = value || defaultData[key] || "";

  if (target.tagName.toLowerCase() === "img") {
    target.setAttribute("src", nextValue);
    return;
  }

  if (key === "skills") {
    const skillItems = nextValue
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);
    target.innerHTML = skillItems.map((skill) => `<li>${skill}</li>`).join("");
    return;
  }

  if (target.tagName.toLowerCase() === "a") {
    if (key === "email") {
      target.href = nextValue ? `mailto:${nextValue}` : "#";
      target.textContent = nextValue || "youremail@example.com";
      return;
    }

    if (key === "phone") {
      const cleaned = nextValue.replace(/\s+/g, "");
      target.href = cleaned ? `tel:${cleaned}` : "#";
      target.textContent = nextValue || "+1 (000) 000-0000";
      return;
    }

    if (key === "linkedin" || key === "github") {
      target.href = normalizeLink(nextValue);
      target.textContent = nextValue || (key === "linkedin" ? "linkedin.com/in/yourname" : "github.com/yourname");
      return;
    }
  }

  target.textContent = nextValue;
}

bindings.forEach((input) => {
  const key = input.dataset.bind;
  const target = fieldMap[key];
  if (!target) return;

  if (key === "skills") {
    const skills = Array.from(target.querySelectorAll("li"))
      .map((item) => item.textContent.trim())
      .filter(Boolean)
      .join(", ");
    input.value = skills;
  } else if (target.tagName.toLowerCase() === "img") {
    input.value = target.getAttribute("src") || "";
  } else {
    input.value = target.textContent.trim();
  }

  input.addEventListener("input", (event) => {
    syncField(key, event.target.value.trim());
    setStatus("");
  });
});

function applyDataToResume(data) {
  bindKeys.forEach((key) => {
    syncField(key, data[key] || "");
    setInputValue(key, data[key] || "");
  });
}

function loadSavedData() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;
    applyDataToResume(parsed);
    setStatus("Loaded saved details.");
  } catch (_error) {
    setStatus("Could not load saved details.");
  }
}

function setSettingsOpen(isOpen) {
  if (!settingsPanel || !settingsToggle) return;
  settingsPanel.classList.toggle("open", isOpen);
  settingsPanel.setAttribute("aria-hidden", String(!isOpen));
  settingsToggle.setAttribute("aria-expanded", String(isOpen));
  if (backdrop) {
    backdrop.hidden = !isOpen;
  }
}

if (settingsToggle) {
  settingsToggle.addEventListener("click", () => {
    const isOpen = settingsPanel ? !settingsPanel.classList.contains("open") : false;
    setSettingsOpen(isOpen);
  });
}

closeButtons.forEach((btn) => {
  btn.addEventListener("click", () => setSettingsOpen(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setSettingsOpen(false);
  }
});

if (saveButton) {
  saveButton.addEventListener("click", () => {
    try {
      const data = collectDataFromForm();
      localStorage.setItem(storageKey, JSON.stringify(data));
      applyDataToResume(data);
      setStatus("Saved. Your details will stay after refresh.");
    } catch (_error) {
      setStatus("Save failed. Please try again.");
    }
  });
}

if (resetButton) {
  resetButton.addEventListener("click", () => {
    localStorage.removeItem(storageKey);
    applyDataToResume(defaultData);
    if (profileImageFileInput) {
      profileImageFileInput.value = "";
    }
    setStatus("Reset to default resume details.");
  });
}

if (profileImageFileInput) {
  profileImageFileInput.addEventListener("change", (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus("Please select an image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const imageDataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!imageDataUrl) {
        setStatus("Could not load selected image.");
        return;
      }
      setInputValue("profileImage", imageDataUrl);
      syncField("profileImage", imageDataUrl);
      setStatus("Photo added. Click Save to keep it after refresh.");
    };
    reader.onerror = () => setStatus("Could not read selected image.");
    reader.readAsDataURL(file);
  });
}

if (photoAddButton && profileImageFileInput) {
  photoAddButton.addEventListener("click", () => {
    profileImageFileInput.click();
  });
}

if (downloadPdfButton) {
  downloadPdfButton.addEventListener("click", () => {
    setHeroStatus("Opening print dialog...");
    window.print();
  });
}

if (copyContactButton) {
  copyContactButton.addEventListener("click", async () => {
    const email = (fieldMap.email && fieldMap.email.textContent.trim()) || "";
    const phone = (fieldMap.phone && fieldMap.phone.textContent.trim()) || "";
    const linkedin = (fieldMap.linkedin && fieldMap.linkedin.textContent.trim()) || "";
    const github = (fieldMap.github && fieldMap.github.textContent.trim()) || "";
    const location = (fieldMap.location && fieldMap.location.textContent.trim()) || "";
    const text = [
      `Email: ${email}`,
      `Phone: ${phone}`,
      `LinkedIn: ${linkedin}`,
      `GitHub: ${github}`,
      `Location: ${location}`
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setHeroStatus("Contact details copied.");
    } catch (_error) {
      setHeroStatus("Copy failed. Please copy manually.");
    }
  });
}

if (shareResumeButton) {
  shareResumeButton.addEventListener("click", async () => {
    const resumeUrl = window.location.href;
    const shareData = {
      title: document.title || "My Resume",
      text: "Check out my resume",
      url: resumeUrl
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        setHeroStatus("Share sheet opened.");
        return;
      } catch (_error) {
        if (_error && _error.name === "AbortError") {
          setHeroStatus("Share canceled.");
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(resumeUrl);
      setHeroStatus("Sharing not supported here. Link copied instead.");
    } catch (_error) {
      setHeroStatus("Could not share or copy link.");
    }
  });
}

loadSavedData();
