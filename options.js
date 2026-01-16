const elTargetUrl = document.getElementById("targetUrl");
const elTextboxSelector = document.getElementById("textboxSelector");
const elAutoSubmit = document.getElementById("autoSubmit");
const elSubmitSelector = document.getElementById("submitSelector");
const elStatus = document.getElementById("status");

document.getElementById("save").addEventListener("click", async () => {
  const targetUrl = (elTargetUrl.value || "").trim();
  const textboxSelector = (elTextboxSelector.value || "").trim();
  const autoSubmit = !!elAutoSubmit.checked;
  const submitSelector = (elSubmitSelector.value || "").trim();

  await chrome.storage.sync.set({
    targetUrl,
    textboxSelector: textboxSelector || "textarea",
    autoSubmit,
    submitSelector: submitSelector || "button[type='submit']"
  });

  elStatus.textContent = "Saved.";
  setTimeout(() => (elStatus.textContent = ""), 1200);
});

async function restore() {
  const settings = await chrome.storage.sync.get({
    targetUrl: "https://example.com/",
    textboxSelector: "textarea",
    autoSubmit: false,
    submitSelector: "button[type='submit']"
  });

  elTargetUrl.value = settings.targetUrl;
  elTextboxSelector.value = settings.textboxSelector;
  elAutoSubmit.checked = settings.autoSubmit;
  elSubmitSelector.value = settings.submitSelector;
}

restore();
