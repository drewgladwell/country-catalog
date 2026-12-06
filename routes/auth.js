const { randomBytes } = require('node:crypto');
const { promisify } = require('node:util');
const bcrypt = require('bcrypt');
const router = require('express').Router();
const { db } = require('../db');

function requireLogin(req, res, next) {
    if (!req.session.loggedIn) return res.redirect('/');
    next();
}

function checkCsrf(req, res, next) {
    if (!req.session.csrfToken || req.body?.csrfToken !== req.session.csrfToken) {
        return res.status(403).send('This form has expired. Go back and reload the page.');
    }
    next();
}

function home(req, res, error = null, username = '') {
    req.session.csrfToken ||= randomBytes(32).toString('hex');
    res.render('index', { error, username, csrfToken: req.session.csrfToken });
}

router.get('/', (req, res) => home(req, res));

router.post('/login', checkCsrf, async (req, res) => {
    const { username, password } = req.body;
    if (typeof username === 'string' && username.length <= 200 &&
        typeof password === 'string' && Buffer.byteLength(password) <= 72) {
        const account = await db('users').where({ username }).first('password_hash');
        if (account && await bcrypt.compare(password, account.password_hash)) {
            await promisify(req.session.regenerate.bind(req.session))();
            req.session.loggedIn = true;
            req.session.csrfToken = randomBytes(32).toString('hex');
            await promisify(req.session.save.bind(req.session))();
            return res.redirect(303, '/');
        }
    }
    res.status(401);
    home(req, res, 'The username or password is incorrect.', typeof username === 'string' ? username : '');
});

router.post('/logout', requireLogin, checkCsrf, async (req, res) => {
    await promisify(req.session.destroy.bind(req.session))();
    res.clearCookie('catalog.sid');
    res.redirect(303, '/');
});

module.exports = router;
module.exports.requireLogin = requireLogin;
module.exports.checkCsrf = checkCsrf;
