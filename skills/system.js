// skills/system.js
export default {
  name: "system",
  match: (txt) => {
    if (!txt) return 0;
    // safe actions only: open url, play youtube, show settings, theme change
    if (/^(open|go to|show|set theme|change theme|prefs|preferences|settings)\b/i.test(txt)) return 1;
    return 0;
  },
  run: async (txt) => {
    // open <site> or open youtube or set theme to <name>
    const openMatch = txt.match(/^(?:open|go to|show)\s+(https?:\/\/\S+|[\w.-]+\.\w{2,}|youtube|github|docs)/i);
    if (openMatch) {
      let target = openMatch[1];
      if (!/^https?:\/\//i.test(target)) {
        if (/^youtube$/i.test(target)) target = "https://youtube.com";
        else if (/^github$/i.test(target)) target = "https://github.com";
        else target = "https://" + target;
      }
      return `🔗 Open: ${target}`;
    }

    const themeMatch = txt.match(/(?:set|change)\s+theme\s+to\s+(\w+)/i);
    if (themeMatch) {
      const theme = themeMatch[1];
      return `🎨 Theme changed to "${theme}" (frontend only). Use the UI to persist preferences.`;
    }

    const prefsMatch = txt.match(/\b(settings|preferences|prefs)\b/i);
    if (prefsMatch) {
      return "⚙️ Open settings in the app to update preferences (theme, voice, wake word).";
    }

    return 'System commands: "open youtube", "open https://example.com", "set theme to futuristic-dark".';
  }
};
