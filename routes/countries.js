const router = require('express').Router();
const { db } = require('../db');
const { requireLogin, checkCsrf } = require('./auth');

const maxInteger = 2147483647;
const textFields = [
    ['country_name', 'Country name', 30],
    ['popular_site', 'Popular site', 50],
    ['capital', 'Capital', 30]
];

function validateCountry(body = {}) {
    const country = {};
    const errors = [];
    for (const [field, label, limit] of textFields) {
        const value = typeof body[field] === 'string' ? body[field].trim() : '';
        country[field] = value;
        if (!value || [...value].length > limit || value.includes('\0')) {
            errors.push(`${label} must contain 1 to ${limit} characters.`);
        }
    }

    const population = body.population;
    country.population = typeof population === 'string' || typeof population === 'number' ? String(population) : '';
    if (!/^\d+$/.test(country.population) || Number(country.population) > maxInteger) {
        errors.push('Population must be a whole number from 0 to 2,147,483,647.');
    }

    const visited = body.visited;
    country.visited = visited == null || visited === '' ? null : visited;
    if (![null, 'Y', 'N'].includes(country.visited)) {
        errors.push('Visited must be Y, N, or blank.');
    }
    return { country, errors };
}

function renderForm(res, country = {}, errors = []) {
    const editing = Boolean(country.country_id);
    res.render('country-form', {
        country, errors,
        title: editing ? 'Edit country' : 'Add country',
        action: editing ? `/editCountry/${country.country_id}` : '/addCountry'
    });
}

router.param('id', (req, res, next, value) => {
    if (!req.session.loggedIn) return res.redirect('/');
    if (!/^[1-9]\d*$/.test(value) || Number(value) > maxInteger) {
        return res.status(404).send('Country not found.');
    }
    next();
});

router.get('/countries', requireLogin, async (req, res) => {
    const records = await db('country').orderBy('country_id');
    res.render('countries', { records });
});

router.get('/addCountry', requireLogin, (req, res) => renderForm(res));
router.post('/addCountry', requireLogin, checkCsrf, async (req, res) => {
    const { country, errors } = validateCountry(req.body);
    if (errors.length) return renderForm(res.status(422), country, errors);
    await db('country').insert(country);
    res.redirect(303, '/countries');
});

router.get('/editCountry/:id', requireLogin, async (req, res) => {
    const country = await db('country').where('country_id', req.params.id).first();
    if (!country) return res.status(404).send('Country not found.');
    renderForm(res, country);
});

router.post('/editCountry/:id', requireLogin, checkCsrf, async (req, res) => {
    const { country, errors } = validateCountry(req.body);
    if (errors.length) return renderForm(res.status(422), { ...country, country_id: req.params.id }, errors);
    const updated = await db('country').where('country_id', req.params.id).update(country);
    if (!updated) return res.status(404).send('Country not found.');
    res.redirect(303, '/countries');
});

router.post('/deleteCountry/:id', requireLogin, checkCsrf, async (req, res) => {
    const deleted = await db('country').where('country_id', req.params.id).del();
    if (!deleted) return res.status(404).send('Country not found.');
    res.redirect(303, '/countries');
});

module.exports = router;
