// ---------- DNS FIX (solves: querySrv ECONNREFUSED) ----------
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);

// ---------- Load environment variables ----------
require('dotenv').config();

const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');

// Fail early if required environment variables are missing
['MONGO_URL', 'JWT_SECRET'].forEach((key) => {
    if (!process.env[key]) {
        console.error(`Missing required environment variable: ${key}`);
        process.exit(1);
    }
});

const Blog = require('./models/blog');
const { checkForAuth } = require('./middleware/auth');
const userRoute = require('./routes/user');
const blogRoute = require('./routes/blog');

const app = express();
const PORT = process.env.PORT || 8000;

// Needed when hosted behind a proxy (Render, Railway, Heroku, Nginx...)
app.set('trust proxy', 1);

// ---------- View engine ----------
app.set('view engine', 'ejs');
app.set('views', path.resolve('./views'));

// ---------- Middleware ----------
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.resolve('./public')));
app.use(checkForAuth('token'));

// ---------- Routes ----------
app.get('/', async (req, res) => {
    try {
        const allBlogs = await Blog.find({})
            .populate('createdBy')
            .sort({ createdAt: -1 });

        res.render('home', {
            user: req.user,
            blogs: allBlogs,
        });
    } catch (err) {
        console.log(err);
        res.status(500).send('Something went wrong');
    }
});

app.use('/user', userRoute);
app.use('/blog', blogRoute);

// ---------- Connect to MongoDB, then start the server ----------
mongoose
    .connect(process.env.MONGO_URL)
    .then(() => {
        console.log('MongoDB connected');
        app.listen(PORT, () => {
            console.log(`Server started at http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('MongoDB connection failed:', err.message);
        process.exit(1);
    });