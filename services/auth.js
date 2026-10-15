const JWT = require('jsonwebtoken');

const secret = process.env.JWT_SECRET;

if (!secret) {
    throw new Error('JWT_SECRET is not set');
}

function createToken(user) {
    return JWT.sign(
        {
            _id: user._id,
            email: user.email,
            role: user.role,
        },
        secret,
        { expiresIn: '7d' }
    );
}

function verifyToken(token) {
    return JWT.verify(token, secret);
}

module.exports = {
    createToken,
    verifyToken,
};