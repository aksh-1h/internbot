/* ============================================
   InternBot v2 — Express Server
   Enhanced with skills, work mode, scoring support
   ============================================ */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ── Search endpoint ──
app.post('/api/search', async (req, res) => {
    const { type, role, skills, datePreference, workMode, location } = req.body;

    if (!type || !role) {
        return res.status(400).json({ error: 'Missing required parameters: type, role' });
    }

    console.log(`\n🔍 Search: type=${type}, role=${role}, skills=${skills?.length || 0}, workMode=${workMode}, location=${location || 'any'}`);

    // Build search query
    const typeKeywords = {
        'stipend': 'paid stipend',
        'non-stipend': 'unpaid voluntary',
        'research': 'research academic',
    };

    const query = `${role} ${typeKeywords[type] || ''} internship`;

    // Try Google Custom Search API
    const apiKey = process.env.GOOGLE_API_KEY;
    const cx = process.env.GOOGLE_CX;

    if (apiKey && apiKey !== 'your_google_api_key_here' && cx && cx !== 'your_custom_search_engine_id_here') {
        try {
            const params = {
                key: apiKey,
                cx: cx,
                q: query,
                num: 10,
            };

            const response = await axios.get('https://www.googleapis.com/customsearch/v1', { params });
            const items = response.data.items || [];

            const results = items.map((item) => ({
                title: item.title || 'Untitled',
                company: extractCompany(item),
                source: extractSource(item.link),
                location: 'See listing',
                workMode: 'See listing',
                duration: 'See listing',
                stipend: type === 'stipend' ? 'Stipend available' : type === 'research' ? 'Research Grant' : 'Certificate',
                posted: 'Recently',
                daysAgo: 1,
                requiredSkills: skills || [],
                link: item.link,
            }));

            console.log(`✅ Found ${results.length} results via Google API`);
            return res.json({ results, source: 'google_api' });
        } catch (err) {
            console.error('⚠️  Google API error:', err.message);
        }
    }

    // Fallback: demo mode
    console.log('ℹ️  Using demo data (no API keys configured)');
    return res.json({ results: [], source: 'demo' });
});

function extractCompany(item) {
    const snippet = item.snippet || '';
    const patterns = [
        /at\s+([A-Z][A-Za-z\s&.]+?)[\s,\-–]/,
        /([A-Z][A-Za-z\s&.]+?)\s+(is hiring|is looking|internship)/,
    ];
    for (const p of patterns) {
        const m = snippet.match(p);
        if (m) return m[1].trim();
    }
    return item.displayLink || 'Company';
}

function extractSource(url) {
    try {
        const hostname = new URL(url).hostname.replace('www.', '');
        const map = {
            'internshala.com': 'Internshala',
            'linkedin.com': 'LinkedIn',
            'indeed.com': 'Indeed',
            'glassdoor.com': 'Glassdoor',
            'naukri.com': 'Naukri',
            'wellfound.com': 'Wellfound',
            'unstop.com': 'Unstop',
        };
        return map[hostname] || hostname;
    } catch {
        return 'Web';
    }
}

// ── Start ──
app.listen(PORT, () => {
    console.log(`\n🤖 InternBot v2 running at http://localhost:${PORT}`);
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey || apiKey === 'your_google_api_key_here') {
        console.log('⚠️  No API keys — running in DEMO mode (client-side data)\n');
    } else {
        console.log('✅ Google Custom Search API configured\n');
    }
});
