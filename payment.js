const paymentOverlay = document.getElementById('paymentOverlay');
const paymentClose = document.getElementById('paymentClose');
const paymentStepForm = document.getElementById('paymentStepForm');
const paymentStepSuccess = document.getElementById('paymentStepSuccess');
const paymentPlanName = document.getElementById('paymentPlanName');
const paymentPlanPrice = document.getElementById('paymentPlanPrice');
const paymentPlanPeriod = document.getElementById('paymentPlanPeriod');
const paymentForm = document.getElementById('paymentForm');
const paymentSubmit = document.getElementById('paymentSubmit');
const paymentSuccessText = document.getElementById('paymentSuccessText');
const paymentDone = document.getElementById('paymentDone');

function openPaymentModal(planName, priceCard) {
    const currencySymbol = priceCard.querySelector('.currency').textContent;
    const amount = priceCard.querySelector('.amount').textContent;
    const noteText = priceCard.querySelector('.price-billed-note').textContent;

    paymentPlanName.textContent = planName;
    paymentPlanPrice.textContent = `${currencySymbol}${amount}`;
    paymentPlanPeriod.textContent = `/mo — ${noteText.toLowerCase()}`;

    paymentStepForm.hidden = false;
    paymentStepSuccess.hidden = true;
    paymentForm.reset();
    resetMethodTabs();

    paymentOverlay.hidden = false;
    document.body.style.overflow = 'hidden';
}

function closePaymentModal() {
    paymentOverlay.hidden = true;
    document.body.style.overflow = '';
}

// Open modal from either plan's CTA button
document.querySelectorAll('.price-cta').forEach(btn => {
    btn.addEventListener('click', () => {
        const planName = btn.dataset.plan;
        const priceCard = btn.closest('.price-card');
        openPaymentModal(planName, priceCard);
    });
});

paymentClose.addEventListener('click', closePaymentModal);
paymentDone.addEventListener('click', closePaymentModal);

paymentOverlay.addEventListener('click', (e) => {
    if (e.target === paymentOverlay) closePaymentModal();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !paymentOverlay.hidden) closePaymentModal();
});

// Payment method tabs
const methodTabs = document.querySelectorAll('.payment-method-tab');
const methodPanels = {
    card: document.getElementById('methodCard'),
    bank: document.getElementById('methodBank'),
};

function resetMethodTabs() {
    methodTabs.forEach(t => t.classList.remove('active'));
    methodTabs[0].classList.add('active');
    Object.values(methodPanels).forEach(p => p.hidden = true);
    methodPanels.card.hidden = false;
}

methodTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        methodTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        Object.values(methodPanels).forEach(p => p.hidden = true);
        methodPanels[tab.dataset.method].hidden = false;
    });
});

// Light formatting for card fields
const cardNumber = document.getElementById('cardNumber');
cardNumber.addEventListener('input', () => {
    let digits = cardNumber.value.replace(/\D/g, '').slice(0, 16);
    cardNumber.value = digits.replace(/(.{4})/g, '$1 ').trim();
});

const cardExpiry = document.getElementById('cardExpiry');
cardExpiry.addEventListener('input', () => {
    let digits = cardExpiry.value.replace(/\D/g, '').slice(0, 4);
    cardExpiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
});

const cardCvv = document.getElementById('cardCvv');
cardCvv.addEventListener('input', () => {
    cardCvv.value = cardCvv.value.replace(/\D/g, '').slice(0, 4);
});

// Demo submit — no real payment processing, just a preview flow
paymentForm.addEventListener('submit', (e) => {
    e.preventDefault();

    paymentSubmit.disabled = true;
    paymentSubmit.textContent = 'Processing…';

    setTimeout(() => {
        paymentSubmit.disabled = false;
        paymentSubmit.textContent = 'Confirm payment';

        paymentSuccessText.textContent = `Your ${paymentPlanName.textContent} plan is active.`;
        paymentStepForm.hidden = true;
        paymentStepSuccess.hidden = false;
    }, 1200);
});