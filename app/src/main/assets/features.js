(() => {
const $ = id => document.getElementById(id);
const BTN = 'w-full py-3 rounded-xl bg-slate-800 text-white font-bold text-sm';
const FIELD = 'class="w-full p-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"';
const el = (tag, html, cls) => { const e = document.createElement(tag); e.innerHTML = html || ''; if (cls) e.className = cls; return e; };
const btn = (box, text, fn) => { const b = el('button', '', BTN); b.type = 'button'; b.textContent = text; b.onclick = fn; box.appendChild(b); return b; };

let lastBtn = null;
document.addEventListener('click', e => { lastBtn = e.target.closest('button') || lastBtn; }, true);
window.showError = (where, err, at) => {
    const spot = at || (currentActiveTab === 'tts' ? $('tStat') : currentActiveTab === 'ask' ? $('aAct') : lastBtn && lastBtn.offsetParent ? lastBtn : $('subStatus'));
    spot.after(errBox);
    errBox.textContent = `Error (${where}): ${err && err.message || err}`;
    errBox.scrollIntoView({ block: 'nearest' });
};
const errBox = el('p', '', 'text-red-300 font-bold text-sm p-3'); errBox.id = 'lastError'; errBox.setAttribute('role', 'alert');
document.querySelector('main').appendChild(errBox);
window.addEventListener('unhandledrejection', e => showError('App', e.reason));

function feature(id, label, after, html) {
    const tab = el('button', label, $('tab-pdf').className.replace('tab-active', '')); tab.type = 'button'; tab.id = 'tab-' + id;
    tab.onclick = () => switchTab(id); after.after(tab);
    const sec = el('div', html, 'tab-content hidden space-y-3'); sec.id = 'content-' + id; $('mainMenu').appendChild(sec);
    const c = btn(sec, '✖ Close', () => closeActiveFeature(id)); c.setAttribute('onclick', `closeActiveFeature('${id}')`);
    return sec;
}
$('mainMenu').insertBefore($('tab-saved'), $('tab-pdf').nextSibling);
$('tab-saved').textContent = '📂 View Saved Files';

// OpenRouter switch
const sw = el('label', '<input type="checkbox" id="orText" class="w-6 h-6"> Use OpenRouter for PDF and photo text', 'flex gap-3 items-center p-3 font-bold text-sm text-white');
$('content-more').prepend(sw);
$('orText').checked = localStorage.getItem('orText') === '1';
$('orText').onchange = e => localStorage.setItem('orText', e.target.checked ? '1' : '0');

// ---------- Text to Audio ----------
const opts = a => a.map(x => `<option>${x}</option>`).join('');
const VOICES = ['Kore','Puck','Charon','Zephyr','Fenrir','Leda','Aoede','Orus','Achird','Sulafat'];
const sel = (id, label, list) => `<label class="block text-xs font-bold text-slate-300">${label}<select id="${id}" ${FIELD}>${opts(list)}</select></label>`;
const tts = feature('tts', '🎙️ Text to Audio', $('tab-more'), '<h2 class="text-xl font-black text-blue-400">Text to Audio</h2>' +
    sel('tLang','Language',['Urdu','Hindi','English','Arabic','Punjabi','Pashto','Sindhi','Persian','Bengali','Turkish','Chinese','Japanese','Korean','French','German','Spanish','Russian','Italian','Portuguese','Indonesian']) +
    sel('tModel','Model',[...$('ttsModelSelect').options].map(o => o.value)) +
    '<div id="tUpd"></div>' + sel('tEmo','Emotion',['Natural','Happy','Sad','Excited','Calm','Serious','Storytelling','News reading']) +
    sel('tPause','Pause between paragraphs (seconds)',[0,1,2,3,4,5]) + sel('tCount','Speakers',[1,2]) + sel('tV1','Voice',VOICES) +
    `<div id="tTwo" hidden>${sel('tV2','Second voice',VOICES)}<p class="text-xs text-slate-400">Start each line with Speaker1: or Speaker2:</p></div>` +
    `<textarea id="tText" rows="7" dir="auto" aria-label="Text" placeholder="Write or paste text" ${FIELD}></textarea><p id="tChars" class="text-xs text-slate-300"></p><div id="tGen"></div><p id="tStat" role="status" class="text-sm text-emerald-300"></p><audio id="tPlay" controls class="w-full"></audio><div id="tAct" class="space-y-2"></div><h3 class="font-black text-white">My Audios</h3><div id="myAudios" class="space-y-3"></div>`);
$('tCount').onchange = () => $('tTwo').hidden = $('tCount').value !== '2';
$('tText').oninput = () => { const n = $('tText').value.length; $('tChars').textContent = `${n} characters • ${n} حروف`; };
$('tText').oninput();
btn($('tUpd'), '🔄 Update Models', async () => {
    try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000&key=${encodeURIComponent(getGeminiKeys()[0] || '')}`);
        const d = await r.json(); if (!r.ok) throw new Error(d.error.message);
        const m = d.models.map(x => x.name.replace('models/', '')).filter(x => x.includes('tts'));
        $('tModel').innerHTML = opts(m); notify(m.length + ' audio models found');
    } catch (e) { showError('Models', e); }
});

const DB = () => new Promise((ok, no) => { const r = indexedDB.open('bt_audio', 1); r.onupgradeneeded = () => r.result.createObjectStore('a', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (op, arg) => { const db = await DB(); return new Promise((ok, no) => { const r = db.transaction('a', 'readwrite').objectStore('a')[op](arg); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
const clean = t => t.replace(/https?:\/\/\S+/g, '').replace(/[\p{Extended_Pictographic}*#_|<>^=~`\\]/gu, ' ').replace(/([-._۔!؟?,])\1+/g, '$1').replace(/[ \t]+/g, ' ').trim();
let busy = false, stop = false;

async function make(job, ui = { stat: $('tStat'), player: $('tPlay') }) {
    if (busy) return notify('Audio is already being created.');
    if (!getGeminiKeys().length) return showError('Audio', 'Save a Gemini API key in More.', ui.stat);
    busy = true; stop = false; $('lastError').textContent = '';
    try {
        while (job.done < job.chunks.length && !stop) {
            ui.stat.textContent = `Generating Audio… ${job.done} parts ready, ${job.chunks.length - job.done} remaining`;
            const voice = n => ({ prebuiltVoiceConfig: { voiceName: n } });
            const speechConfig = job.two
                ? { multiSpeakerVoiceConfig: { speakerVoiceConfigs: [{ speaker: 'Speaker1', voiceConfig: voice(job.v1) }, { speaker: 'Speaker2', voiceConfig: voice(job.v2) }] } }
                : { voiceConfig: voice(job.v1) };
            const prompt = `Read the following ${job.lang} text aloud in a ${job.emo} tone. Silently overlook spelling mistakes and do not read these instructions:\n${job.chunks[job.done]}`;
            const r = await fetchAudioChunkBytes(prompt, job.v1, { speechConfig, model: job.model });
            const old = job.done ? new Uint8Array(await job.blob.slice(44).arrayBuffer()) : new Uint8Array(0);
            const gap = job.done ? r.sampleRate * 2 * job.pause : 0;
            const all = new Uint8Array(old.length + gap + r.pcm.length); all.set(old); all.set(r.pcm, old.length + gap);
            job.blob = pcmToWavBlob(all, r.sampleRate); job.done++;
            await store('put', job);
            if (job.fileId) {
                const db = await openSavedDB(), files = () => db.transaction('files', 'readwrite').objectStore('files');
                const rec = await getSavedItemById(job.fileId);
                if (rec) files().put({ ...rec, audioBlob: job.blob, audioChunks: job.chunks, audioDone: job.done });
            }
            ui.player.hidden = false;
            const p = ui.player, at = p.currentTime, playing = !p.paused, ended = p.ended;
            p.src = URL.createObjectURL(job.blob);
            p.onloadedmetadata = () => { p.currentTime = job.done > 1 ? at : 0; if (playing || ended || job.done === 1) p.play().catch(() => {}); p.onloadedmetadata = null; };
        }
        ui.stat.textContent = `${job.done} of ${job.chunks.length} parts saved in My Audios`;
    } catch (e) { showError('Audio', e, ui.stat); ui.stat.textContent = `Paused: ${job.done} of ${job.chunks.length} parts saved. Press Continue in My Audios.`; }
    busy = false; list();
}
btn($('tGen'), '🔊 Generate Audio', () => {
    const text = clean($('tText').value); if (!text) return showError('Audio', 'Please write some text.');
    let who = '';
    const chunks = (+$('tPause').value ? text.split(/\n+/) : [text]).flatMap(p => splitTextIntoAudioParts(p, 1000)).map(c => {
        const head = /^Speaker[12]:/.test(c) ? '' : who; const m = c.match(/Speaker[12]:/g); if (m) who = m.pop() + ' '; return head + c; });
    make({ id: Date.now(), name: text.slice(0, 30), chunks, done: 0, lang: $('tLang').value, emo: $('tEmo').value, model: $('tModel').value, pause: +$('tPause').value, two: $('tCount').value === '2', v1: $('tV1').value, v2: $('tV2').value });
});
btn($('tAct'), '⏹ Stop & Save', () => { stop = true; });

window.stopAudioJob = () => { stop = true; notify('Stops after the current part.'); };
window.savedAudio = async (fileId, stat, player) => {
    let job = (await store('getAll')).find(a => a.fileId === fileId);
    if (!job) {
        const it = await getSavedItemById(fileId);
        const text = clean(Object.values(it.pageTexts || {}).join('\n') || it.textResult || '');
        if (!text) return showError('Audio', 'This file has no saved text.', stat);
        const chunks = it.audioChunks || splitTextIntoAudioParts(text, 1000), done = it.audioBlob ? it.audioDone || 0 : 0;
        job = { id: Date.now(), fileId, name: it.name, chunks, done, blob: done ? it.audioBlob : null, lang: 'original', emo: 'Natural', model: getSelectedTtsModel(), pause: 0, two: false, v1: $('voiceSelect').value };
    }
    await make(job, { stat, player });
};
let tracks = [], cur = 0;
const box = $('myAudios'), now = el('p', '', 'font-bold text-white'), audio = el('audio', '', 'w-full'), bar = el('div', '', 'space-y-2'), items = el('div', '', 'space-y-2');
audio.controls = true; box.append(now, audio, bar, items);
function pick(n, play) {
    if (!tracks.length) return;
    cur = (n + tracks.length) % tracks.length;
    const t = tracks[cur];
    now.textContent = `${cur + 1} of ${tracks.length}: ${t.name}`;
    if (t.blob) { audio.src = URL.createObjectURL(t.blob); if (play) audio.play().catch(() => {}); }
    name.value = t.name;
}
btn(bar, '⏮ Previous', () => pick(cur - 1, true));
btn(bar, '⏪ Rewind 10 seconds', () => { audio.currentTime = Math.max(0, audio.currentTime - 10); });
btn(bar, '⏯ Play / Pause', () => audio.paused ? audio.play() : audio.pause());
btn(bar, '⏩ Forward 10 seconds', () => { audio.currentTime += 10; });
btn(bar, '⏭ Next', () => pick(cur + 1, true));
btn(bar, '💾 Save', () => downloadBlobFile(tracks[cur].blob, `audio_${Date.now()}.wav`));
btn(bar, '📤 Share', () => shareSpecificBlob(tracks[cur].blob, `audio_${Date.now()}.wav`, tracks[cur].name));
const cont = btn(bar, '▶ Continue Generating', () => { const t = tracks[cur]; t.job ? make(t.job) : window.savedAudio(t.file.id, $('tStat'), $('tPlay')); });
const name = el('input', '', 'w-full p-3 rounded-xl bg-slate-950 text-white'); name.setAttribute('aria-label', 'New name'); bar.appendChild(name);
async function putFile(rec) { const db = await openSavedDB(); await new Promise(ok => { const r = db.transaction('files', 'readwrite').objectStore('files').put(rec); r.onsuccess = r.onerror = ok; }); }
btn(bar, '✏ Rename', async () => { const t = tracks[cur]; if (!name.value) return; if (t.job) await store('put', { ...t.job, name: name.value }); else await putFile({ ...t.file, name: name.value }); list(); });
const del = btn(bar, '🗑 Delete', async () => {
    const t = tracks[cur];
    if (del.dataset.sure !== String(cur)) { del.dataset.sure = cur; del.textContent = 'Tap again to delete'; return; }
    delete del.dataset.sure; del.textContent = '🗑 Delete'; audio.pause(); audio.removeAttribute('src');
    const fileId = t.job ? t.job.fileId : t.file.id;
    if (t.job) await store('delete', t.job.id);
    const rec = fileId && await getSavedItemById(fileId);
    if (rec) await putFile({ ...rec, audioBlob: null, audioChunks: null, audioDone: 0 });
    list();
});
async function list() {
    const jobs = (await store('getAll')).reverse(), db = await openSavedDB();
    const files = await new Promise(ok => { const r = db.transaction('files', 'readonly').objectStore('files').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ok([]); });
    tracks = jobs.filter(a => a.blob).map(a => ({ name: a.name, blob: a.blob, job: a, more: a.done < a.chunks.length }))
        .concat(files.filter(f => f.audioBlob && !jobs.some(a => a.fileId === f.id)).map(f => ({ name: f.name, blob: f.audioBlob, file: f, more: f.audioChunks && f.audioDone < f.audioChunks.length })));
    items.innerHTML = ''; audio.hidden = bar.hidden = !tracks.length;
    if (!tracks.length) { now.textContent = 'No audio in My Audios yet.'; return; }
    tracks.forEach((t, n) => btn(items, `🎵 ${t.name}`, () => { pick(n, true); cont.hidden = !t.more; }));
    cur = Math.min(cur, tracks.length - 1); pick(cur); cont.hidden = !tracks[cur].more;
}
$('tab-tts').addEventListener('click', list);
list();

// ---------- AI Assistant ----------
const ask = feature('ask', '🤖 AI Assistant', $('tab-saved'), `<h2 class="text-xl font-black text-blue-400">Blind Tool AI Assistant</h2><div id="aSug" class="space-y-2"></div><div id="aLog" class="space-y-3" aria-live="polite"></div><label class="block text-sm font-bold text-white">Attach files (PDF, photos, video)<input id="aFile" type="file" multiple accept="image/*,video/*,application/pdf" ${FIELD}></label><textarea id="aText" rows="3" dir="auto" aria-label="Your question" placeholder="Ask anything" ${FIELD}></textarea><div id="aAct" class="space-y-2"></div>`);
const history = [];
let rec = null, voiceNote = null, waiting = false;
async function send() {
    const q = $('aText').value.trim(), files = [...$('aFile').files];
    if (waiting || (!q && !files.length && !voiceNote)) return;
    if (files.reduce((n, f) => n + f.size, 0) > 15e6) return showError('Assistant', 'Attachments must be under 15 MB in total.');
    waiting = true; $('lastError').textContent = '';
    const parts = [];
    try {
        for (const f of files) parts.push({ inlineData: { mimeType: f.type, data: (await toBase64(f)).split(',')[1] } });
        if (voiceNote) parts.push(voiceNote);
        parts.push({ text: q || (voiceNote ? 'Answer the question in this recording.' : 'Describe the attached files in full detail.') });
        history.push({ role: 'user', parts });
        notify('Thinking…');
        const data = await callGeminiWithRotation(getSelectedModel(), { contents: history, tools: [{ google_search: {} }],
            systemInstruction: { parts: [{ text: `You are Blind Tool AI Assistant for blind users. Today is ${new Date().toDateString()}. Use Google Search for recent facts. Answer directly and honestly in the user's language. Describe videos scene by scene. Read requested PDF pages fully. If unsure which drama or show it is, say so. No markdown.` }] } });
        const answer = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
        if (!answer) throw new Error('Empty answer from model.');
        history.push({ role: 'model', parts: [{ text: answer }] });
        const card = el('div', '', 'p-3 border border-slate-700 rounded-xl space-y-2');
        const you = el('p', '', 'text-slate-400 text-sm'); you.textContent = 'You: ' + (q || 'Attachment / voice');
        const a = el('div', '', 'whitespace-pre-wrap text-white text-sm'); a.textContent = answer; a.dir = 'auto'; a.tabIndex = 0;
        card.append(you, a);
        btn(card, '📋 Copy', () => navigator.clipboard.writeText(answer).then(() => notify('Copied')).catch(e => showError('Copy', e)));
        btn(card, '📤 Share', () => window.AndroidBridge ? window.AndroidBridge.sharePlainText(answer, 'Blind Tool') : navigator.share({ text: answer }));
        btn(card, '🔊 Generate Audio', () => { $('tText').value = answer; $('tText').oninput(); switchTab('tts'); $('tGen').querySelector('button').click(); });
        $('aLog').appendChild(card); a.focus();
        $('aText').value = ''; $('aFile').value = ''; voiceNote = null;
    } catch (e) { if (history.at(-1)?.role === 'user') history.pop(); showError('Assistant', e); }
    waiting = false;
}
btn($('aAct'), '➤ Send', send);
const mic = btn($('aAct'), '🎤 Record Question', async () => {
    if (rec) return rec.stop();
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), bits = [];
        rec = new MediaRecorder(stream);
        rec.ondataavailable = e => bits.push(e.data);
        rec.onstop = async () => {
            stream.getTracks().forEach(t => t.stop()); const type = rec.mimeType.split(';')[0]; rec = null; mic.textContent = '🎤 Record Question';
            voiceNote = { inlineData: { mimeType: type, data: (await toBase64(new Blob(bits, { type }))).split(',')[1] } }; send();
        };
        rec.start(); mic.textContent = '⏹ Stop and Send';
    } catch (e) { showError('Microphone', e); }
});
['Describe my photo or video in detail', 'Read my PDF from page 1 to 3', 'What is in the news today?'].forEach(s => btn($('aSug'), s, () => { $('aText').value = s; if (/my /.test(s) && !$('aFile').files.length) $('aFile').click(); else send(); }));
})();
