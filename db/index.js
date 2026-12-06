const { readFile } = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');
const knex = require('knex');

const connection = process.env.DATABASE_URL || {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'country'
};
const db = knex({ client: 'pg', connection });
const sessionPool = new Pool(typeof connection === 'string' ? { connectionString: connection } : connection);

async function initialize() {
    const schema = await readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    const { CATALOG_USERNAME: username, CATALOG_PASSWORD: password } = process.env;
    if (Boolean(username) !== Boolean(password) ||
        (password && (Buffer.byteLength(password) > 72 || password.length < 12))) {
        throw new Error('Set both catalog credentials and use a password of at least 12 characters and at most 72 bytes.');
    }
    const hash = password ? await bcrypt.hash(password, 12) : null;
    await db.transaction(async trx => {
        await trx.raw('SELECT pg_advisory_xact_lock(403001)');
        await trx.raw(schema);
        if (hash && !await trx('users').where({ username }).first()) {
            await trx('users').insert({ username, password_hash: hash });
        }
        if (!await trx('users').first('username')) {
            throw new Error('Set CATALOG_USERNAME and CATALOG_PASSWORD to create the initial account.');
        }
    });
}

module.exports = { db, sessionPool, initialize };
