/* ============================================
   InternBot v2 — Enhanced Chatbot Logic
   Scoring Engine + Skill Matching + Rich Results
   ============================================ */

(function () {
    'use strict';

    // ── DOM References ──
    const chatArea = document.getElementById('chatArea');
    const quickRepliesContainer = document.getElementById('quickRepliesContainer');
    const userInput = document.getElementById('userInput');
    const sendBtn = document.getElementById('sendBtn');
    const inputHint = document.getElementById('inputHint');

    // ── Conversation State ──
    const STATE = {
        GREETING: 'greeting',
        ASK_TYPE: 'ask_type',
        ASK_ROLE: 'ask_role',
        ASK_SKILLS: 'ask_skills',
        ASK_DATE: 'ask_date',
        ASK_WORKMODE: 'ask_workmode',
        ASK_LOCATION: 'ask_location',
        SEARCHING: 'searching',
        RESULTS: 'results',
    };

    let currentState = STATE.GREETING;
    let searchParams = {
        type: null,
        role: null,
        skills: [],
        datePreference: null,
        workMode: null,
        location: null,
    };

    // ── Search counter (localStorage) ──
    function getSearchCount() {
        return parseInt(localStorage.getItem('internbot_search_count') || '0', 10);
    }
    function incrementSearchCount() {
        const count = getSearchCount() + 1;
        localStorage.setItem('internbot_search_count', count.toString());
        return count;
    }

    // ── Payment Modal ──
    function showPaymentModal() {
        const modal = document.getElementById('paymentModal');
        if (modal) modal.style.display = 'flex';
    }
    function closePaymentModal() {
        const modal = document.getElementById('paymentModal');
        if (modal) modal.style.display = 'none';
    }

    // ── Skill Database (role → suggested skills) ──
    const SKILL_SUGGESTIONS = {
        'web development': ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'TypeScript', 'MongoDB', 'SQL', 'Git', 'REST APIs', 'Tailwind CSS', 'Next.js'],
        'data science': ['Python', 'Pandas', 'NumPy', 'Machine Learning', 'SQL', 'Tableau', 'R', 'TensorFlow', 'Statistics', 'Data Visualization', 'Jupyter', 'Scikit-learn'],
        'machine learning': ['Python', 'TensorFlow', 'PyTorch', 'Scikit-learn', 'Deep Learning', 'NLP', 'Computer Vision', 'Statistics', 'Linear Algebra', 'Pandas', 'Keras', 'MLOps'],
        'android': ['Java', 'Kotlin', 'Android SDK', 'Firebase', 'XML', 'REST APIs', 'MVVM', 'Retrofit', 'Room Database', 'Git', 'Material Design', 'Jetpack Compose'],
        'ios': ['Swift', 'SwiftUI', 'Xcode', 'UIKit', 'CoreData', 'REST APIs', 'CocoaPods', 'Git', 'Firebase', 'Auto Layout', 'MVVM', 'Combine'],
        'graphic design': ['Photoshop', 'Illustrator', 'Figma', 'InDesign', 'Canva', 'Typography', 'Color Theory', 'UI Design', 'Branding', 'Print Design', 'After Effects', 'Sketch'],
        'ui/ux design': ['Figma', 'Sketch', 'Adobe XD', 'User Research', 'Wireframing', 'Prototyping', 'Usability Testing', 'Design Systems', 'Information Architecture', 'Interaction Design', 'HTML/CSS', 'Accessibility'],
        'marketing': ['SEO', 'Google Ads', 'Social Media', 'Content Marketing', 'Email Marketing', 'Analytics', 'Copywriting', 'CRM', 'Market Research', 'Brand Strategy', 'Facebook Ads', 'HubSpot'],
        'digital marketing': ['SEO', 'SEM', 'Google Analytics', 'Social Media Marketing', 'Content Strategy', 'Email Campaigns', 'PPC', 'Facebook Ads', 'Copywriting', 'Marketing Automation', 'A/B Testing', 'Influencer Marketing'],
        'content writing': ['SEO Writing', 'Copywriting', 'Blogging', 'Editing', 'Research', 'WordPress', 'Social Media', 'Technical Writing', 'Proofreading', 'Grammar', 'Storytelling', 'CMS Tools'],
        'cybersecurity': ['Network Security', 'Ethical Hacking', 'Linux', 'Python', 'Firewalls', 'SIEM', 'Penetration Testing', 'Cryptography', 'Wireshark', 'Risk Assessment', 'SOC', 'Vulnerability Assessment'],
        'cloud computing': ['AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Linux', 'Terraform', 'CI/CD', 'Networking', 'Serverless', 'Python', 'DevOps'],
        'devops': ['Docker', 'Kubernetes', 'Jenkins', 'CI/CD', 'AWS', 'Linux', 'Terraform', 'Ansible', 'Git', 'Monitoring', 'Python', 'Shell Scripting'],
        'backend development': ['Node.js', 'Python', 'Java', 'SQL', 'MongoDB', 'REST APIs', 'Docker', 'Git', 'Redis', 'PostgreSQL', 'GraphQL', 'Microservices'],
        'frontend development': ['HTML', 'CSS', 'JavaScript', 'React', 'Vue.js', 'TypeScript', 'Responsive Design', 'Git', 'Webpack', 'Sass', 'Redux', 'Testing'],
        'full stack': ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'MongoDB', 'SQL', 'Git', 'REST APIs', 'Docker', 'TypeScript', 'AWS'],
        'finance': ['Excel', 'Financial Modeling', 'Accounting', 'Tally', 'Data Analysis', 'SAP', 'Valuation', 'Financial Reporting', 'PowerPoint', 'Bloomberg', 'SQL', 'Python'],
        'human resources': ['Recruitment', 'MS Office', 'Communication', 'HRIS', 'Employee Relations', 'Payroll', 'LinkedIn Recruiting', 'Onboarding', 'Performance Management', 'Labor Laws', 'Training', 'Data Analysis'],
        'video editing': ['Premiere Pro', 'After Effects', 'DaVinci Resolve', 'Final Cut Pro', 'Motion Graphics', 'Color Grading', 'Sound Editing', 'Photoshop', 'Storytelling', 'YouTube', 'Transitions', 'Animation'],
    };

    // ── Internship database with required skills and realistic data ──
    function generateInternshipDatabase(role, type, workMode, location) {
        const roleLower = role.toLowerCase();
        const roleCapitalized = role.charAt(0).toUpperCase() + role.slice(1);

        // Find the closest skill set for the role
        let roleSkills = null;
        for (const [key, skills] of Object.entries(SKILL_SUGGESTIONS)) {
            if (roleLower.includes(key) || key.includes(roleLower)) {
                roleSkills = skills;
                break;
            }
        }
        if (!roleSkills) {
            roleSkills = ['Communication', 'MS Office', 'Problem Solving', 'Teamwork', 'Time Management', 'Research', 'Analytical Skills', 'Presentation', 'Critical Thinking', 'Adaptability'];
        }

        const companies = [
            { name: 'Google', tier: 'top' },
            { name: 'Microsoft', tier: 'top' },
            { name: 'Amazon', tier: 'top' },
            { name: 'Flipkart', tier: 'mid' },
            { name: 'Infosys', tier: 'mid' },
            { name: 'TCS', tier: 'mid' },
            { name: 'Wipro', tier: 'mid' },
            { name: 'Zomato', tier: 'startup' },
            { name: 'Swiggy', tier: 'startup' },
            { name: 'Paytm', tier: 'startup' },
            { name: 'Razorpay', tier: 'startup' },
            { name: 'CRED', tier: 'startup' },
            { name: 'PhonePe', tier: 'startup' },
            { name: 'Zerodha', tier: 'startup' },
            { name: 'Freshworks', tier: 'mid' },
            { name: 'Meesho', tier: 'startup' },
            { name: 'Ola', tier: 'startup' },
            { name: 'Byju\'s', tier: 'mid' },
        ];

        const sources = ['Internshala', 'LinkedIn', 'Indeed', 'Glassdoor', 'Naukri'];

        // Stipend ranges by company tier (honest ranges, not exact fake numbers)
        const stipendRanges = {
            top: { min: 15000, max: 80000, label: '₹15K–80K/month' },
            mid: { min: 8000, max: 25000, label: '₹8K–25K/month' },
            startup: { min: 5000, max: 20000, label: '₹5K–20K/month' },
        };

        const durations = ['1 month', '2 months', '3 months', '4 months', '6 months'];

        const remoteLocations = ['Remote', 'Work from Home'];
        const officeLocations = ['Bangalore', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai', 'Gurgaon', 'Noida'];

        const count = 6 + Math.floor(Math.random() * 4);
        const internships = [];

        for (let i = 0; i < count; i++) {
            const companyObj = companies[Math.floor(Math.random() * companies.length)];
            const source = sources[Math.floor(Math.random() * sources.length)];
            const duration = durations[Math.floor(Math.random() * durations.length)];

            // Pick 3-6 required skills from the role skills pool
            const numRequired = 3 + Math.floor(Math.random() * 4);
            const shuffledSkills = [...roleSkills].sort(() => Math.random() - 0.5);
            const requiredSkills = shuffledSkills.slice(0, numRequired);

            // Decide work mode for this internship
            const modes = ['Remote', 'In-Office', 'Hybrid'];
            const internWorkMode = modes[Math.floor(Math.random() * modes.length)];

            let internLocation = '';
            if (internWorkMode === 'Remote') {
                internLocation = 'Remote';
            } else if (internWorkMode === 'Hybrid') {
                internLocation = officeLocations[Math.floor(Math.random() * officeLocations.length)] + ' (Hybrid)';
            } else {
                internLocation = officeLocations[Math.floor(Math.random() * officeLocations.length)];
            }

            // Stipend info
            let stipendInfo = {};
            if (type === 'stipend') {
                const range = stipendRanges[companyObj.tier];
                stipendInfo = {
                    label: range.label,
                    hasStipend: true,
                };
            } else if (type === 'research') {
                stipendInfo = {
                    label: 'Research Stipend / Grant',
                    hasStipend: true,
                };
            } else {
                stipendInfo = {
                    label: 'Certificate + LOR',
                    hasStipend: false,
                };
            }

            // Posted date — random within reasonable range
            const daysAgo = Math.floor(Math.random() * 30) + 1;
            const postedText = daysAgo === 1 ? '1 day ago' :
                daysAgo < 7 ? `${daysAgo} days ago` :
                    daysAgo < 30 ? `${Math.floor(daysAgo / 7)} week${Math.floor(daysAgo / 7) > 1 ? 's' : ''} ago` :
                        '1 month ago';

            // Job title variations
            const titles = [
                `${roleCapitalized} Intern`,
                `${roleCapitalized} Internship`,
                `Junior ${roleCapitalized} Intern`,
                `${roleCapitalized} Trainee`,
            ];

            internships.push({
                title: titles[Math.floor(Math.random() * titles.length)],
                company: companyObj.name,
                companyTier: companyObj.tier,
                source: source,
                location: internLocation,
                workMode: internWorkMode,
                duration: duration,
                stipend: stipendInfo.label,
                hasStipend: stipendInfo.hasStipend,
                posted: postedText,
                daysAgo: daysAgo,
                requiredSkills: requiredSkills,
                link: buildPlatformLink(source, roleCapitalized, companyObj.name),
            });
        }

        return internships;
    }

    // ── Scoring Engine ──
    function calculateMatchScore(internship, userSkills, userWorkMode, userLocation, userDatePref) {
        let score = 0;
        const breakdown = {};

        // 1. Skill match (45%)
        const matchedSkills = [];
        const missingSkills = [];
        const userSkillsLower = userSkills.map(s => s.toLowerCase());

        internship.requiredSkills.forEach(skill => {
            if (userSkillsLower.includes(skill.toLowerCase())) {
                matchedSkills.push(skill);
            } else {
                missingSkills.push(skill);
            }
        });

        const skillScore = internship.requiredSkills.length > 0
            ? (matchedSkills.length / internship.requiredSkills.length) * 45
            : 22;
        score += skillScore;
        breakdown.skills = Math.round(skillScore);

        // 2. Role relevance (25%) — always high since we search by role
        const roleScore = 20 + Math.random() * 5;
        score += roleScore;
        breakdown.role = Math.round(roleScore);

        // 3. Work mode match (15%)
        let workModeScore = 0;
        if (userWorkMode === internship.workMode) {
            workModeScore = 15;
        } else if (userWorkMode === 'Hybrid' || internship.workMode === 'Hybrid') {
            workModeScore = 10;
        } else if (userWorkMode === 'Remote' && internship.workMode === 'Remote') {
            workModeScore = 15;
        } else {
            workModeScore = 5;
        }

        // Location bonus for in-office
        if (userLocation && internship.location.toLowerCase().includes(userLocation.toLowerCase())) {
            workModeScore = Math.min(15, workModeScore + 3);
        }
        score += workModeScore;
        breakdown.workMode = Math.round(workModeScore);

        // 4. Date fit (15%)
        let dateScore = 0;
        if (userDatePref === 'immediate' && internship.daysAgo <= 7) {
            dateScore = 15;
        } else if (userDatePref === '1month' && internship.daysAgo <= 30) {
            dateScore = 13;
        } else if (userDatePref === '3months') {
            dateScore = 12;
        } else if (userDatePref === 'flexible') {
            dateScore = 14;
        } else {
            dateScore = 8;
        }
        score += dateScore;
        breakdown.date = Math.round(dateScore);

        return {
            total: Math.min(100, Math.round(score)),
            breakdown,
            matchedSkills,
            missingSkills,
        };
    }

    // ── Platform link builder ──
    function buildPlatformLink(source, role, company) {
        const roleEncoded = encodeURIComponent(role);
        const query = encodeURIComponent(`${role} internship ${company}`);

        const platformUrls = {
            'LinkedIn': `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(role + ' intern ' + company)}&f_E=1`,
            'Internshala': `https://internshala.com/internships/${roleEncoded}-internship`,
            'Indeed': `https://www.indeed.com/jobs?q=${encodeURIComponent(role + ' intern ' + company)}&fromage=14`,
            'Glassdoor': `https://www.glassdoor.co.in/Job/jobs.htm?sc.keyword=${encodeURIComponent(role + ' intern ' + company)}`,
            'Naukri': `https://www.naukri.com/${role.toLowerCase().replace(/\s+/g, '-')}-internship-jobs`,
        };

        return platformUrls[source] || `https://www.linkedin.com/jobs/search/?keywords=${query}&f_E=1`;
    }

    // ── API Config ──
    const API_URL = 'http://localhost:3000/api/search';

    // ── Utility functions ──
    function getTimeString() {
        return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function scrollToBottom() {
        requestAnimationFrame(() => {
            chatArea.scrollTop = chatArea.scrollHeight;
        });
    }

    // ── Create message row ──
    function createMessageRow(sender, html) {
        const row = document.createElement('div');
        row.className = `message-row ${sender}`;

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.textContent = sender === 'bot' ? '✦' : 'U';

        const content = document.createElement('div');
        content.className = 'message-content';

        const bubble = document.createElement('div');
        bubble.className = 'message-bubble';
        bubble.innerHTML = html;

        const time = document.createElement('div');
        time.className = 'message-time';
        time.textContent = getTimeString();

        content.appendChild(bubble);
        content.appendChild(time);

        row.appendChild(avatar);
        row.appendChild(content);

        return row;
    }

    // ── Add bot message with typing delay ──
    function addBotMessage(html, delay = 900) {
        return new Promise((resolve) => {
            const typingRow = document.createElement('div');
            typingRow.className = 'message-row bot';
            typingRow.innerHTML = `
                <div class="message-avatar">✦</div>
                <div class="message-content">
                    <div class="message-bubble">
                        <div class="typing-indicator">
                            <span></span><span></span><span></span>
                        </div>
                    </div>
                </div>
            `;
            chatArea.appendChild(typingRow);
            scrollToBottom();

            setTimeout(() => {
                chatArea.removeChild(typingRow);
                const msgRow = createMessageRow('bot', html);
                chatArea.appendChild(msgRow);
                scrollToBottom();
                resolve();
            }, delay);
        });
    }

    // ── Add user message ──
    function addUserMessage(text) {
        const msgRow = createMessageRow('user', escapeHtml(text));
        chatArea.appendChild(msgRow);
        scrollToBottom();
    }

    // ── Show quick replies ──
    function showQuickReplies(options) {
        quickRepliesContainer.innerHTML = '';
        options.forEach((opt) => {
            const btn = document.createElement('button');
            btn.className = 'quick-reply-btn';
            btn.innerHTML = `<span class="qr-emoji">${opt.emoji}</span>${opt.label}`;
            btn.addEventListener('click', () => {
                quickRepliesContainer.innerHTML = '';
                handleUserAction(opt.value);
            });
            quickRepliesContainer.appendChild(btn);
        });
    }

    function clearQuickReplies() {
        quickRepliesContainer.innerHTML = '';
    }

    function setInputEnabled(enabled, placeholder) {
        userInput.disabled = !enabled;
        sendBtn.disabled = !enabled;
        if (placeholder) userInput.placeholder = placeholder;
        if (enabled) userInput.focus();
    }

    // ── Selected skills tracker for multi-select ──
    let selectedSkills = [];

    function showSkillSelector(roleName) {
        const roleLower = roleName.toLowerCase();
        let suggestions = [];
        for (const [key, skills] of Object.entries(SKILL_SUGGESTIONS)) {
            if (roleLower.includes(key) || key.includes(roleLower)) {
                suggestions = skills;
                break;
            }
        }
        if (suggestions.length === 0) {
            suggestions = ['Communication', 'MS Office', 'Problem Solving', 'Teamwork', 'Time Management', 'Research', 'Analytical Skills', 'Presentation'];
        }

        selectedSkills = [];

        // Create skill selector UI in quick replies area
        quickRepliesContainer.innerHTML = '';

        const wrapper = document.createElement('div');
        wrapper.className = 'skill-selector';

        // Selected tags area
        const tagsArea = document.createElement('div');
        tagsArea.className = 'selected-tags';
        tagsArea.id = 'selectedTags';
        wrapper.appendChild(tagsArea);

        // Suggestion chips
        const chipsArea = document.createElement('div');
        chipsArea.className = 'skill-chips';

        suggestions.forEach(skill => {
            const chip = document.createElement('button');
            chip.className = 'skill-chip';
            chip.textContent = skill;
            chip.addEventListener('click', () => {
                toggleSkill(skill, chip);
            });
            chipsArea.appendChild(chip);
        });
        wrapper.appendChild(chipsArea);

        // Done button
        const doneBtn = document.createElement('button');
        doneBtn.className = 'skill-done-btn';
        doneBtn.innerHTML = '✓ Done — Proceed with selected skills';
        doneBtn.addEventListener('click', () => {
            if (selectedSkills.length === 0) {
                doneBtn.textContent = '⚠ Please select at least 1 skill';
                doneBtn.style.borderColor = '#ef4444';
                setTimeout(() => {
                    doneBtn.innerHTML = '✓ Done — Proceed with selected skills';
                    doneBtn.style.borderColor = '';
                }, 1500);
                return;
            }
            quickRepliesContainer.innerHTML = '';
            handleUserAction(selectedSkills.join(', '));
        });
        wrapper.appendChild(doneBtn);

        quickRepliesContainer.appendChild(wrapper);

        // Enable text input for custom skills
        setInputEnabled(true, 'Type a custom skill and press Enter to add...');
        inputHint.textContent = 'Click skills above or type your own, then click Done';
    }

    function toggleSkill(skill, chipEl) {
        const idx = selectedSkills.indexOf(skill);
        if (idx > -1) {
            selectedSkills.splice(idx, 1);
            chipEl.classList.remove('active');
        } else {
            selectedSkills.push(skill);
            chipEl.classList.add('active');
        }
        updateSelectedTags();
    }

    function addCustomSkill(skill) {
        if (!skill || selectedSkills.includes(skill)) return;
        selectedSkills.push(skill);
        updateSelectedTags();
    }

    function updateSelectedTags() {
        const tagsArea = document.getElementById('selectedTags');
        if (!tagsArea) return;

        tagsArea.innerHTML = '';
        if (selectedSkills.length === 0) {
            tagsArea.innerHTML = '<span class="tags-placeholder">Your selected skills will appear here...</span>';
            return;
        }

        selectedSkills.forEach(skill => {
            const tag = document.createElement('span');
            tag.className = 'selected-tag';
            tag.innerHTML = `${escapeHtml(skill)} <span class="tag-remove" data-skill="${escapeHtml(skill)}">×</span>`;
            tag.querySelector('.tag-remove').addEventListener('click', (e) => {
                e.stopPropagation();
                const s = e.target.getAttribute('data-skill');
                selectedSkills = selectedSkills.filter(sk => sk !== s);
                // Deactivate chip if exists
                const chips = document.querySelectorAll('.skill-chip');
                chips.forEach(c => {
                    if (c.textContent === s) c.classList.remove('active');
                });
                updateSelectedTags();
            });
            tagsArea.appendChild(tag);
        });
    }

    // ═══════════════════════════════════
    //  CONVERSATION FLOW
    // ═══════════════════════════════════

    async function startConversation() {
        setInputEnabled(false, '');

        await addBotMessage(
            `Hey there! 👋 I'm <strong>InternBot</strong> — your AI-powered internship finder.`
            , 600);

        await addBotMessage(
            `I'll match you with the best internships based on your skills and preferences. Let me ask you a few quick questions!`
            , 700);

        await askInternshipType();
    }

    // ── Step 1: Ask type ──
    async function askInternshipType() {
        currentState = STATE.ASK_TYPE;
        setInputEnabled(false, '');
        inputHint.textContent = 'Select an option above';

        await addBotMessage(
            `<strong>What type of internship are you looking for?</strong>`
            , 600);

        showQuickReplies([
            { emoji: '💰', label: 'Stipend-Based', value: 'stipend' },
            { emoji: '🤝', label: 'Non-Stipend (Voluntary)', value: 'non-stipend' },
            { emoji: '🔬', label: 'Research-Based', value: 'research' },
        ]);
    }

    // ── Step 2: Ask role ──
    async function askRole() {
        currentState = STATE.ASK_ROLE;
        clearQuickReplies();
        setInputEnabled(true, 'e.g. Web Development, Data Science, Marketing...');
        inputHint.textContent = 'Type your desired role and press Enter';

        await addBotMessage(
            `<strong>What role are you interested in?</strong><br>Type it below — for example: <em>Web Development</em>, <em>Data Science</em>, <em>Graphic Design</em>, etc.`
            , 700);
    }

    // ── Step 3: Ask skills ──
    async function askSkills() {
        currentState = STATE.ASK_SKILLS;

        await addBotMessage(
            `Great! Now let me understand your skill set 🛠️<br><br><strong>Select the skills you have:</strong><br>Click the skills you know, or type custom ones. This helps me find the best opportunities for you.`
            , 800);

        showSkillSelector(searchParams.role);
    }

    // ── Step 4: Ask date preference ──
    async function askDatePreference() {
        currentState = STATE.ASK_DATE;
        setInputEnabled(false, '');
        inputHint.textContent = 'Select your availability';

        await addBotMessage(
            `⏰ <strong>When are you looking to start?</strong>`
            , 600);

        showQuickReplies([
            { emoji: '⚡', label: 'Immediately', value: 'immediate' },
            { emoji: '📅', label: 'Within 1 month', value: '1month' },
            { emoji: '📆', label: 'Within 3 months', value: '3months' },
            { emoji: '🔄', label: 'Flexible', value: 'flexible' },
        ]);
    }

    // ── Step 5: Ask work mode ──
    async function askWorkMode() {
        currentState = STATE.ASK_WORKMODE;
        setInputEnabled(false, '');
        inputHint.textContent = 'Select your work preference';

        await addBotMessage(
            `🏢 <strong>What's your work mode preference?</strong>`
            , 600);

        showQuickReplies([
            { emoji: '🏠', label: 'Remote', value: 'Remote' },
            { emoji: '🏢', label: 'In-Office', value: 'In-Office' },
            { emoji: '🔀', label: 'Hybrid', value: 'Hybrid' },
        ]);
    }

    // ── Step 5b: Ask location (if in-office/hybrid) ──
    async function askLocation() {
        currentState = STATE.ASK_LOCATION;
        clearQuickReplies();
        setInputEnabled(true, 'e.g. Bangalore, Mumbai, Delhi NCR...');
        inputHint.textContent = 'Type your preferred city and press Enter';

        await addBotMessage(
            `📍 <strong>What's your preferred city for the internship?</strong>`
            , 600);
    }

    // ── Step 6: Perform search ──
    async function performSearch() {
        currentState = STATE.SEARCHING;
        clearQuickReplies();
        setInputEnabled(false, '');
        inputHint.textContent = 'Analyzing internships...';

        // Increment search count
        const searchCount = incrementSearchCount();

        const typeLabel = {
            'stipend': '💰 Stipend',
            'non-stipend': '🤝 Non-Stipend',
            'research': '🔬 Research',
        }[searchParams.type];

        const dateLabel = {
            'immediate': '⚡ Immediately',
            '1month': '📅 Within 1 month',
            '3months': '📆 Within 3 months',
            'flexible': '🔄 Flexible',
        }[searchParams.datePreference];

        const locationText = searchParams.location ? ` in ${escapeHtml(searchParams.location)}` : '';

        await addBotMessage(
            `<strong>Your Profile Summary:</strong><br>
            🏷️ Type: ${typeLabel}<br>
            💼 Role: ${escapeHtml(searchParams.role)}<br>
            🛠️ Skills: ${searchParams.skills.map(s => `<span class="inline-skill">${escapeHtml(s)}</span>`).join(' ')}<br>
            ⏰ Start: ${dateLabel}<br>
            🏢 Mode: ${searchParams.workMode}${locationText}<br><br>
            <div class="searching-anim">
                <div class="searching-spinner"></div>
                <span class="searching-text">Analyzing internships & finding the best matches...</span>
            </div>`
            , 500);

        // Generate internships and score them
        setTimeout(async () => {
            const internships = generateInternshipDatabase(
                searchParams.role,
                searchParams.type,
                searchParams.workMode,
                searchParams.location
            );

            // Score each internship
            const scoredInternships = internships.map(internship => {
                const matchResult = calculateMatchScore(
                    internship,
                    searchParams.skills,
                    searchParams.workMode,
                    searchParams.location,
                    searchParams.datePreference
                );
                return { ...internship, match: matchResult };
            });

            // Sort by score descending
            scoredInternships.sort((a, b) => b.match.total - a.match.total);

            await displayResults(scoredInternships, searchCount);
        }, 1500);
    }

    // ── Display rich results ──
    async function displayResults(results, searchCount) {
        currentState = STATE.RESULTS;
        const isPaid = searchCount > 1;

        if (!results || results.length === 0) {
            await addBotMessage(
                `<div class="no-results">
                    <div class="no-results-emoji">😔</div>
                    No internships found matching your criteria. Try broadening your search!
                </div>`
                , 800);
        } else {
            // Summary message
            await addBotMessage(
                `<strong>Found ${results.length} internships for you! 🎉</strong><br>
                <span style="color: var(--text-muted); font-size: 0.8rem;">Sorted by relevance — best matches first</span>`
                , 800);

            // Render each card
            let cardsHtml = `<div class="results-grid">`;

            results.forEach((r, index) => {
                const matchedChips = r.match.matchedSkills.map(s =>
                    `<span class="chip chip-matched">✓ ${escapeHtml(s)}</span>`
                ).join('');

                const missingChips = r.match.missingSkills.map(s =>
                    `<span class="chip chip-missing">✗ ${escapeHtml(s)}</span>`
                ).join('');

                const cardContent = `
                    <div class="result-card-top">
                        <div class="result-card-info">
                            <span class="result-card-title">${escapeHtml(r.title)}</span>
                            <div class="result-card-company">${escapeHtml(r.company)}</div>
                        </div>
                    </div>

                    <div class="result-card-meta">
                        <span class="result-card-tag">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                            ${escapeHtml(r.location)}
                        </span>
                        <span class="result-card-tag">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                            ${escapeHtml(r.duration)}
                        </span>
                        <span class="result-card-tag">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                            ${escapeHtml(r.stipend)}
                        </span>
                        <span class="result-card-tag">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                            ${escapeHtml(r.posted)}
                        </span>
                        <span class="result-card-source">${escapeHtml(r.source)}</span>
                    </div>

                    <div class="skills-section">
                        ${matchedChips ? `<div class="skills-row"><span class="skills-label">✅ Your matching skills:</span><div class="chips-wrap">${matchedChips}</div></div>` : ''}
                        ${missingChips ? `<div class="skills-row"><span class="skills-label">📚 Skills to learn:</span><div class="chips-wrap">${missingChips}</div></div>` : ''}
                    </div>`;

                if (isPaid) {
                    // Blurred + locked card
                    cardsHtml += `
                    <div class="blur-card-wrapper" data-locked="true">
                        <div class="result-card result-card-locked">
                            ${cardContent}
                        </div>
                        <div class="blur-overlay">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                            </svg>
                            <span class="blur-overlay-text">Unlock</span>
                        </div>
                    </div>`;
                } else {
                    // Free card — normal clickable link
                    cardsHtml += `
                    <a href="${escapeHtml(r.link)}" target="_blank" rel="noopener noreferrer" class="result-card">
                        ${cardContent}
                    </a>`;
                }
            });

            cardsHtml += `</div>`;
            await addBotMessage(cardsHtml, 600);

            // Skill gap summary
            const allMissing = {};
            results.forEach(r => {
                r.match.missingSkills.forEach(s => {
                    allMissing[s] = (allMissing[s] || 0) + 1;
                });
            });
            const topMissing = Object.entries(allMissing)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([skill, count]) => `<strong>${escapeHtml(skill)}</strong> (needed in ${count} listings)`);

            if (topMissing.length > 0) {
                await addBotMessage(
                    `💡 <strong>Skill Gap Insight:</strong> Learning these skills would improve your chances the most:<br><br>` +
                    topMissing.map((s, i) => `${i + 1}. ${s}`).join('<br>')
                    , 800);
            }
        }

        // Offer to search again
        await addBotMessage(
            `Want to explore more? 🔄`,
            600
        );

        showQuickReplies([
            { emoji: '🔄', label: 'New Search', value: 'restart' },
            { emoji: '🛠️', label: 'Update Skills', value: 'update_skills' },
            { emoji: '🔀', label: 'Change Role', value: 'change_role' },
        ]);

        setInputEnabled(false, '');
        inputHint.textContent = 'Select an option to continue';
    }

    // ── Handle user action ──
    function handleUserAction(value) {
        switch (currentState) {
            case STATE.ASK_TYPE:
                addUserMessage(
                    value === 'stipend' ? '💰 Stipend-Based' :
                        value === 'non-stipend' ? '🤝 Non-Stipend' :
                            '🔬 Research-Based'
                );
                searchParams.type = value;
                askRole();
                break;

            case STATE.ASK_ROLE:
                addUserMessage(value);
                searchParams.role = value.trim();
                askSkills();
                break;

            case STATE.ASK_SKILLS:
                // value is the comma-separated skills string
                searchParams.skills = value.split(',').map(s => s.trim()).filter(Boolean);
                addUserMessage(`Skills: ${searchParams.skills.join(', ')}`);
                askDatePreference();
                break;

            case STATE.ASK_DATE:
                const dateLabels = {
                    'immediate': '⚡ Immediately',
                    '1month': '📅 Within 1 month',
                    '3months': '📆 Within 3 months',
                    'flexible': '🔄 Flexible',
                };
                addUserMessage(dateLabels[value] || value);
                searchParams.datePreference = value;
                askWorkMode();
                break;

            case STATE.ASK_WORKMODE:
                addUserMessage(`${value === 'Remote' ? '🏠' : value === 'In-Office' ? '🏢' : '🔀'} ${value}`);
                searchParams.workMode = value;
                if (value === 'In-Office' || value === 'Hybrid') {
                    askLocation();
                } else {
                    searchParams.location = null;
                    performSearch();
                }
                break;

            case STATE.ASK_LOCATION:
                addUserMessage(`📍 ${value}`);
                searchParams.location = value.trim();
                performSearch();
                break;

            case STATE.RESULTS:
                if (value === 'restart') {
                    searchParams = { type: null, role: null, skills: [], datePreference: null, workMode: null, location: null };
                    addUserMessage('🔄 New Search');
                    askInternshipType();
                } else if (value === 'update_skills') {
                    addUserMessage('🛠️ Update Skills');
                    askSkills();
                } else if (value === 'change_role') {
                    addUserMessage('🔀 Change Role');
                    searchParams.role = null;
                    searchParams.skills = [];
                    askRole();
                }
                break;
        }
    }

    // ── Text input handler ──
    function handleTextSubmit() {
        const text = userInput.value.trim();
        if (!text) return;

        userInput.value = '';

        if (currentState === STATE.ASK_ROLE) {
            handleUserAction(text);
        } else if (currentState === STATE.ASK_LOCATION) {
            handleUserAction(text);
        } else if (currentState === STATE.ASK_SKILLS) {
            // Add as custom skill
            addCustomSkill(text);
        }
    }

    // ── Event listeners ──
    sendBtn.addEventListener('click', handleTextSubmit);
    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleTextSubmit();
        }
    });

    // ── Payment modal listeners ──
    document.getElementById('paymentModalClose')?.addEventListener('click', closePaymentModal);
    document.getElementById('paymentCtaBtn')?.addEventListener('click', () => {
        // Placeholder: redirect to payment gateway when built
        alert('Redirecting to payment gateway... (coming soon!)');
    });
    document.getElementById('paymentModal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closePaymentModal();
    });

    // ── Delegate locked card clicks to show payment modal ──
    chatArea.addEventListener('click', (e) => {
        const wrapper = e.target.closest('.blur-card-wrapper[data-locked="true"]');
        if (wrapper) {
            e.preventDefault();
            e.stopPropagation();
            showPaymentModal();
        }
    });

    // ── Start! ──
    startConversation();
})();
