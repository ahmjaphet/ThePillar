const fs = require('fs');
const path = require('path');

const data = JSON.parse(fs.readFileSync('kjv_strongs_morph.json', 'utf-8'));
const books = new Set();
data.forEach(v => books.add(v.book));

console.log('Books in JSON:', Array.from(books));
