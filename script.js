// ChainConnect Hub - Main Application Logic

// App State
const state = {
    user: null,
    contacts: [],
    currentFilter: 'all',
    editingContactId: null
};

// DOM Elements
const loginScreen = document.getElementById('loginScreen');
const dashboard = document.getElementById('dashboard');
const userSection = document.getElementById('userSection');
const userName = document.getElementById('userName');
const contactsGrid = document.getElementById('contactsGrid');
const emptyState = document.getElementById('emptyState');
const contactModal = document.getElementById('contactModal');
const viewContactModal = document.getElementById('viewContactModal');
const searchInput = document.getElementById('searchInput');
const loadingOverlay = document.getElementById('loadingOverlay');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    loadContactsFromStorage();
});

function initializeApp() {
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('contactDate').value = today;

    // Check if user is already logged in
    const savedUser = localStorage.getItem('chainconnect_user');
    if (savedUser) {
        state.user = JSON.parse(savedUser);
        showDashboard();
    }
}

function setupEventListeners() {
    // Login Methods
    document.getElementById('walletConnectBtn').addEventListener('click', handleWalletConnect);
    document.getElementById('emailLoginForm').addEventListener('submit', handleEmailLogin);
    document.getElementById('guestModeBtn').addEventListener('click', handleGuestMode);
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);

    // Contact Management
    document.getElementById('addContactBtn').addEventListener('click', openAddContactModal);
    document.querySelectorAll('.add-contact-trigger').forEach(btn => {
        btn.addEventListener('click', openAddContactModal);
    });
    document.getElementById('closeModal').addEventListener('click', closeContactModal);
    document.getElementById('cancelBtn').addEventListener('click', closeContactModal);
    document.getElementById('contactForm').addEventListener('submit', handleSaveContact);

    // AI Message Generation
    document.getElementById('generateMessageBtn').addEventListener('click', generateAIMessage);
    document.getElementById('copyMessageBtn').addEventListener('click', copyMessageToClipboard);

    // Search and Filter
    searchInput.addEventListener('input', handleSearch);
    document.querySelectorAll('.filter-tab').forEach(tab => {
        tab.addEventListener('click', handleFilterChange);
    });

    // View Contact Modal
    document.querySelectorAll('.close-view-modal').forEach(btn => {
        btn.addEventListener('click', closeViewContactModal);
    });

    // Theme Toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
}

// Authentication Functions
function handleWalletConnect() {
    showToast('Wallet connection coming soon! Use guest mode for now.', 'info');
    // In production, integrate WalletConnect or Web3Modal here
}

function handleEmailLogin(e) {
    e.preventDefault();
    const email = document.getElementById('emailInput').value;
    const password = document.getElementById('passwordInput').value;

    if (email && password) {
        const user = {
            type: 'email',
            email: email,
            name: email.split('@')[0]
        };
        loginUser(user);
    }
}

function handleGuestMode() {
    const user = {
        type: 'guest',
        name: 'Guest User',
        id: 'guest_' + Date.now()
    };
    loginUser(user);
}

function loginUser(user) {
    state.user = user;
    localStorage.setItem('chainconnect_user', JSON.stringify(user));
    showDashboard();
}

function handleLogout() {
    if (confirm('Are you sure you want to logout? Your data will be saved locally.')) {
        state.user = null;
        localStorage.removeItem('chainconnect_user');
        loginScreen.classList.remove('hidden');
        dashboard.classList.add('hidden');
        userSection.classList.add('hidden');
    }
}

function showDashboard() {
    loginScreen.classList.add('hidden');
    dashboard.classList.remove('hidden');
    userSection.classList.remove('hidden');
    userName.textContent = state.user.name;
    renderContacts();
}

// Contact Management Functions
function openAddContactModal() {
    state.editingContactId = null;
    document.getElementById('modalTitle').textContent = 'Add New Contact';
    document.getElementById('contactForm').reset();
    document.getElementById('generatedMessageSection').classList.add('hidden');
    
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('contactDate').value = today;
    
    contactModal.classList.remove('hidden');
    contactModal.classList.add('show');
}

