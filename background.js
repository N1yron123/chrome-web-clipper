import { addClip, getClips, getSettings } from "./utils/storage.js";
async function updateBadge() {
  const [clips, settings] = await Promise.all([getClips(), getSettings()]);
  const n = clips.filter(c => !c.read).length;
  await chrome.action.setBadgeText({ text: n === 0 ? "" : n > 99 ? "99+" : String(n) });
  await chrome.action.setBadgeBackgroundColor({ color: settings.badgeColor });
}
async function flashBadge(text, color = "#16a34a") {
  await chrome.action.setBadgeBackgroundColor({ color }); await chrome.action.setBadgeText({ text });
  setTimeout(() => updateBadge().catch(console.error), 800);
}
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id:"save-selection", title:"Сохранить цитату в Web Clipper", contexts:["selection"] });
    chrome.contextMenus.create({ id:"save-page", title:"Сохранить страницу в Web Clipper", contexts:["page"] });
  });
  updateBadge().catch(console.error);
});
chrome.runtime.onStartup.addListener(() => updateBadge().catch(console.error));
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  try {
    let result;
    if (info.menuItemId === "save-selection" && info.selectionText)
      result = await addClip({ type:"quote", text:info.selectionText, title:tab?.title || "Цитата", url:tab?.url || "" });
    else if (info.menuItemId === "save-page" && tab?.url)
      result = await addClip({ type:"page", text:"", title:tab.title || tab.url, url:tab.url });
    if (result?.added) await flashBadge("OK");
    else if (result?.reason === "duplicate") await flashBadge("DUP", "#d97706");
  } catch (e) { console.error("Не удалось сохранить:", e); }
});
chrome.commands.onCommand.addListener(async command => {
  if (command !== "save-current-tab") return;
  try {
    const [tab] = await chrome.tabs.query({ active:true, currentWindow:true });
    if (!tab?.url || /^(chrome|edge|about):\/\//i.test(tab.url)) return;
    const result = await addClip({ type:"page", text:"", title:tab.title || tab.url, url:tab.url });
    await flashBadge(result.added ? "OK" : "DUP", result.added ? "#16a34a" : "#d97706");
  } catch (e) { console.error("Ошибка горячей клавиши:", e); }
});
chrome.storage.onChanged.addListener((changes, area) => {
  if ((area === "local" && changes.clips) || (area === "sync" && changes.settings)) updateBadge().catch(console.error);
});