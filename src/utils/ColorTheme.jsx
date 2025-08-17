// src/utils/ColorTheme.jsx

export function lightMode() {
    document.documentElement.style.setProperty("--bg-gradient-from", "#3B82F6"); // blue-500
    document.documentElement.style.setProperty("--bg-gradient-via", "#2563EB"); // blue-600
    document.documentElement.style.setProperty("--bg-gradient-to", "#1E3A8A");  // blue-800
    document.documentElement.style.setProperty("--text-color", "#1F2937");       // gray-800
    document.documentElement.style.setProperty("--card-bg", "#ffffff");          // white
}

export function darkMode() {
    document.documentElement.style.setProperty("--bg-gradient-from", "#0F172A"); // slate-900
    document.documentElement.style.setProperty("--bg-gradient-via", "#1E293B"); // slate-800
    document.documentElement.style.setProperty("--bg-gradient-to", "#334155");  // slate-700
    document.documentElement.style.setProperty("--text-color", "#F1F5F9");      // slate-100
    document.documentElement.style.setProperty("--card-bg", "#1E293B");         // slate-800
}
