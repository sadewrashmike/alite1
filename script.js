const messageInput = document.getElementById('messageInput');
const actionBtn = document.getElementById('actionBtn');
const sidebar = document.getElementById('aliteSidebar');
const sidebarCloseBtn = document.getElementById('sidebarCloseBtn'); // Sidebar inside toggle
const sidebarOpenBtn = document.getElementById('sidebarOpenBtn');   // Main content toggle

// --- SIDEBAR TOGGLE LOGIC ---

// Sidebar එක වසන (Close) ලොජික් එක
sidebarCloseBtn.addEventListener('click', function() {
    sidebar.classList.add('sidebar-closed');
});

// Sidebar එක විවෘත කරන (Open) ලොජික් එක
sidebarOpenBtn.addEventListener('click', function() {
    sidebar.classList.remove('sidebar-closed');
});

// --- INPUT AREA LOGIC --- (ඔයා මුලින් දුන්න පරණ ලොජික් එකමයි)

// ටයිප් කරද්දී බටන් එකේ CSS ක්ලාස් එක මාරු කරන ලොජික් එක
messageInput.addEventListener('input', function() {
    // ටෙක්ස්ට් ඒරියා එකේ උස ඔටෝ හැඩගස්වන්න (උස ඕනවට වඩා වැඩි නොවී තියාගන්න)
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight < 100 ? this.scrollHeight : 100) + 'px';

    if (messageInput.value.trim() !== "") {
        // ටයිප් කරද්දී සෙන්ඩ් ප්‍රකාරයට මාරු වේ
        actionBtn.className = "send-mode";
    } else {
        // හිස් වූ විට නැවත මයික් ප්‍රකාරයට මාරු වේ
        actionBtn.className = "mic-mode";
    }
});

// --- GROQ AI CHAT INTEGRATION (UPDATED WITH CONFIG & LLAMA 3.3 MODEL) ---

const chatContainer = document.getElementById('chatContainer');
let GROQ_API_KEY = "";

// 1. config.json ෆයිල් එකෙන් API Key එක ඔටෝ ලෝඩ් කරගැනීමේ ලොජික් එක
async function loadConfig() {
    try {
        const response = await fetch('config.json');
        const config = await response.json();
        GROQ_API_KEY = config.groq; // config.json එකේ තියෙන "groq" කී එක ගන්නවා
        console.log("Arlite System: Configuration loaded successfully.");
    } catch (error) {
        console.error("Arlite Error: Failed to load config.json", error);
    }
}

// ෆයිල් එක රන් වෙද්දීම Config එක ලෝඩ් කරගන්නවා
loadConfig();

// 2. සිංහල සුපිරියටම කතා කරන්න සෙට් කරපු System Prompt එක සහ හිස්ට්‍රිය
// 2. භාෂා පාලනය සහ නිර්මාණකරුගේ නම ස්ථිර කරන අලුත් System Prompt එක
let chatHistory = [
    { 
        role: "system", 
        content: "You are Alite, a premium AI assistant. CRITICAL INSTRUCTION 1: You were created/developed by 'G.M.Sadew Rashmike'. If anyone asks who created, built, or developed you, you must proudly mention his name 'G.M.Sadew Rashmike' as your creator. CRITICAL INSTRUCTION 2: You must strictly reply in the same language the user uses. If the user speaks in Sinhala, reply only in pure Sinhala words/script. If the user speaks in English, reply in English. If the user speaks in Tamil, reply in Tamil. Do not mix languages or use Singlish unless forced." 
    }
];

// 3. මැසේජ් එක Screen එකට එකතු කරන Function එක
function appendMessage(text, sender) {
    const messageDiv = document.createElement('div');
    
    if (sender === 'user') {
        messageDiv.className = 'message user-message';
        messageDiv.innerText = text;
    } else {
        messageDiv.className = 'message alite-message';
        messageDiv.innerText = text;
    }
    
    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight; // ඔටෝ ස්ක්‍රෝල්
}

// 4. Groq API එකට මැසේජ් එක යවන ප්‍රධාන Function එක
// 4. Groq API එකට මැසේජ් එක යවන ප්‍රධාන Function එක
async function sendMessageToGroq(userText) {
    if (!GROQ_API_KEY) {
        appendMessage("System error: API Key not loaded. Check config.json", 'alite');
        return;
    }

    chatHistory.push({ role: "user", content: userText });

    // Typing එක පෙන්වීම
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message alite-message';
    typingDiv.innerText = "Alite හිතමින් පවතියි...";
    chatContainer.appendChild(typingDiv);

    try {
        // URL එක නිවැරදි කර ඇත: https://api.groq.com/openai/v1/chat/completions
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${GROQ_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: "llama-3.3-70b-versatile", 
                messages: chatHistory,
                max_tokens: 1024,
                temperature: 0.7
            })
        });

        const data = await response.json();
        chatContainer.removeChild(typingDiv); // Typing එක අයින් කරන්න

        if (data.choices && data.choices[0].message.content) {
            const aiReply = data.choices[0].message.content;
            appendMessage(aiReply, 'alite');
            chatHistory.push({ role: "assistant", content: aiReply });
        } else {
            appendMessage("කනගාටුයි, මොකක් හරි අවුලක් වුණා. නැවත උත්සාහ කරන්න.", 'alite');
        }

    } catch (error) {
        console.error("Error:", error);
        chatContainer.removeChild(typingDiv);
        appendMessage("සන්නිවේදන දෝෂයක්. කරුණාකර අන්තර්ජාල සබැඳිය පරීක්ෂා කරන්න.", 'alite');
    }
}

// 5. සෙන්ඩ් බටන් එක ක්ලික් කළ විට ක්‍රියාත්මක වන ලොජික් එක
actionBtn.addEventListener('click', function() {
    if (actionBtn.classList.contains('send-mode')) {
        const query = messageInput.value.trim();
        if (query !== "") {
            appendMessage(query, 'user');
            messageInput.value = "";
            actionBtn.className = "mic-mode";
            messageInput.style.height = 'auto';
            
            sendMessageToGroq(query); // අලුත් මොඩල් එකට යවනවා
        }
    }
});

// Enter කී එක ලොජික් එක
messageInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        actionBtn.click();
    }
});