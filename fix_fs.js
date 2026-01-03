
const fs = require('fs');
const path = require('path');

const root = __dirname;
const publicDir = path.join(root, 'public');
const publicBibles = path.join(publicDir, 'bibles');
const sourceBibles = path.join(root, 'bibles');

console.log('Starting FS Fix...');

if (!fs.existsSync(publicDir)) {
    console.log('Creating public dir...');
    fs.mkdirSync(publicDir);
}

if (!fs.existsSync(publicBibles)) {
    console.log('Creating public/bibles dir...');
    fs.mkdirSync(publicBibles);
}

if (fs.existsSync(sourceBibles)) {
    console.log('Copying bibles...');
    const files = fs.readdirSync(sourceBibles);
    files.forEach(file => {
        const src = path.join(sourceBibles, file);
        const dest = path.join(publicBibles, file);
        if (fs.lstatSync(src).isFile()) {
            fs.copyFileSync(src, dest);
            console.log(`Copied ${file}`);
        }
    });
} else {
    console.log('Source bibles dir not found!');
}

console.log('FS Fix Complete.');
