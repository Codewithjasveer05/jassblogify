const { Schema, model } = require('mongoose');
const { createHmac, randomBytes, scrypt, timingSafeEqual } = require('crypto');
const { promisify } = require('util');
const { createToken } = require('../services/auth');

const scryptAsync = promisify(scrypt);

const userSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
        },

        password: {
            type: String,
            required: true,
        },

        role: {
            type: String,
            enum: ['USER', 'ADMIN'],
            default: 'USER',
        },

        salt: {
            type: String,
        },

        profileImg: {
            type: String,
            default: '/images/avatar.jpg',
        },
    },
    {
        timestamps: true,
    }
);

userSchema.pre('save', async function () {
    if (!this.isModified('password')) {
        return;
    }

    const salt = randomBytes(16).toString('hex');
    const derived = await scryptAsync(this.password, salt, 64);

    this.salt = salt;
    this.password = `scrypt$${derived.toString('hex')}`;
});

userSchema.statics.matchPasswordandGenerateToken = async function (
    email,
    password
) {
    const user = await this.findOne({ email });

    if (!user) {
        throw new Error('User not found');
    }

    let matched = false;

    if (user.password.startsWith('scrypt$')) {
        const stored = Buffer.from(user.password.slice(7), 'hex');
        const derived = await scryptAsync(password, user.salt, 64);
        matched = stored.length === derived.length && timingSafeEqual(stored, derived);
    } else {
        // Old accounts created with the previous HMAC hashing
        const legacy = createHmac('sha256', user.salt).update(password).digest('hex');
        matched = legacy === user.password;
    }

    if (!matched) {
        throw new Error('Incorrect Password');
    }

    return createToken(user);
};

const User = model('user', userSchema);

module.exports = User;