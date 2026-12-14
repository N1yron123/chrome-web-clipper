export const DEFAULT_SETTINGS = { badgeColor: "#1f1f1f", maxItems: 50, autoMarkRead: true };
export async function getClips() {
  const { clips = [] } = await chrome.storage.local.get({ clips: [] });
  return Array.isArray(clips) ? clips : [];
}
export async function addClip(data) {
  const clips = await getClips();
  const url = String(data.url || ""), text = String(data.text || "");
  if (clips.some(c => c.url === url && c.text === text)) return { added: false, reason: "duplicate" };
  const settings = await getSettings();
  const clip = { id: crypto.randomUUID(), type: data.type === "quote" ? "quote" : "page", text,
    title: String(data.title || "Без названия"), url, createdAt: new Date().toISOString(), read: Boolean(data.read ?? false) };
  await chrome.storage.local.set({ clips: [clip, ...clips].slice(0, settings.maxItems) });
  return { added: true, clip };
}
export async function removeClip(id) {
  const clips = await getClips(); await chrome.storage.local.set({ clips: clips.filter(c => c.id !== id) });
}
export async function toggleClipRead(id) {
  const clips = await getClips(); await chrome.storage.local.set({ clips: clips.map(c => c.id === id ? {...c, read: !c.read} : c) });
}
export async function clearReadClips() {
  const clips = await getClips(); await chrome.storage.local.set({ clips: clips.filter(c => !c.read) });
}
export async function getSettings() {
  const { settings = {} } = await chrome.storage.sync.get({ settings: {} }); return { ...DEFAULT_SETTINGS, ...settings };
}
export async function saveSettings(settings) {
  const current = await getSettings();
  const next = { ...current, ...settings, maxItems: Math.min(200, Math.max(10, Number(settings.maxItems ?? current.maxItems))) };
  await chrome.storage.sync.set({ settings: next });
  const clips = await getClips(); if (clips.length > next.maxItems) await chrome.storage.local.set({ clips: clips.slice(0, next.maxItems) });
  return next;
}