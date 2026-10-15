const User = require('../models/user');
const { Router } = require('express');
const router = Router();

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
};

router.get('/signin', (req, res) => {
    res.render('signin', {
        user: req.user,
    });
});

router.get('/signup', (req, res) => {
    res.render('signup', {
        user: req.user,
    });
});

router.post('/signup', async (req, res) => {
    const { name, email, password } = req.body;
    try {
        await User.create({ name, password, email });
        res.redirect('/');
    } catch (error) {
        console.log(error.message);
        res.render('signup', {
            user: req.user,
            error: 'Email already exists or invalid details',
        });
    }
});

router.post('/signin', async (req, res) => {
    const { email, password } = req.body;
    try {
        const token = await User.matchPasswordandGenerateToken(email, password);
        return res.cookie('token', token, cookieOptions).redirect('/');
    } catch (error) {
        res.render('signin', {
            user: req.user,
            error: 'Incorrect email and password',
        });
    }
});

router.get('/logout', (req, res) => {
    res.clearCookie('token', {
        httpOnly: cookieOptions.httpOnly,
        secure: cookieOptions.secure,
        sameSite: cookieOptions.sameSite,
    });
    res.redirect('/user/signin');
});

module.exports = router;