const { Router } = require('express');
const router = Router();
const path = require('path');
const multer = require('multer');
const Blog = require('../models/blog');
const Comment = require('../models/comments');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.resolve('./public/uploads/'));
    },
    filename: function (req, file, cb) {
        const safeName = path
            .basename(file.originalname)
            .replace(/[^a-zA-Z0-9._-]/g, '_');
        cb(null, `${Date.now()}-${safeName}`);
    },
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: function (req, file, cb) {
        if (/^image\/(jpeg|png|gif|webp)$/.test(file.mimetype)) {
            return cb(null, true);
        }
        cb(new Error('Only image files (jpg, png, gif, webp) are allowed'));
    },
});

router.get('/add-new', (req, res) => {
    if (!req.user) {
        return res.redirect('/user/signin');
    }
    // 'Blog' matches views/Blog.ejs exactly (Linux is case-sensitive)
    return res.render('Blog', {
        user: req.user,
    });
});

router.post(
    '/',
    (req, res, next) => {
        upload.single('coverImage')(req, res, (err) => {
            if (err) {
                return res.status(400).send(err.message);
            }
            next();
        });
    },
    async (req, res) => {
        if (!req.user) {
            return res.redirect('/user/signin');
        }

        try {
            const { title, body } = req.body;

            const newBlog = await Blog.create({
                title,
                body,
                createdBy: req.user._id,
                coverImgUrl: req.file ? `/uploads/${req.file.filename}` : '',
            });

            return res.redirect(`/blog/${newBlog._id}`);
        } catch (error) {
            console.log(error.message);
            res.status(500).send('Something went wrong creating the blog');
        }
    }
);

router.get('/:id', async (req, res) => {
    if (!req.user) {
        return res.redirect('/user/signin');
    }

    try {
        const blog = await Blog.findById(req.params.id).populate('createdBy');

        if (!blog) {
            return res.status(404).send('Blog not found');
        }

        const comments = await Comment.find({
            blogId: req.params.id,
        }).populate('createdBy');

        return res.render('Blogdetails', {
            user: req.user,
            blog,
            comments,
        });
    } catch (error) {
        console.log(error.message);
        res.status(404).send('Blog not found');
    }
});

router.post('/:blogId/comment', async (req, res) => {
    if (!req.user) {
        return res.redirect('/user/signin');
    }

    try {
        await Comment.create({
            content: req.body.content,
            blogId: req.params.blogId,
            createdBy: req.user._id,
        });

        return res.redirect(`/blog/${req.params.blogId}`);
    } catch (error) {
        console.log(error.message);
        res.status(500).send('Something went wrong adding the comment');
    }
});

module.exports = router;