function openEditContactModal(contactId) {
    state.editingContactId = contactId;
    const contact = state.contacts.find(c => c.id === contactId);
    
    if (!contact) return;

    document.getElementById('modalTitle').textContent = 'Edit Contact';
    document.getElementById('contactName').value = contact.name;
    document.getElementById('contactTwitter').value = contact.twitter || '';
    document.getElementById('contactEmail').value = contact.email || '';
    document.getElementById('contactEvent').value = contact.event || '';
    document.getElementById('contactDate').value = contact.dateMet || '';
    document.getElementById('contactNotes').value = contact.notes || '';
    document.getElementById('contactStatus').value = contact.status || 'pending';
    document.getElementById('setReminder').checked = contact.hasReminder || false;

    if (contact.generatedMessage) {
        document.getElementById('generatedMessage').value = contact.generatedMessage;
        document.getElementById('generatedMessageSection').classList.remove('hidden');
    }

    contactModal.classList.remove('hidden');
    contactModal.classList.add('show');
}

function closeContactModal() {
    contactModal.classList.add('hidden');
    contactModal.classList.remove('show');
    state.editingContactId = null;
}

function closeViewContactModal() {
    viewContactModal.classList.add('hidden');
    viewContactModal.classList.remove('show');
}

function handleSaveContact(e) {
    e.preventDefault();

    const contactData = {
        id: state.editingContactId || 'contact_' + Date.now(),
        name: document.getElementById('contactName').value,
        twitter: document.getElementById('contactTwitter').value,
        email: document.getElementById('contactEmail').value,
        event: document.getElementById('contactEvent').value,
        dateMet: document.getElementById('contactDate').value,
        notes: document.getElementById('contactNotes').value,
        status: document.getElementById('contactStatus').value,
        generatedMessage: document.getElementById('generatedMessage').value || '',
        hasReminder: document.getElementById('setReminder').checked,
        reminderDate: document.getElementById('setReminder').checked 
            ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString() 
            : null,
        createdAt: state.editingContactId 
            ? state.contacts.find(c => c.id === state.editingContactId)?.createdAt 
            : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    if (state.editingContactId) {
        // Update existing contact
        const index = state.contacts.findIndex(c => c.id === state.editingContactId);
        state.contacts[index] = contactData;
        showToast('Contact updated successfully!', 'success');
    } else {
        // Add new contact
        state.contacts.unshift(contactData);
        showToast('Contact added successfully!', 'success');
    }

    saveContactsToStorage();
    renderContacts();
    closeContactModal();
}

function deleteContact(contactId) {
    if (confirm('Are you sure you want to delete this contact?')) {
        state.contacts = state.contacts.filter(c => c.id !== contactId);
        saveContactsToStorage();
        renderContacts();
        closeViewContactModal();
        showToast('Contact deleted successfully!', 'success');
    }
}

function viewContactDetails(contactId) {
    const contact = state.contacts.find(c => c.id === contactId);
    if (!contact) return;

    const content = `
        <div class="space-y-6">
            <div class="flex items-start justify-between">
                <div>
                    <h2 class="text-3xl font-bold mb-2">${contact.name}</h2>
                    <div class="flex flex-wrap gap-2 mb-4">
                        ${contact.twitter ? `<a href="https://twitter.com/${contact.twitter}" target="_blank" class="text-purple-400 hover:text-purple-300"><i class="fab fa-twitter mr-1"></i>@${contact.twitter}</a>` : ''}
                        ${contact.email ? `<a href="mailto:${contact.email}" class="text-purple-400 hover:text-purple-300"><i class="fas fa-envelope mr-1"></i>${contact.email}</a>` : ''}
                    </div>
                </div>
                <span class="status-badge status-${contact.status}">${contact.status}</span>
            </div>

            ${contact.event ? `
                <div class="bg-white/5 rounded-xl p-4">
                    <p class="text-sm text-purple-300 mb-1">Event</p>
                    <p class="font-semibold text-lg">${contact.event}</p>
                </div>
            ` : ''}

            ${contact.dateMet ? `
                <div class="bg-white/5 rounded-xl p-4">
                    <p class="text-sm text-purple-300 mb-1">Date Met</p>
                    <p class="font-semibold">${formatDate(contact.dateMet)}</p>
                </div>
            ` : ''}

            ${contact.notes ? `
                <div class="bg-white/5 rounded-xl p-4">
                    <p class="text-sm text-purple-300 mb-2">Notes</p>
                    <p class="text-gray-300 whitespace-pre-wrap">${contact.notes}</p>
                </div>
            ` : ''}

            ${contact.generatedMessage ? `
                <div class="bg-gradient-to-br from-purple-900/30 to-indigo-900/30 rounded-xl p-4 border border-purple-500/40">
                    <div class="flex items-center justify-between mb-2">
                        <p class="text-sm text-purple-300"><i class="fas fa-magic mr-1"></i> AI-Generated Follow-up</p>
                        <button onclick="copyText('${contact.generatedMessage.replace(/'/g, "\\'")}', 'Message')" class="px-3 py-1 bg-purple-600 hover:bg-purple-700 rounded-lg text-sm transition">
                            <i class="fas fa-copy mr-1"></i> Copy
                        </button>
                    </div>
                    <p class="text-gray-200 whitespace-pre-wrap">${contact.generatedMessage}</p>
                </div>
            ` : ''}

            ${contact.hasReminder ? `
                <div class="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
                    <p class="text-yellow-400"><i class="fas fa-bell mr-2"></i> Reminder set for ${formatDate(contact.reminderDate)}</p>
                </div>
            ` : ''}

            <div class="flex gap-3 pt-4 border-t border-purple-500/20">
                <button onclick="openEditContactModal('${contact.id}')" class="flex-1 py-3 bg-purple-600 hover:bg-purple-700 rounded-xl font-semibold transition">
                    <i class="fas fa-edit mr-2"></i> Edit
                </button>
                <button onclick="deleteContact('${contact.id}')" class="px-6 py-3 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 rounded-xl font-semibold transition">
                    <i class="fas fa-trash mr-2"></i> Delete
                </button>
            </div>
        </div>
    `;

    document.getElementById('viewContactContent').innerHTML = content;
    viewContactModal.classList.remove('hidden');
    viewContactModal.classList.add('show');
}

