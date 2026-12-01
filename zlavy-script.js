javascript:(function () {
    // 1. Odstránenie starého upozornenia, ak už na stránke existuje
    const oldBox = document.getElementById('overovac-zliav-box');
    if (oldBox) oldBox.remove();

    // 2. Získanie označeného textu a vyčistenie pevných medzier (&nbsp;)
    let t = window.getSelection().toString().replace(/\u00A0/g, ' ');

    // 3. Zachytávanie cien (tisícky s medzerami, desatinné čiarky/bodky, € alebo EUR pred aj za číslom)
    let regex = /(?:€|EUR)\s*(\d{1,3}(?:[\s.]\d{3})*(?:[.,]\d+)?|\d+(?:[.,]\d+)?)|(\d{1,3}(?:[\s.]\d{3})*(?:[.,]\d+)?|\d+(?:[.,]\d+)?)\s*(?:€|EUR)/gi;
    let matches = Array.from(t.matchAll(regex));

    if (matches.length < 2) {
        alert("Označte myšou aspoň dve ceny (napr. pôvodnú a zľavnenú).");
        return;
    }

    // 4. Prevod nájdených textov na čisté čísla
    let prices = matches.map(m => {
        let raw = m[1] || m[2];
        // Odstránenie medzier v tisíckach
        raw = raw.replace(/\s+/g, '');
        // Ak je bodka oddeľovač tisícok (napr. 1.299,90), odstránime ju
        if (raw.includes('.') && raw.includes(',')) {
            raw = raw.replace(/\./g, '').replace(',', '.');
        } else if (raw.includes(',') && !raw.includes('.')) {
            raw = raw.replace(',', '.');
        } else if ((raw.match(/\./g) || []).length > 1) {
            raw = raw.replace(/\./g, '');
        }
        return parseFloat(raw);
    }).filter(n => !isNaN(n) && n > 0);

    if (prices.length < 2) {
        alert("Nepodarilo sa správne rozpoznať dve platné ceny.");
        return;
    }

    // 5. Ošetrenie splátok a cien bez DPH (pri viac ako 2 cenách berieme prvé dve najvyššie)
    let warning = "";
    if (prices.length > 2) {
        warning = `<div style="font-size:11px; color:#b45309; background:#fef3c7; padding:4px 6px; border-radius:4px; margin-bottom:8px;">⚠️ Nájdených ${prices.length} cien (ignorováné najnižšie/splátky).</div>`;
        prices.sort((a, b) => b - a);
        prices = [prices[0], prices[1]];
    }

    let orig = Math.max(...prices);
    let curr = Math.min(...prices);

    if (orig === curr) {
        alert("Obe označené ceny sú rovnaké.");
        return;
    }

    // 6. Hľadanie percenta zľavy
    let pM = t.match(/(-?\s*\d+(?:[.,]\d+)?)\s*%/);
    let percStr = pM ? pM[1] : prompt("V označenom texte chýba % zľavy. Zadajte percento (napr. 20):");

    if (!percStr) return;

    let perc = Math.abs(parseFloat(percStr.replace(',', '.').replace('%', '').replace(/\s+/g, '')));

    if (isNaN(perc) || perc <= 0 || perc >= 100) {
        alert("Neplatné číslo pre zľavu.");
        return;
    }

    // 7. Výpočty
    let saved = orig - curr;
    let realPerc = (saved / orig) * 100;
    let expectedPrice = orig * (1 - perc / 100);
    let isMatch = Math.abs(realPerc - perc) <= 1.0;

    let statusText = isMatch ? "✅ ZĽAVA SEDÍ" : "❌ POZOR, ROZDIEL";
    let statusColor = isMatch ? "#15803d" : "#b91c1c";
    let borderColor = isMatch ? "#22c55e" : "#ef4444";

    // 8. Vykreslenie moderného plávajúceho panela namiesto alert()
    let box = document.createElement('div');
    box.id = 'overovac-zliav-box';
    box.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 999999;
        background: #ffffff;
        color: #1f2937;
        border-left: 6px solid ${borderColor};
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        padding: 16px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 14px;
        line-height: 1.5;
        min-width: 270px;
        max-width: 340px;
    `;

    box.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="color:${statusColor}; font-size:15px;">${statusText}</strong>
            <button id="overovac-zavriet" style="background:none; border:none; font-size:18px; cursor:pointer; color:#6b7280; padding:0 4px;">&times;</button>
        </div>
        ${warning}
        <div style="margin-bottom:8px;">
            <div>Pôvodná cena: <strong>${orig.toFixed(2)} €</strong></div>
            <div>Aktuálna cena: <strong>${curr.toFixed(2)} €</strong></div>
            <div style="color:#15803d;">Ušetríte: <strong>${saved.toFixed(2)} €</strong></div>
        </div>
        <div style="border-top:1px solid #e5e7eb; padding-top:8px; font-size:13px;">
            <div>Uvádzaná zľava: <strong>${perc} %</strong></div>
            <div>Reálna zľava: <strong>${realPerc.toFixed(2)} %</strong></div>
            <div style="color:#6b7280; font-size:12px; margin-top:4px;">Cena po ${perc}% zľave by mala byť ${expectedPrice.toFixed(2)} €</div>
        </div>
    `;

    document.body.appendChild(box);

    // Zavretie po kliknutí na krížik
    document.getElementById('overovac-zavriet').onclick = () => box.remove();
})();
