import bcrypt from 'bcryptjs';
bcrypt.hash('Pedro2026', 10).then(h => console.log(h));