// AI Message Generation
async function generateAIMessage() {
    const name = document.getElementById('contactName').value;
    const event = document.getElementById('contactEvent').value;
    const notes = document.getElementById('contactNotes').value;

    if (!notes || !name) {
        showToast('Please enter contact name and notes first!', 'error');
        return;
    }

    loadingOverlay.classList.remove('hidden');

    // Simulate AI generation (in production, call actual AI API)
    setTimeout(() => {
        const message = generateFollowUpMessage(name, event, notes);
        document.getElementById('generatedMessage').value = message;
        document.getElementById('generatedMessageSection').classList.remove('hidden');
        loadingOverlay.classList.add('hidden');
        showToast('AI message generated successfully!', 'success');
    }, 2000);
}

function generateFollowUpMessage(name, event, notes) {
    // Simulated AI-generated message
    // In production, this would call Claude/GPT API
    const templates = [
        `Hey ${name}! 👋\n\nIt was great connecting with you at ${event || 'the event'}! ${notes ? 'I really enjoyed our conversation about ' + notes.split(' ').slice(0, 10).join(' ') + '...' : ''}\n\nWould love to continue our discussion and explore potential collaboration opportunities. Are you free for a quick virtual coffee chat next week?\n\nLooking forward to staying in touch!\n\nBest,\nSulTanOfWeb3`,
        
        `Hi ${name}!\n\nReally enjoyed meeting you at ${event || 'the recent event'}. ${notes ? 'Your insights on ' + notes.split(' ').slice(0, 8).join(' ') + ' were fascinating!' : 'Our conversation was really insightful.'}\n\nI'd love to share some resources I mentioned and hear more about your work. Let me know if you're interested in a follow-up call!\n\nCheers,\nSulTanOfWeb3`,
        
        `Hey ${name}! 🚀\n\nGreat connecting at ${event || 'the meetup'}! ${notes ? notes.split('.')[0] + ' really resonated with me.' : 'I think there could be some interesting synergies between our projects.'}\n\nLet's schedule a time to dive deeper into how we might work together. What does your calendar look like?\n\nBest regards,\nSulTanOfWeb3`
    ];

    return templates[Math.floor(Math.random() * templates.length)];
}

// Search and Filter
function handleSearch(e) {
    const query = e.target.value.toLowerCase();
    const filtered = state.contacts.filter(contact => 
        contact.name.toLowerCase().includes(query) ||
        (contact.event && contact.event.toLowerCase().includes(query)) ||
        (contact.notes && contact.notes.toLowerCase().includes(query)) ||
        (contact.twitter && contact.twitter.toLowerCase().includes(query))
    );
    renderContacts(filtered);
}

function handleFilterChange(e) {
    const filter = e.target.dataset.filter;
    state.currentFilter = filter;

    // Update active tab
    document.querySelectorAll('.filter-tab').forEach(tab => tab.classList.remove('active'));
    e.target.classList.add('active');

    renderContacts();
}

function getFilteredContacts() {
    switch (state.currentFilter) {
        case 'pending':
            return state.contacts.filter(c => c.status === 'pending');
        case 'sent':
            return state.contacts.filter(c => c.status === 'sent' || c.status === 'replied');
        case 'reminder':
            return state.contacts.filter(c => c.hasReminder && new Date(c.reminderDate) >= new Date());
        default:
            return state.contacts;
    }
}

