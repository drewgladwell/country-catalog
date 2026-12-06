const path = require('node:path');
const express = require('express');
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const { initialize, db, sessionPool } = require('./db');

const app = express();
const production = process.env.NODE_ENV === 'production';
const secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 32) throw new Error('Set SESSION_SECRET to at least 32 characters.');
if (production) app.set('trust proxy', 1);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', async (req, res) => {
    await db.raw('SELECT 1');
    res.sendStatus(200);
});
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));
app.use(session({
    name: 'catalog.sid',
    store: new PgStore({ pool: sessionPool, createTableIfMissing: true }),
    secret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: production, maxAge: 8 * 60 * 60 * 1000 }
}));
app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.locals.loggedIn = Boolean(req.session.loggedIn);
    res.locals.csrfToken = req.session.csrfToken;
    next();
});

app.use(require('./routes/auth'));
app.use(require('./routes/countries'));
app.use((req, res) => res.status(404).send('Page not found.'));
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.status >= 400 && err.status < 500) return res.sendStatus(err.status);
    console.error(err);
    res.status(500).send('Something went wrong. Please try again.');
});

initialize().then(() => {
    const port = process.env.PORT || 3000;
    app.listen(port, '0.0.0.0', () => console.log(`Country Catalog listening on port ${port}`));
}).catch(async error => {
    console.error(error.message);
    await Promise.allSettled([db.destroy(), sessionPool.end()]);
    process.exitCode = 1;
});
