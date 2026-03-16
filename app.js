// Add global error handler first to catch anything that goes wrong during load
window.onerror = function(msg, url, lineNo, columnNo, error) {
    const errDiv = document.getElementById('error-message');
    if (errDiv) {
        errDiv.style.display = 'block';
        errDiv.innerHTML += `<b>Script Initial Load Error:</b> ${msg} at line ${lineNo}<br>`;
    } else {
        alert("Fatal Error loading script: " + msg);
    }
    return false;
};

// --- Configuration ---
// Keys are now securely stored in Vercel Environment Variables.
// The frontend only communicates with our secure serverless backend.

let DOM = {};

document.addEventListener('DOMContentLoaded', () => {
    try {
        // --- DOM Elements ---
        DOM = {
            input: document.getElementById('email-input'),
            analyzeBtn: document.getElementById('analyze-btn'),
            btnText: document.querySelector('.btn-text'),
            btnLoader: document.querySelector('.btn-loader'),
            errorMsg: document.getElementById('error-message'),
            emptyState: document.getElementById('empty-state'),
            analysisContent: document.getElementById('analysis-content'),
            sentimentBadge: document.getElementById('sentiment-badge'),
            draftReplyBox: document.getElementById('draft-reply-box'),
            dbStatus: document.getElementById('db-status')
        };

        // --- Event Listeners ---
        DOM.analyzeBtn.addEventListener('click', analyzeEmail);

        DOM.input.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                analyzeEmail();
            }
        });

    } catch (err) {
        console.error("Initialization error:", err);
    }
});

// --- Core Logic ---

async function analyzeEmail() {
    try {
        const text = DOM.input.value.trim();
        
        if (!text) {
            showError('Please paste an email before analyzing.');
            return;
        }

        setLoadingState(true);
        hideError();

        // Step 1: Call our secure Vercel Serverless Function
        const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ emailText: text })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || `Server Error: HTTP ${response.status}`);
        }

        // Step 2: Update UI with the secure backend output
        renderResults(data.sentiment, data.draft_reply);

        // Step 3: Show success indicator for DB (handled by backend)
        setTimeout(() => DOM.dbStatus.classList.add('show'), 500);

    } catch (error) {
        console.error('Analysis failed:', error);
        showError(error.message || 'An error occurred during analysis.');
    } finally {
        setLoadingState(false);
    }
}

// --- UI Helpers ---

function setLoadingState(isLoading) {
    DOM.analyzeBtn.disabled = isLoading;
    DOM.btnText.style.display = isLoading ? 'none' : 'block';
    DOM.btnLoader.style.display = isLoading ? 'block' : 'none';
    
    if (isLoading) {
        DOM.dbStatus.classList.remove('show');
    }
}

function renderResults(sentiment, draftReply) {
    DOM.emptyState.style.display = 'none';
    DOM.analysisContent.style.display = 'flex';

    // Set Sentiment
    DOM.sentimentBadge.textContent = sentiment;
    const lowerSent = (sentiment || '').toLowerCase().replace(/[^a-z]/g, '');
    let badgeClass = 'badge ';
    if (['positive', 'negative', 'urgent'].includes(lowerSent)) {
        badgeClass += lowerSent;
    } else {
        badgeClass += 'neutral'; // fallback
    }
    DOM.sentimentBadge.className = badgeClass;

    // Set Draft Reply
    DOM.draftReplyBox.textContent = draftReply;
}

function showError(msg) {
    if (DOM.errorMsg) {
        DOM.errorMsg.innerHTML = msg;
        DOM.errorMsg.style.display = 'block';
    } else {
        alert(msg);
    }
}

function hideError() {
    if (DOM.errorMsg) {
        DOM.errorMsg.style.display = 'none';
        DOM.errorMsg.innerHTML = '';
    }
}
