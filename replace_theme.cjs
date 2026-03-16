const fs = require('fs');
const path = require('path');

const dir = 'c:/Users/Barat/Downloads/CommunityLink Responsive Frontend (2)/src';

const replacements = [
    // Landing Page Hex Colors
    { from: /#4F84F6/gi, to: '#F97316' }, // orange-500
    { from: /#3B72E6/gi, to: '#EA580C' }, // orange-600
    { from: /blue-500\/20/g, to: 'orange-500/20' },
    { from: /blue-500\/25/g, to: 'orange-500/25' },
    { from: /blue-100\/50/g, to: 'orange-100/50' },
    { from: /indigo-50\/60/g, to: 'rose-50/60' },

    // Tailwind Class Replacements
    { from: /blue-600/g, to: 'orange-500' },
    { from: /blue-500/g, to: 'orange-400' },
    { from: /blue-700/g, to: 'orange-600' },
    { from: /indigo-600/g, to: 'rose-500' },
    { from: /indigo-700/g, to: 'rose-600' },
    { from: /indigo-500/g, to: 'rose-400' },
    { from: /blue-50/g, to: 'orange-50' },
    { from: /blue-100/g, to: 'orange-100' },
    { from: /blue-200/g, to: 'orange-200' },
    { from: /indigo-50/g, to: 'rose-50' },
    { from: /indigo-100/g, to: 'rose-100' },
    { from: /purple-600/g, to: 'amber-500' },
    { from: /purple-700/g, to: 'amber-600' },
    { from: /purple-100/g, to: 'amber-100' },
    { from: /purple-500/g, to: 'amber-400' },
    { from: /purple-50/g, to: 'amber-50' },
];

function walk(directory) {
    const files = fs.readdirSync(directory);
    for (const file of files) {
        const fullPath = path.join(directory, file);
        if (fs.statSync(fullPath).isDirectory()) {
            walk(fullPath);
        } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let changed = false;
            for (const rep of replacements) {
                if (content.match(rep.from)) {
                    content = content.replace(rep.from, rep.to);
                    changed = true;
                }
            }
            if (changed) {
                fs.writeFileSync(fullPath, content);
                console.log(`Updated ${fullPath}`);
            }
        }
    }
}

walk(dir);
console.log("Theme replacement complete!");
