const MENU_ID = "paste-selected-text";
const MENU_ICON_PATH = "favicon.svg";
const MENU_PROPS = {
  id: MENU_ID,
  title: "Analysis CV",
  contexts: ["selection"]
};

chrome.runtime.onInstalled.addListener(() => {
  ensureContextMenuWithIcon();
});

chrome.runtime.onStartup.addListener(() => {
  ensureContextMenuWithIcon();
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== MENU_ID) return;

  const selectedText = (info.selectionText || "").trim();
  if (!selectedText) return;

  const settings = await chrome.storage.sync.get({
    targetUrl: "https://example.com/",
    textboxSelector: "textarea",
    autoSubmit: false,
    submitSelector: "button[type='submit']"
  });

  if (!settings.targetUrl || !settings.targetUrl.startsWith("http")) {
    notify("Selected Text Paster: Please set a valid Target URL in the extension Options.");
    return;
  }

  // Open target site
  const tab = await chrome.tabs.create({ url: settings.targetUrl, active: true });

  // Wait for page load
  await waitForTabComplete(tab.id);

  // Inject script into the target tab
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: fillTextboxAndMaybeSubmit,
    args: [selectedText, settings.textboxSelector, settings.autoSubmit, settings.submitSelector]
  });
});

function waitForTabComplete(tabId) {
  return new Promise((resolve) => {
    const listener = (updatedTabId, changeInfo) => {
      if (updatedTabId === tabId && changeInfo.status === "complete") {
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    };
    chrome.tabs.onUpdated.addListener(listener);
  });
}

function notify(message) {
  // Simple fallback notification
  console.warn(message);
}

async function ensureContextMenuWithIcon() {
  await removeExistingMenus();
  tryCreateContextMenuWithIcon();
}

function removeExistingMenus() {
  return new Promise((resolve) => {
    chrome.contextMenus.removeAll(() => resolve());
  });
}

function tryCreateContextMenuWithIcon() {
  const propsWithIcon = {
    ...MENU_PROPS,
    icons: {
      16: MENU_ICON_PATH,
      32: MENU_ICON_PATH
    }
  };

  // Some Chrome builds reject the icons property. Try with the icon first,
  // then fall back to a text-only menu item if it fails.
  try {
    chrome.contextMenus.create(propsWithIcon, () => {
      if (chrome.runtime.lastError) {
        console.warn("Context menu icons not supported, using text-only menu:", chrome.runtime.lastError);
        chrome.contextMenus.create(MENU_PROPS);
      }
    });
  } catch (err) {
    console.warn("Context menu icons not supported, using text-only menu:", err);
    chrome.contextMenus.create(MENU_PROPS);
  }
}

/**
 * Runs inside the target website tab.
 * - selector: CSS selector for the textbox (input/textarea/contenteditable)
 * - autoSubmit: if true, click submitSelector after filling
 */
function fillTextboxAndMaybeSubmit(text, selector, autoSubmit, submitSelector) {
  const MAX_WAIT_MS = 15000;
  const INTERVAL_MS = 200;

  function waitFor(fn) {
    const start = Date.now();
    return new Promise((resolve, reject) => {
      const t = setInterval(() => {
        const val = fn();
        if (val) {
          clearInterval(t);
          resolve(val);
        } else if (Date.now() - start > MAX_WAIT_MS) {
          clearInterval(t);
          reject(new Error("Timed out"));
        }
      }, INTERVAL_MS);
    });
  }

  function setValue(el, value) {
    el.focus();

    const isContentEditable =
      el.isContentEditable || el.getAttribute("contenteditable") === "true";

    if (isContentEditable) {
      el.textContent = value;
      el.dispatchEvent(new InputEvent("input", { bubbles: true }));
      return;
    }

    const proto = Object.getPrototypeOf(el);
    const desc = Object.getOwnPropertyDescriptor(proto, "value");
    if (desc && typeof desc.set === "function") desc.set.call(el, value);
    else el.value = value;

    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function robustClick(btn) {
    btn.scrollIntoView({ block: "center", inline: "center" });

    // Some apps respond better to actual pointer/mouse events
    ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach((type) => {
      btn.dispatchEvent(
        new MouseEvent(type, { bubbles: true, cancelable: true, view: window })
      );
    });

    // Also call native click as a fallback
    btn.click();
  }

  (async () => {
    let textbox;
    try {
      textbox = await waitFor(() => document.querySelector(selector));
    } catch {
      alert(
        `Selected Text Paster: Textbox not found after waiting.\n\nSelector:\n${selector}`
      );
      return;
    }

    setValue(textbox, text);

    if (!autoSubmit) return;

    // Prefer submit button within the same form as the textbox (Streamlit forms)
    const form = textbox.closest("form");

    try {
      const btn = await waitFor(() => {
        const scope = form || document;
        const candidate = scope.querySelector(submitSelector);
        if (!candidate) return null;

        // Ensure it's actually clickable
        const disabled =
          candidate.disabled || candidate.getAttribute("aria-disabled") === "true";
        return disabled ? null : candidate;
      });

      robustClick(btn);
    } catch {
      alert(
        `Selected Text Paster: Submit button not found/clickable after waiting.\n\nSubmit selector:\n${submitSelector}`
      );
    }
  })();
}