// Render Functions
function renderContacts(customContacts = null) {
    const contacts = customContacts || getFilteredContacts();

    if (contacts.length === 0) {
        emptyState.classList.remove('hidden');
        contactsGrid.classList.add('hidden');
        return;
    }

    emptyState.classList.add('hidden');
    contactsGrid.classList.remove('hidden');

    contactsGrid.innerHTML = contacts.map(contact => createContactCard(contact)).join('');

    // Add click listeners
    document.querySelectorAll('.contact-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (!e.target.closest('button')) {
                viewContactDetails(card.dataset.id);
            }
        });
    });
}

function createContactCard(contact) {
    const needsFollowUp = contact.hasReminder && new Date(contact.reminderDate) <= new Date();
    
    return `
        <div class="contact-card relative" data-id="${contact.id}">
            ${needsFollowUp ? '<div class="reminder-badge"></div>' : ''}
            
            <div class="flex items-start justify-between mb-4">
                <div class="flex-1">
                    <h3 class="text-xl font-bold mb-1">${contact.name}</h3>
                    ${contact.twitter ? `<p class="text-purple-400 text-sm"><i class="fab fa-twitter mr-1"></i>@${contact.twitter}</p>` : ''}
                </div>
                <span class="status-badge status-${contact.status}">${contact.status}</span>
            </div>

            ${contact.event ? `
                <div class="flex items-center text-sm text-purple-300 mb-2">
                    <i class="fas fa-calendar-alt mr-2"></i>
                    <span>${contact.event}</span>
                </div>
            ` : ''}

            ${contact.dateMet ? `
                <div class="flex items-center text-sm text-purple-300 mb-3">
                    <i class="fas fa-clock mr-2"></i>
                    <span>Met on ${formatDate(contact.dateMet)}</span>
                </div>
            ` : ''}

            ${contact.notes ? `
                <p class="text-gray-400 text-sm mb-4 line-clamp-2">${contact.notes.substring(0, 100)}${contact.notes.length > 100 ? '...' : ''}</p>
            ` : ''}

            <div class="flex items-center justify-between pt-3 border-t border-purple-500/20">
                <span class="text-xs text-purple-400">${formatRelativeTime(contact.createdAt)}</span>
                <div class="flex gap-2">
                    ${contact.generatedMessage ? `<button onclick="copyText('${contact.generatedMessage.replace(/'/g, "\\'")}', 'Message'); event.stopPropagation();" class="px-3 py-1 bg-purple-600/30 hover:bg-purple-600/50 rounded-lg text-sm transition">
                        <i class="fas fa-copy"></i>
                    </button>` : ''}
                    <button onclick="openEditContactModal('${contact.id}'); event.stopPropagation();" class="px-3 py-1 bg-purple-600/30 hover:bg-purple-600/50 rounded-lg text-sm transition">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Storage Functions
function saveContactsToStorage() {
    localStorage.setItem('chainconnect_contacts', JSON.stringify(state.contacts));
}

function loadContactsFromStorage() {
    const saved = localStorage.getItem('chainconnect_contacts');
    if (saved) {
        state.contacts = JSON.parse(saved);
        renderContacts();
    }
}

// Utility Functions
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatRelativeTime(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return formatDate(dateString);
}

function copyMessageToClipboard() {
    const message = document.getElementById('generatedMessage').value;
    copyText(message, 'Message');
}

function copyText(text, label = 'Text') {
    navigator.clipboard.writeText(text).then(() => {
        showToast(`${label} copied to clipboard!`, 'success');
    }).catch(() => {
        showToast('Failed to copy to clipboard', 'error');
    });
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <div class="flex items-center space-x-3">
            <i class="fas fa-${type === 'success' ? 'check-circle text-green-400' : type === 'error' ? 'exclamation-circle text-red-400' : 'info-circle text-blue-400'}"></i>
            <span>${message}</span>
        </div>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function toggleTheme() {
    document.documentElement.classList.toggle('dark');
    const icon = document.querySelector('#themeToggle i');
    icon.classList.toggle('fa-moon');
    icon.classList.toggle('fa-sun');
}

// Make functions globally accessible for inline onclick handlers
window.openEditContactModal = openEditContactModal;
window.deleteContact = deleteContact;
window.copyText = copyText;

// Add CSS animation for toast fade out
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from { opacity: 1; transform: translateX(0); }
        to { opacity: 0; transform: translateX(100px); }
    }
    .line-clamp-2 {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }
`;
document.head.appendChild(style);