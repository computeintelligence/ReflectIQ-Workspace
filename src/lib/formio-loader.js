const SCRIPT_URL = "https://cdn.form.io/js/formio.full.min.js";
const STYLE_URL = "https://cdn.form.io/js/formio.full.min.css";

let pending = null;

// Form.io is a browser library, so it is fetched the way Form.io documents it —
// its own distribution bundle — instead of being pulled through the app's build.
// The builder and the form itself then run in the page with no server behind
// them: our own database stores the forms and the answers.
export function loadFormio() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Forms run in the browser only."));
  }
  if (window.Formio) return Promise.resolve(window.Formio);
  if (pending) return pending;

  pending = new Promise((resolve, reject) => {
    if (!document.querySelector("link[data-formio-style]")) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = STYLE_URL;
      link.setAttribute("data-formio-style", "true");
      document.head.appendChild(link);
    }

    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (window.Formio) resolve(window.Formio);
      else reject(new Error("The form engine didn't start."));
    };
    script.onerror = () => {
      pending = null;
      reject(new Error("We couldn't load the form engine. Check your connection."));
    };
    document.head.appendChild(script);
  });

  return pending;
}