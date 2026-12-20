const express = require('express');
const admin = require('firebase-admin');
const { isValidUrl } = require('./utils/urlValidator');
const {
    generateShortCode,
    isValidAlias
} = require('./utils/shortCode.cjs');

const app = express();
const port = process.env.PORT || 3000;

admin.initializeApp({
    credential: admin.credential.applicationDefault()
});

const db = admin.firestore();
const urlsdb = db.collection('urlsdb');
const usersdb = db.collection('usersdb');

app.use(express.static('public'));
app.use(express.json());

app.get('/health', (req, res) => {
    res.json({ status: 'healthy' });
});

app.post('/admin/urls/', async (req, res) => {
    try {
        const { email, password, short_url, url } = req.body;

        if (!isValidUrl(url)) {
            return res.status(400).json({
                statusCode: 400,
                message: 'Invalid URL'
            });
        }

        if (typeof email !== 'string' ||
            !email || email.includes('/') ||
            typeof password !== 'string' || !password) {
            return res.status(400).json({
                statusCode: 400,
                message: 'Email and password are required'
            });
        }

        const snapshot = await usersdb.doc(email).get();
        const user = snapshot.data();

        if (!user || user.email !== email ||
            user.password !== password) {
            return res.status(403).json({
                statusCode: 403,
                message: 'Invalid credentials'
            });
        }

        const customAlias = short_url !== undefined &&
            short_url !== '';

        if (customAlias && !isValidAlias(short_url)) {
            return res.status(400).json({
                statusCode: 400,
                message: 'Invalid custom alias'
            });
        }

        for (let attempt = 0; attempt < 5; attempt++) {
            const code = customAlias
                ? short_url
                : generateShortCode();

            try {
                await urlsdb.doc(code).create({
                    url,
                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                    clicks: 0
                });

                return res.status(201).json({
                    statusCode: 201,
                    message: 'Done',
                    shortCode: code,
                    shortUrl: `/${code}`
                });
            } catch (error) {
                if (error.code !== 6 &&
                    error.code !== 'already-exists') {
                    throw error;
                }

                if (customAlias) {
                    return res.status(409).json({
                        statusCode: 409,
                        message: 'Alias already exists'
                    });
                }
            }
        }

        return res.status(503).json({
            message: 'Unable to generate a unique code'
        });

    } catch (error) {
        console.error('URL creation failed:', error.code);

        return res.status(500).json({
            statusCode: 500,
            message: 'Internal server error'
        });
    }
});

app.get('/:short_url', async (req, res) => {
    try {
        const code = req.params.short_url;

        if (!isValidAlias(code)) {
            return res.status(404).send('URL not found');
        }

        const doc = urlsdb.doc(code);
        const snapshot = await doc.get();
        const data = snapshot.data();

        if (!data || !isValidUrl(data.url)) {
            return res.status(404).send('URL not found');
        }

        await doc.update({
            clicks: admin.firestore.FieldValue.increment(1)
        });

        return res.redirect(302, data.url);

    } catch (error) {
        console.error('Redirect failed:', error.code);
        return res.status(500).send('Internal server error');
    }
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
