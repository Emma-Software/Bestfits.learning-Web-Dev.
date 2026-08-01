// Approximate USD → NGN mid-market rate (update periodically — exchange rates fluctuate daily)
const USD_TO_NGN = 1380;

const billingSwitch = document.getElementById('billingSwitch');
const labelMonthly = document.getElementById('labelMonthly');
const labelYearly = document.getElementById('labelYearly');
const currencyPills = document.querySelectorAll('.currency-pill');
const fxNote = document.getElementById('fxNote');
const priceCards = document.querySelectorAll('.price-card');

let isYearly = false;
let currency = 'USD';

function formatAmount(value, curr) {
    if (curr === 'NGN') {
        const converted = value * USD_TO_NGN;
        return converted.toLocaleString('en-NG', { maximumFractionDigits: 0 });
    }
    return value.toFixed(2);
}

function symbolFor(curr) {
    return curr === 'NGN' ? '₦' : '$';
}

function updatePricing() {
    priceCards.forEach(card => {
        const amountEl = card.querySelector('.amount');
        const currencyEl = card.querySelector('.currency');
        const noteEl = card.querySelector('.price-billed-note');

        const monthly = parseFloat(amountEl.dataset.monthly);
        const yearly = parseFloat(amountEl.dataset.yearly);
        const activeMonthlyValue = isYearly ? yearly : monthly;

        currencyEl.textContent = symbolFor(currency);
        amountEl.textContent = formatAmount(activeMonthlyValue, currency);

        if (isYearly) {
            const yearlyTotal = yearly * 12;
            noteEl.textContent = `Billed ${symbolFor(currency)}${formatAmount(yearlyTotal, currency)} yearly`;
        } else {
            noteEl.textContent = 'Billed monthly';
        }
    });

    billingSwitch.setAttribute('aria-checked', String(isYearly));
    billingSwitch.classList.toggle('is-yearly', isYearly);
    labelMonthly.classList.toggle('is-active', !isYearly);
    labelYearly.classList.toggle('is-active', isYearly);

    fxNote.hidden = currency !== 'NGN';
}

billingSwitch.addEventListener('click', () => {
    isYearly = !isYearly;
    updatePricing();
});

currencyPills.forEach(pill => {
    pill.addEventListener('click', () => {
        currency = pill.dataset.currency;
        currencyPills.forEach(p => p.classList.toggle('active', p === pill));
        updatePricing();
    });
});

updatePricing();