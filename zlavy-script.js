javascript:(function () {
    const oldBox = document.getElementById('overovac-zliav-box');
    if (oldBox) oldBox.remove();

    const t = window.getSelection().toString().replace(/\u00A0/g, ' ');

    function parsePrice(raw) {
        let normalized = raw.replace(/\s/g, '').replace(/[']+/g, '');

        if (!/^\d+(?:[.,]\d+)*$/.test(normalized)) return NaN;

        const parts = normalized.split(/[,.]/);

        if (parts.length === 1) return parseFloat(parts[0]);

        if (!normalized.includes(',') && parts.length > 1) {
            const allThousands = parts.slice(1).every(p => /^\d{3}$/.test(p));
            if (allThousands) {
                const validStart = /^\d{1,3}$/.test(parts[0]);
                if (validStart) return parseFloat(parts.join(''));
            }
        }

        if (!normalized.includes('.') && parts.length > 1) {
            const allThousands = parts.slice(1).every(p => /^\d{3}$/.test(p));
            if (allThousands) {
                const validStart = /^\d{1,3}$/.test(parts[0]);
                if (validStart) return parseFloat(parts.join(''));
            }
        }

        const commaIndex = normalized.lastIndexOf(',');
        const dotIndex = normalized.lastIndexOf('.');

        if (commaIndex > dotIndex) {
            normalized = normalized.replace(/\./g, '').replace(',', '.');
        } else {
            normalized = normalized.replace(/,/g, '').replace(/\.(?=.*\.)/g, '');
        }

        return parseFloat(normalized);
    }

    const amount = String.raw`(?<![\d.,])(?:\d{1,3}(?:[\s.]\d{3})*(?:[.,]\d+)?|\d+(?:[.,]\d+)?)(?![\d.,])`;
    const currency = String.raw`(?:€|\bEUR\b)`;
    const regex = new RegExp(
        `(?:${currency}\\s*(${amount})|(${amount})\\s*${currency})`,
        'gi'
    );
    const matches = Array.from(t.matchAll(regex));

    if (matches.length < 2) {
        alert("Označte myšou aspoň dve ceny (napr. pôvodnú a zľavnenú).");
        return;
    }

    const prices = matches
        .map(match => parsePrice(match[1] || match[2]))
        .filter(price => Number.isFinite(price) && price > 0);

    if (prices.length < 2) {
        alert("Nepodarilo sa správne rozpoznať dve platné ceny.");
        return;
    }

    let warning = '';
    let selectedPrices = prices;

    if (prices.length > 2) {
        warning = `<div style="font-size:11px;color:#b45309;background:#fef3c7;padding:4px 6px;border-radius:4px;margin-bottom:8px;">⚠️ Nájdených ${prices.length} cien. Na kontrolu sa použije prvá a posledná cena v označenom texte.</div>`;
        selectedPrices = [prices[0], prices[prices.length - 1]];
    }

    const orig = Math.max(...selectedPrices);
    const curr = Math.min(...selectedPrices);

    if (orig === curr) {
        alert("Obe označené ceny sú rovnaké.");
        return;
    }

    const pM = t.match(/(-?\s*\d+(?:[.,]\d+)?)\s*%/);
    const percStr = pM ? pM[1] : prompt("V označenom texte chýba % zľavy. Zadajte percento (napr. 20):");

    if (!percStr) return;

    const perc = Math.abs(parseFloat(percStr.replace(',', '.').replace(/\s+/g, '')));

    if (!Number.isFinite(perc) || perc <= 0 || perc >= 100) {
        alert("Neplatné číslo pre zľavu.");
        return;
    }

    const saved = orig - curr;
    const realPerc = (saved / orig) * 100;
    const expectedPrice = orig * (1 - perc / 100);
    const isMatch = Math.abs(realPerc - perc) <= 1.0;

    const statusText = isMatch ? "✅ ZĽAVA SEDÍ" : "❌ POZOR, ROZDIEL";
    const statusColor = isMatch ? "#15803d" : "#b91c1c";
    const borderColor = isMatch ? "#22c55e" : "#ef4444";

    function escapeHtml(value) {
        const span = document.createElement('span');
        span.textContent = String(value);
        return span.innerHTML;
    }

    const box = document.createElement('div');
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
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="color:${statusColor};font-size:15px;">${escapeHtml(statusText)}</strong>
            <button id="overovac-zavriet" type="button" aria-label="Zavrieť" style="background:none;border:none;font-size:18px;cursor:pointer;color:#6b7280;padding:0 4px;">&times;</button>
        </div>
        ${warning}
        <div style="margin-bottom:8px;">
            <div>Pôvodná cena: <strong>${escapeHtml(orig.toFixed(2))} €</strong></div>
            <div>Aktuálna cena: <strong>${escapeHtml(curr.toFixed(2))} €</strong></div>
            <div style="color:#15803d;">Ušetríte: <strong>${escapeHtml(saved.toFixed(2))} €</strong></div>
        </div>
        <div style="border-top:1px solid #e5e7eb;padding-top:8px;font-size:13px;">
            <div>Uvádzaná zľava: <strong>${escapeHtml(perc)} %</strong></div>
            <div>Reálna zľava: <strong>${escapeHtml(realPerc.toFixed(2))} %</strong></div>
            <div style="color:#6b7280;font-size:12px;margin-top:4px;">Cena po ${escapeHtml(perc)}% zľave by mala byť ${escapeHtml(expectedPrice.toFixed(2))} €</div>
        </div>
    `;

    document.body.appendChild(box);
    document.getElementById('overovac-zavriet').onclick = () => box.remove();
})();
