
const https = require('https');
const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, 'download_log.txt');
function log(msg) {
    fs.appendFileSync(logFile, msg + '\n');
}

log('Script started');
const url = 'https://raw.githubusercontent.com/kaiserlik/KJV-Bible-JSON/master/KJV.json';
const destDir = path.join(__dirname, 'bibles'); // Use 'bibles' which we know works
const dest = path.join(destDir, 'KJV_strongs.json');

if (!fs.existsSync(destDir)) {
    log(`Creating directory: ${destDir}`);
    fs.mkdirSync(destDir, { recursive: true });
}

log(`Downloading to ${dest}...`);

const file = fs.createWriteStream(dest);
https.get(url, function (response) {
    if (response.statusCode !== 200) {
        log(`Failed to download: Status Code ${response.statusCode}`);
        return;
    }
    response.pipe(file);
    file.on('finish', function () {
        file.close(() => {
            log('Download completed successfully.');
            try {
                const stats = fs.statSync(dest);
                log(`File size: ${stats.size} bytes`);
            } catch (e) { log('Error getting stats: ' + e.message); }
        });
    });
}).on('error', function (err) {
    log(`Error downloading file: ${err.message}`);
});
