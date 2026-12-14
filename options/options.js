import {getSettings,saveSettings} from "../utils/storage.js";
const form=document.querySelector("#settings-form"),status=document.querySelector("#status");
async function load(){const s=await getSettings();form.elements.badgeColor.value=s.badgeColor;form.elements.maxItems.value=s.maxItems;form.elements.autoMarkRead.checked=s.autoMarkRead}
form.addEventListener("submit",async e=>{e.preventDefault();const n=Number(form.elements.maxItems.value);if(!Number.isInteger(n)||n<10||n>200){status.textContent="Введите целое число от 10 до 200.";return}
await saveSettings({badgeColor:form.elements.badgeColor.value,maxItems:n,autoMarkRead:form.elements.autoMarkRead.checked});status.textContent="Настройки сохранены."});load();