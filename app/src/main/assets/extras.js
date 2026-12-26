// Pakistani Urdu clean-up before speech: old book spelling -> modern spelling
function urduFix(t) {
    if (!/[\u0600-\u06FF]/.test(t)) return t;
    return t
        .replace(/Marfat\.com|^\s*(Page|صفحہ نمبر)\s*\d+\s*:?\s*$|^\s*[\d۰-۹]{1,4}\s*$/gim, '')
        .replace(/(\s*\.){3,}|(\s*۔){3,}/g, '۔ ')
        .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ه/g, 'ہ')
        .replace(/(^|[^بپتٹثجچدڈرڑکگلمن])ھ/g, '$1ہ')
        .replace(/دھلی/g, 'دہلی').replace(/(^|\s)نھیں/g, '$1نہیں').replace(/(^|\s)رھ/g, '$1رہ')
        .replace(/([^۔؟!:\n])[ \t]*\n(?!\n)/g, '$1 ')
        .replace(/[ \t]{2,}/g, ' ').trim();
}
(() => {
const $ = id => document.getElementById(id);
const BTN = 'w-full py-3 rounded-xl bg-slate-800 text-white font-bold text-sm';
const make = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; e.className = cls || ''; return e; };
const button = (text, fn) => { const b = make('button', text, BTN); b.type = 'button'; b.onclick = fn; return b; };

// Order: introduction, then Text to Audio
$('tab-intro').after($('tab-tts'));
const intro = $('content-intro'), close = intro.querySelector("button[onclick^=\"closeActiveFeature\"]");
const guide = make('div', '', 'space-y-3 text-white text-sm leading-7');
guide.dir = 'rtl';
[['h2', 'بلائنڈ ٹول — Created by Radio Pakistan'],
 ['p', 'نابینا اور کم بینائی والے دوستوں کے لیے پڑھنے اور سننے کا ساتھی۔'],
 ['p', 'ٹیکسٹ ٹو آڈیو: اپنا متن لکھیں، آواز چنیں، میوزک اور ایفیکٹس لگائیں۔'],
 ['p', 'تصویر اور ویڈیو: تفصیلی بیان اور انگریزی کیپشن۔'],
 ['p', 'PDF: صفحات پڑھیں، آڈیو بنائیں، روکیں اور بعد میں جاری رکھیں۔'],
 ['p', 'View Saved Files: محفوظ متن اور آڈیو۔ AI Assistant: فائل لگا کر یا بول کر سوال پوچھیں۔'],
 ['p', 'مشورہ: بڑی PDF کو 10 سے 20 صفحات کے حصوں میں پڑھیں۔ API Key اور OpenRouter کا سوئچ More میں ہے۔']
].forEach(([tag, t]) => guide.appendChild(make(tag, t, tag === 'h2' ? 'text-xl font-black text-blue-400' : '')));
[...intro.children].forEach(c => { if (c !== close) c.remove(); });
intro.prepend(guide);

// English captions for status and story
window.addCaptionButton = (host, getText) => {
    const wrap = make('div', '', 'space-y-2 captionBox');
    const out = make('div', '', 'whitespace-pre-wrap text-white text-sm'); out.dir = 'ltr'; out.tabIndex = 0;
    wrap.appendChild(button('💬 Add WhatsApp Caption', async () => {
        out.textContent = 'Writing captions…';
        try {
            out.textContent = await generateTextWithActiveProvider('Write 8 natural English captions based only on this description: 4 for WhatsApp Status and 4 for a Story. Short, human, with fitting emojis. Number them, no extra text.\n\n' + getText(), [], false);
            out.focus();
            const copy = button('📋 Copy Captions', () => navigator.clipboard.writeText(out.textContent).then(() => notify('Copied')).catch(e => showError('Copy', e, copy)));
            wrap.querySelectorAll('.cp').forEach(x => x.remove()); copy.classList.add('cp'); wrap.appendChild(copy);
        } catch (e) { out.textContent = ''; showError('Caption', e, out); }
    }));
    wrap.appendChild(out); host.appendChild(wrap);
};
const media = runMedia;
runMedia = async (kind, parts) => {
    await media(kind, parts);
    $('resultArea').querySelector('.captionBox')?.remove();
    const text = originalTextResult;
    if (text) addCaptionButton($('resultArea'), () => text);
};
document.head.appendChild(make('style', '#mainMenu .tab-btn{text-align:start;padding:14px 18px;font-size:16px;font-weight:800;background:#1e293b}#mainMenu .tab-btn.tab-active{background:#1d4ed8;color:#fff}#mainMenu .tab-content{padding:14px;border-radius:16px;border:1px solid #334155}'));
})();
